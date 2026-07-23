'use strict';
const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const {
    User,
    Role,
    UserProfiles,
    UserAuthProvider,
    Company,
    Factory,
    sequelize,
} = require('../../../../database/models/index.js');
const tokenService = require('./token.service.js');
const otpService = require('./otp.service.js');
const rolesService = require('./roles.service.js');

/**
 * The shared authentication pipeline.
 *
 * Providers (local password, firebase ID token) only differ in how identity
 * is verified; every flow then calls completeAuthentication(), which owns:
 *   - account status checks
 *   - verification requirements (user-level email/phone) + OTP issuance
 *   - role eligibility (DB-validated) and access-token issuance
 */

const USER_AUTH_INCLUDES = [
    { model: UserAuthProvider, as: 'auth_providers' },
    { model: Company, as: 'company' },
    { model: Factory, as: 'factory' },
    { model: Role, as: 'role', attributes: ['id', 'name_en', 'name_ar'] },
];

const loadAuthUser = (where) =>
    User.findOne({ where, include: USER_AUTH_INCLUDES });

const loadAuthUserById = (id) =>
    User.findByPk(id, { include: USER_AUTH_INCLUDES });

/** User-level verification is the single source of truth. */
const outstandingVerification = (user) => ({
    email: !user.email_verified_at && !!user.email,
    phone: !user.phone_verified_at && !!user.phone,
});

const verificationRequired = (user) => {
    const pending = outstandingVerification(user);
    return pending.email || pending.phone;
};

/**
 * Issue OTPs for whatever is still unverified and return a verification
 * token. Used by signup, sign-in of unverified accounts and firebase sync.
 */
const startVerification = async ({ user, provider, device, transaction = null }) => {
    const pending = outstandingVerification(user);
    const otps = {};

    for (const type of ['email', 'phone']) {
        if (!pending[type]) continue;
        try {
            const { code, expiry } = await otpService.issueOtp({ user, type, transaction, skipCooldown: !!transaction });
            otps[type] = { code, expiry };
        } catch (err) {
            if (err.code !== 'OTP_COOLDOWN') throw err;
            // an active recent code already exists; client should use it or wait
        }
    }

    if (!transaction) {
        for (const type of Object.keys(otps)) {
            otpService.deliverOtp({ user, type, code: otps[type].code });
        }
    }

    return {
        status: 'verification_required',
        verificationToken: tokenService.issueVerificationToken({ user, provider, device }),
        pending,
        otps,
    };
};

/**
 * The common tail of every authentication flow.
 * Returns either a verification_required result or an authenticated result
 * with a real access token whose active role passed DB eligibility.
 */
const completeAuthentication = async ({ user, provider, device, requestedRole = null }) => {
    if (user.status !== 'active') {
        return { status: 'error', error: 'AUTH.ACCOUNT_SUSPENDED', httpStatus: 403 };
    }

    if (verificationRequired(user)) {
        const verification = await startVerification({ user, provider, device });
        return verification;
    }

    let activation;
    if (requestedRole) {
        // explicit role request: eligibility failure is a hard business error
        const eligibility = await rolesService.checkEligibility(user, requestedRole);
        if (!eligibility.ok) {
            return { status: 'error', error: eligibility.error, httpStatus: eligibility.status };
        }
        activation = { role: requestedRole, ...eligibility };
    } else {
        activation = await rolesService.defaultRole(user);
        if (!activation) {
            // no business role eligible yet (e.g. factory pending approval):
            // issue a privilege-less 'user' token so the owner can still use
            // account-level endpoints (submit legal documents, profile, ...).
            // Business routes are gated by active_role/permissions and stay closed.
            activation = { role: 'user', ok: true, context: {} };
        }
    }

    const roles = rolesService.ownedRoles(user);

    const { token } = await tokenService.issueSession({
        user,
        activeRole: activation.role,
        roles,
        provider,
        device,
        companyId: activation.context.companyId || null,
        factoryId: activation.context.factoryId || null,
    });

    // warm the permission cache for the active role
    await rolesService.getPermissionsForRole(user.id, activation.role);
    await user.update({ last_login_at: new Date() });

    return { status: 'authenticated', token, activeRole: activation.role, roles };
};

