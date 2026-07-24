const { catchError } = require("../../../utils/errors/catchError.js");
const AppError = require("../../../utils/errors/AppError.js");
const { User, AccessTokens } = require("../../../database/models/index.js");
const authService = require("./services/auth.service.js");
const otpService = require("./services/otp.service.js");
const tokenService = require("./services/token.service.js");
const rolesService = require("./services/roles.service.js");

/**
 * Thin controllers: all business logic lives in the Auth services so local
 * and firebase authentication share one pipeline.
 */

const verificationResponse = (req, res, result, statusCode = 200) => {
    const body = {
        message: req.t("VERIFICATION.REQUIRED"),
        verification_required: true,
        token: result.verificationToken,
        pending: result.pending,
        otp_sent: {
            email: !!result.otps.email,
            phone: !!result.otps.phone,
        },
    };
    if (result.user) body.user = result.user;
    // codes are only echoed outside production (delivery is disabled in dev)
    if (otpService.exposeCodesInResponse()) {
        body.otps = Object.fromEntries(
            Object.entries(result.otps).map(([type, v]) => [`${type}_otp`, v.code])
        );
    }
    return res.status(statusCode).json(body);
};

const authenticatedResponse = (req, res, result, statusCode = 200) => {
    const body = {
        message: req.t("USER.LOGGED_IN"),
        token: result.token,
        active_role: result.activeRole,
        roles: result.roles,
    };
    if (result.user) body.user = result.user;
    return res.status(statusCode).json(body);
};

const dispatchResult = (req, res, next, result, { successStatus = 200 } = {}) => {
    if (result.status === "error") {
        return next(new AppError(req.t(result.error), result.httpStatus || 400));
    }
    if (result.status === "verification_required") {
        return verificationResponse(req, res, result, successStatus);
    }
    return authenticatedResponse(req, res, result, successStatus);
};

const signup = catchError(async (req, res, next) => {
    const result = await authService.registerLocalUser({
        payload: req.body,
        device: req.device,
    });

    if (result.status === "error") {
        return next(new AppError(req.t(result.error), result.httpStatus || 400));
    }
    return verificationResponse(req, res, result, 201);
});

const signin = catchError(async (req, res, next) => {
    const { phone, password, mode } = req.body;

    const result = await authService.authenticateLocalUser({
        phone,
        password,
        requestedRole: mode || null,
        device: req.device,
    });

    return dispatchResult(req, res, next, result);
});

// OTP verification for both email and phone; accepts verification or access tokens
const verifyOTP = catchError(async (req, res, next) => {
    const { otp } = req.body;
    const type = req.query.type || req.body.type;

    if (!["email", "phone"].includes(type)) {
        return next(new AppError(req.t("OTP.INVALID_TYPE"), 400));
    }

    const user = await authService.loadAuthUserById(req.auth.user_id);
    if (!user) {
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }

    const verification = await otpService.verifyOtp({ user, type, code: otp });
    if (!verification.ok) {
        const message = verification.code === "OTP_TOO_MANY_ATTEMPTS"
            ? req.t("OTP.TOO_MANY_ATTEMPTS")
            : req.t("OTP.INVALID");
        return next(new AppError(message, verification.code === "OTP_TOO_MANY_ATTEMPTS" ? 429 : 400));
    }

    await authService.markVerified({ user, type, provider: req.auth.provider });
    await user.reload();

    // fully verified -> complete the pipeline and hand out a real access token
    if (!authService.verificationRequired(user)) {
        const result = await authService.completeAuthentication({
            user,
            provider: req.auth.provider || "local",
            device: req.device,
        });
        if (result.status === "authenticated") {
            return res.status(200).json({
                message: req.t("OTP.VERIFIED_SUCCESSFULLY"),
                verified: true,
                token: result.token,
                active_role: result.activeRole,
                roles: result.roles,
            });
        }
        // no eligible role yet (e.g. factory pending approval) — verified, but no token
        return res.status(200).json({
            message: req.t("OTP.VERIFIED_SUCCESSFULLY"),
            verified: true,
            token: null,
            info: req.t(result.error || "ROLE.NOT_FOUND"),
        });
    }

    const pending = authService.outstandingVerification(user);
    return res.status(200).json({
        message: req.t("OTP.VERIFIED_SUCCESSFULLY"),
        verified: false,
        pending,
    });
});

