'use strict';
const crypto = require('crypto');
const { Op } = require('sequelize');
const { Otp } = require('../../../../database/models/index.js');
const sendOTP = require('../../../services/SMS/sendOTPMISR.js');
const { sendEmailOTP } = require('../../../services/emails/sender-config/sendEmail.js');

/**
 * Centralized OTP handling for every flow (local signup, resend, firebase).
 * Codes are generated with crypto.randomInt, stored as SHA-256 hashes, expire
 * after OTP_EXPIRE_TIME_MIN, allow at most MAX_ATTEMPTS wrong tries and can
 * be re-sent only after RESEND_COOLDOWN_SEC.
 */

const MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS) || 5;
const RESEND_COOLDOWN_SEC = Number(process.env.OTP_RESEND_COOLDOWN_SEC) || 60;

const expiryMinutes = () => {
    const min = Number(process.env.OTP_EXPIRE_TIME_MIN);
    return min && min > 0 ? min : 10;
};

// Hash includes the user id so equal codes for different users never collide
const hashOtp = (code, userId) =>
    crypto.createHash('sha256').update(`${userId}:${code}`).digest('hex');

const generateCode = () => crypto.randomInt(100000, 1000000).toString();

/**
 * Create a new OTP of the given type, invalidating any previous active one.
 * Returns { code, expiry }. Enforces the resend cooldown unless skipCooldown.
 */
const issueOtp = async ({ user, type, transaction = null, skipCooldown = false }) => {
    if (!skipCooldown) {
        // cooldown counts ANY recently issued code (even consumed/locked ones)
        // so lockouts can't be used to bypass the resend rate limit
        const recent = await Otp.findOne({
            where: {
                user_id: user.id,
                type,
                createdAt: { [Op.gt]: new Date(Date.now() - RESEND_COOLDOWN_SEC * 1000) },
            },
            paranoid: false,
            transaction,
        });
        if (recent) {
            const err = new Error('OTP_COOLDOWN');
            err.code = 'OTP_COOLDOWN';
            throw err;
        }
    }

    await Otp.update(
        { status: 'inactive' },
        { where: { user_id: user.id, type, status: 'active' }, transaction }
    );

    const code = generateCode();
    const expiry = new Date(Date.now() + expiryMinutes() * 60 * 1000);

    await Otp.create(
        {
            user_id: user.id,
            otp: hashOtp(code, user.id),
            expiry,
            status: 'active',
            type,
            attempts: 0,
        },
        { transaction }
    );

    return { code, expiry };
};

/**
 * Verify a submitted code. Consumes the OTP on success, increments the
 * attempt counter on failure and deactivates the code after MAX_ATTEMPTS.
 * Returns { ok: true } or { ok: false, code: 'OTP_INVALID' | 'OTP_TOO_MANY_ATTEMPTS' }.
 */
const verifyOtp = async ({ user, type, code }) => {
    const record = await Otp.findOne({
        where: {
            user_id: user.id,
            type,
            status: 'active',
            expiry: { [Op.gt]: new Date() },
        },
        order: [['createdAt', 'DESC']],
    });

    if (!record) return { ok: false, code: 'OTP_INVALID' };

    if (record.attempts >= MAX_ATTEMPTS) {
        await record.update({ status: 'inactive' });
        return { ok: false, code: 'OTP_TOO_MANY_ATTEMPTS' };
    }

    if (record.otp !== hashOtp(code, user.id)) {
        await record.increment('attempts');
        await record.reload();
        if (record.attempts >= MAX_ATTEMPTS) {
            await record.update({ status: 'inactive' });
            return { ok: false, code: 'OTP_TOO_MANY_ATTEMPTS' };
        }
        return { ok: false, code: 'OTP_INVALID' };
    }

    // consume: single-use, no replay
    await record.update({ status: 'inactive' });
    await record.destroy();
    return { ok: true };
};

/** Fire-and-forget delivery; failures are logged, never returned to clients. */
const deliverOtp = ({ user, type, code }) => {
    if (type === 'email' && user.email) {
        sendEmailOTP(user.email, `${user.f_name} ${user.l_name || ''}`.trim(), code)
            .catch((err) => console.error('Failed to send email OTP:', err.message));
    }
    if (type === 'phone' && user.phone) {
        sendOTP(user.phone, code).catch((err) =>
            console.error('Failed to send phone OTP:', err.message)
        );
    }
};

/**
 * Codes must never leak in production responses; in dev/test environments
 * they are echoed because SMS/email delivery is disabled in this repo.
 */
const exposeCodesInResponse = () => process.env.NODE_ENV !== 'production';

module.exports = {
    issueOtp,
    verifyOtp,
    deliverOtp,
    exposeCodesInResponse,
    MAX_ATTEMPTS,
    RESEND_COOLDOWN_SEC,
};