/**
 * Local registration. Creates the user graph atomically, then enters the
 * shared pipeline (which will require OTP verification).
 */
const registerLocalUser = async ({ payload, device }) => {
    const { f_name, l_name, email, phone, password, role, industry_id, company_size, country, coordinates } = payload;

    const existing = await User.findOne({
        where: { [Op.or]: [{ email }, { phone }] },
    });
    if (existing) {
        return { status: 'error', error: 'USER.ALREADY_EXISTS', httpStatus: 409 };
    }

    const roleData = await Role.findOne({ where: { name_en: role } });
    if (!roleData) {
        return { status: 'error', error: 'ROLE.NOT_FOUND', httpStatus: 404 };
    }

    let user;
    let verification;
    await sequelize.transaction(async (t) => {
        user = await User.create(
            { f_name, l_name, email, phone, password, role_id: roleData.id },
            { transaction: t }
        );

        await UserProfiles.create(
            { user_id: user.id, country, chat_preference: {}, notifications_preference: {}, profile_pic_file_id: null },
            { transaction: t }
        );

        await UserAuthProvider.create(
            {
                user_id: user.id,
                provider: 'local',
                provider_uid: String(user.id),
                email_verified: false,
                phone_verified: false,
            },
            { transaction: t }
        );

        if (role === 'company') {
            await Company.create(
                { user_id: user.id, industry_id, company_size, contact_email: email, contact_phone: phone, coordinates },
                { transaction: t }
            );
        } else if (role === 'factory') {
            // factories start the manual approval workflow as 'pending'
            await Factory.create(
                { user_id: user.id, industry_id, contact_email: email, contact_phone: phone, coordinates, status: 'pending' },
                { transaction: t }
            );
        }

        verification = await startVerification({ user, provider: 'local', device, transaction: t });
    });

    // deliver after commit so codes for rolled-back users are never sent
    for (const type of Object.keys(verification.otps)) {
        otpService.deliverOtp({ user, type, code: verification.otps[type].code });
    }

    return { ...verification, user };
};

/**
 * Local identity verification (phone + password), then the shared pipeline.
 * Unlike the previous implementation this does NOT require the user's
 * primary Role to equal the requested mode — eligibility comes from owned
 * company/factory records.
 */
const authenticateLocalUser = async ({ phone, password, requestedRole, device }) => {
    const user = await loadAuthUser({ phone });

    const localProvider = user?.auth_providers?.find((p) => p.provider === 'local');
    if (!user || !user.password || !localProvider) {
        return { status: 'error', error: 'AUTH.INVALID_CREDENTIALS', httpStatus: 401 };
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        return { status: 'error', error: 'AUTH.INVALID_CREDENTIALS', httpStatus: 401 };
    }

    return completeAuthentication({ user, provider: 'local', device, requestedRole });
};

/**
 * Firebase identity verification happens in the controller (admin SDK); this
 * links/creates the user for a VERIFIED decoded token, then enters the shared
 * pipeline. Lookup order: provider UID first (authoritative), then email.
 */