const resend_otp_typed = catchError(async (req, res, next) => {
    const { type } = req.query;

    if (!["email", "phone"].includes(type)) {
        return next(new AppError(req.t("OTP.INVALID_TYPE"), 400));
    }

    const user = await User.findByPk(req.auth.user_id);
    if (!user) {
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }

    if (type === "email" && user.email_verified_at) {
        return next(new AppError(req.t("OTP.EMAIL_ALREADY_VERIFIED"), 400));
    }
    if (type === "phone") {
        if (user.phone_verified_at) {
            return next(new AppError(req.t("OTP.PHONE_ALREADY_VERIFIED"), 400));
        }
        if (!user.phone) {
            return next(new AppError(req.t("OTP.PHONE_REQUIRED"), 400));
        }
    }

    let issued;
    try {
        issued = await otpService.issueOtp({ user, type });
    } catch (err) {
        if (err.code === "OTP_COOLDOWN") {
            return next(new AppError(req.t("OTP.WAIT_BEFORE_RESEND"), 429));
        }
        throw err;
    }

    otpService.deliverOtp({ user, type, code: issued.code });

    const body = {
        message: req.t("OTP.RESEND_SUCCESS"),
        expiry: issued.expiry,
        otp_sent: { email: type === "email", phone: type === "phone" },
    };
    if (otpService.exposeCodesInResponse()) body.otp = issued.code;
    return res.status(200).json(body);
});

const logout = catchError(async (req, res, next) => {
    const session = await tokenService.revokeSession({
        userId: req.auth.user_id,
        sid: req.auth.sid,
    });
    if (!session) {
        return next(new AppError(req.t("AUTH.SESSION_NOT_FOUND"), 404));
    }
    return res.status(200).json({ message: req.t("USER.LOGGED_OUT") });
});

/**
 * Role switching. Always validates the latest DB state via the role
 * registry, rotates the session (the previous token stops working) and
 * returns the NEW token — authorization everywhere reads the active role
 * from the token, so permissions change with it.
 */
const switch_mode = catchError(async (req, res, next) => {
    const { mode } = req.body;

    if (!rolesService.isKnownRole(mode)) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 400));
    }

    const session = await AccessTokens.findOne({
        where: { user_id: req.auth.user_id, sid: req.auth.sid, revoked_at: null },
    });
    if (!session) {
        return next(new AppError(req.t("AUTH.SESSION_NOT_FOUND"), 404));
    }

    const user = await authService.loadAuthUserById(req.auth.user_id);
    if (!user) {
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }

    const eligibility = await rolesService.checkEligibility(user, mode);
    if (!eligibility.ok) {
        return next(new AppError(req.t(eligibility.error), eligibility.status || 403));
    }

    // switching to the role that is already active is a no-op: keep the
    // current token instead of rotating (rotation would invalidate the
    // token the client just used, for no security benefit)
    const currentRole = req.auth.active_role || req.auth.mode;
    if (mode === currentRole) {
        return res.status(200).json({
            message: req.t("AUTH.MODE_SWITCHED"),
            token: req.token,
            active_role: mode,
        });
    }

    const { token } = await tokenService.rotateSession({
        session,
        user,
        activeRole: mode,
        roles: rolesService.ownedRoles(user),
        provider: req.auth.provider || "local",
        device: req.device,
        companyId: eligibility.context.companyId || null,
        factoryId: eligibility.context.factoryId || null,
    });

    await rolesService.invalidatePermissionsCache(user.id);
    await rolesService.getPermissionsForRole(user.id, mode);

    return res.status(200).json({
        message: req.t("AUTH.MODE_SWITCHED"),
        token,
        active_role: mode,
    });
});

module.exports = {
    verifyOTP,
    logout,
    resend_otp_typed,
    signin,
    signup,
    switch_mode,
};
