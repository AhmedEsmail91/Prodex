'use strict';
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { AccessTokens } = require('../../../../database/models/index.js');

/**
 * Single place for JWT signing/verification and AccessTokens session handling.
 * Both authentication providers (local, firebase) and role switching issue
 * tokens exclusively through this service.
 */

const ISSUER = 'prodex-api';
const AUDIENCE_PREFIX = 'prodex-';

const getSecret = () => Buffer.from(process.env.JWT_SECRET_KEY, 'base64');

const accessTokenTtlMs = () => {
    const days = Number(process.env.JWT_EXPIRATION_NUM) || 7;
    return days * 24 * 60 * 60 * 1000;
};

// sha256 keeps the full token bound to the session row (bcrypt truncates at 72 bytes)
const hashToken = (token) =>
    crypto.createHash('sha256').update(token).digest('hex');

const audienceFor = (device) =>
    device?.platform ? `${AUDIENCE_PREFIX}${device.platform}` : `${AUDIENCE_PREFIX}unknown`;

/**
 * Build the unified claim set. Legacy claim names (user_id, mode, role_id,
 * company_id, factory_id) are kept so existing controllers stay compatible.
 */
const buildAccessClaims = ({ user, sid, activeRole, roles, provider, companyId, factoryId }) => ({
    sub: user.id,
    user_id: user.id,
    sid,
    typ: 'access',
    provider,
    active_role: activeRole,
    mode: activeRole,
    roles,
    company_id: activeRole === 'company' ? companyId : null,
    factory_id: activeRole === 'factory' ? factoryId : null,
    role_id: user.role_id,
    ver: user.token_version || 0,
});

/**
 * Issue (or rotate) the session for a device and sign the access token.
 * One active session per (user, device); reusing the row rotates the token
 * hash so the previous token is invalidated immediately.
 */
const issueSession = async ({ user, activeRole, roles, provider, device = {}, companyId = null, factoryId = null, transaction = null }) => {
    const existing = device.device_id
        ? await AccessTokens.findOne({
            where: { user_id: user.id, device_id: device.device_id, revoked_at: null },
            transaction,
        })
        : null;

    const sid = existing?.sid || uuidv4();
    const expiresAt = new Date(Date.now() + accessTokenTtlMs());

    const token = jwt.sign(
        buildAccessClaims({ user, sid, activeRole, roles, provider, companyId, factoryId }),
        getSecret(),
        {
            expiresIn: process.env.JWT_EXPIRATION || '7d',
            issuer: ISSUER,
            audience: audienceFor(device),
        }
    );

    const sessionData = {
        user_id: user.id,
        sid,
        hashed_token: hashToken(token),
        role_id: user.role_id,
        // the DB enum only covers business modes; other roles (admin, user) store null
        active_mode: ['company', 'factory'].includes(activeRole) ? activeRole : null,
        active_company_id: activeRole === 'company' ? companyId : null,
        active_factory_id: activeRole === 'factory' ? factoryId : null,
        device_id: device.device_id || null,
        platform: device.platform || null,
        user_agent: device.user_agent || null,
        ip_address: device.ip_address || null,
        expires_at: expiresAt,
        revoked_at: null,
        last_time_used: new Date(),
    };

    if (existing) {
        await existing.update(sessionData, { transaction });
    } else {
        await AccessTokens.create(sessionData, { transaction });
    }

    return { token, sid, expiresAt };
};

/**
 * Rotate an existing session in place (used by role switching): same sid,
 * new claims, new hash — the previously issued token stops validating.
 */
const rotateSession = async ({ session, user, activeRole, roles, provider, device = {}, companyId = null, factoryId = null }) => {
    const token = jwt.sign(
        buildAccessClaims({ user, sid: session.sid, activeRole, roles, provider, companyId, factoryId }),
        getSecret(),
        {
            expiresIn: process.env.JWT_EXPIRATION || '7d',
            issuer: ISSUER,
            audience: audienceFor(device),
        }
    );

    await session.update({
        hashed_token: hashToken(token),
        role_id: user.role_id,
        // the DB enum only covers business modes; other roles (admin, user) store null
        active_mode: ['company', 'factory'].includes(activeRole) ? activeRole : null,
        active_company_id: activeRole === 'company' ? companyId : null,
        active_factory_id: activeRole === 'factory' ? factoryId : null,
        expires_at: new Date(Date.now() + accessTokenTtlMs()),
        last_time_used: new Date(),
    });

    return { token, sid: session.sid };
};

/**
 * Short-lived token used only to complete OTP verification. Carries no role
 * or context claims and is rejected by Auth.Authenticate on business routes.
 */
const issueVerificationToken = ({ user, provider, device = {} }) =>
    jwt.sign(
        {
            sub: user.id,
            user_id: user.id,
            typ: 'verification',
            provider,
        },
        getSecret(),
        {
            expiresIn: process.env.VERIFICATION_JWT_EXPIRATION || '15m',
            issuer: ISSUER,
            audience: audienceFor(device),
        }
    );

/**
 * Verify a JWT's signature/issuer/audience and optionally its typ.
 * Throws jwt errors on failure (caller maps them to HTTP responses).
 */
const verifyToken = (token, { types = ['access'] } = {}) => {
    const decoded = jwt.verify(token, getSecret(), {
        issuer: ISSUER,
        audience: new RegExp(`^${AUDIENCE_PREFIX}`),
    });
    if (!types.includes(decoded.typ)) {
        const err = new Error('Invalid token type');
        err.name = 'JsonWebTokenError';
        throw err;
    }
    return decoded;
};

/**
 * Full access-token validation: signature + session row + user state.
 * Returns { decoded, session } or throws { code } errors:
 *  - SESSION_INVALID: revoked/expired/unknown session or rotated token
 *  - TOKEN_VERSION_MISMATCH: global revocation via Users.token_version
 */
const validateAccessToken = async (token) => {
    const decoded = verifyToken(token, { types: ['access'] });

    const session = await AccessTokens.findOne({
        where: { sid: decoded.sid, user_id: decoded.sub, revoked_at: null },
    });

    const fail = (code) => {
        const err = new Error(code);
        err.code = code;
        throw err;
    };

    if (!session) fail('SESSION_INVALID');
    if (session.expires_at && session.expires_at < new Date()) fail('SESSION_INVALID');
    // hash mismatch = a VALID signature but the session has since been rotated
    // (newer sign-in or role switch) — distinct code so clients get a clear error
    if (session.hashed_token !== hashToken(token)) fail('SESSION_SUPERSEDED');

    return { decoded, session };
};

const revokeSession = async ({ userId, sid }) => {
    const session = await AccessTokens.findOne({
        where: { user_id: userId, sid, revoked_at: null },
    });
    if (!session) return null;
    await session.update({ revoked_at: new Date() });
    return session;
};

/** Revoke every session of a user (and invalidate all outstanding JWTs). */
const revokeAllSessions = async (user) => {
    await AccessTokens.update(
        { revoked_at: new Date() },
        { where: { user_id: user.id, revoked_at: null } }
    );
    await user.increment('token_version');
};

module.exports = {
    issueSession,
    rotateSession,
    issueVerificationToken,
    verifyToken,
    validateAccessToken,
    revokeSession,
    revokeAllSessions,
    hashToken,
};