const syncFirebaseUser = async ({ decoded, payload, requestedRole, device }) => {
    const { uid, email, email_verified, name, picture, firebase } = decoded;
    const { phone, country, industry_id } = payload;

    if (!email) {
        return { status: 'error', error: 'AUTH.EMAIL_REQUIRED', httpStatus: 400 };
    }

    const firebaseProvider = firebase?.sign_in_provider || 'unknown';
    const f_name = name?.split(' ')[0] || 'User';
    const l_name = name?.split(' ').slice(1).join(' ') || '';

    const roleData = await Role.findOne({ where: { name_en: requestedRole } });
    if (!roleData) {
        return { status: 'error', error: 'ROLE.NOT_FOUND', httpStatus: 404 };
    }

    let userId;
    await sequelize.transaction(async (t) => {
        // 1) provider UID is the authoritative link
        const linked = await UserAuthProvider.findOne({
            where: { provider: 'firebase', provider_uid: uid },
            transaction: t,
        });

        let user = linked ? await User.findByPk(linked.user_id, { transaction: t }) : null;

        // 2) fall back to email to link an existing (e.g. local) account
        if (!user) {
            user = await User.findOne({ where: { email }, transaction: t });
        }

        if (!user) {
            user = await User.create(
                {
                    f_name,
                    l_name,
                    email,
                    phone: phone || null,
                    password: null,
                    role_id: roleData.id,
                    // firebase verified the email during identity verification
                    email_verified_at: email_verified ? new Date() : null,
                },
                { transaction: t }
            );
        } else {
            await user.update(
                {
                    f_name: user.f_name || f_name,
                    l_name: user.l_name || l_name,
                        phone: user.phone || phone || null,
                    role_id: user.role_id || roleData.id,
                    email_verified_at: user.email_verified_at || (email_verified ? new Date() : null),
                },
                { transaction: t }
            );
        }

        await UserProfiles.findOrCreate({
            where: { user_id: user.id },
            defaults: {
                user_id: user.id,
                country: country || null,
                chat_preference: {},
                notifications_preference: {},
                profile_pic_file_id: null,
            },
            transaction: t,
        });

        const [authProvider] = await UserAuthProvider.findOrCreate({
            where: { user_id: user.id, provider: 'firebase' },
            defaults: {
                user_id: user.id,
                provider: 'firebase',
                provider_uid: uid,
                email_verified: !!email_verified,
                phone_verified: false,
                firebase_provider: firebaseProvider,
            },
            transaction: t,
        });
        if (authProvider.provider_uid !== uid) {
            // token belongs to a different firebase account than the linked one
            const err = new Error('PROVIDER_MISMATCH');
            err.code = 'PROVIDER_MISMATCH';
            throw err;
        }
        await authProvider.update(
            {
                firebase_provider: firebaseProvider,
                email_verified: authProvider.email_verified || !!email_verified,
            },
            { transaction: t }
        );

        if (requestedRole === 'company') {
            await Company.findOrCreate({
                where: { user_id: user.id },
                defaults: { user_id: user.id, industry_id, contact_email: user.email, contact_phone: user.phone },
                transaction: t,
            });
        } else if (requestedRole === 'factory') {
            await Factory.findOrCreate({
                where: { user_id: user.id },
                defaults: { user_id: user.id, industry_id, status: 'pending', contact_email: user.email, contact_phone: user.phone },
                transaction: t,
            });
        }

        userId = user.id;
    });

    const user = await loadAuthUserById(userId);
    const result = await completeAuthentication({ user, provider: 'firebase', device, requestedRole });
    return { ...result, user, picture };
};

/**
 * Mark a verification type as done at the user level and mirror it onto the
 * provider row the token was issued through.
 */
const markVerified = async ({ user, type, provider }) => {
    const field = type === 'email' ? 'email_verified_at' : 'phone_verified_at';
    if (!user[field]) {
        await user.update({ [field]: new Date() });
    }
    await UserAuthProvider.update(
        { [type === 'email' ? 'email_verified' : 'phone_verified']: true },
        { where: { user_id: user.id, ...(provider ? { provider } : {}) } }
    );
};

module.exports = {
    loadAuthUser,
    loadAuthUserById,
    outstandingVerification,
    verificationRequired,
    startVerification,
    completeAuthentication,
    registerLocalUser,
    authenticateLocalUser,
    syncFirebaseUser,
    markVerified,
};
