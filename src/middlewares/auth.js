const { User } = require("./../../database/models");
const { catchError } = require("./../../utils/errors/catchError");
const tokenService = require("../modules/Auth/services/token.service.js");
const rolesService = require("../modules/Auth/services/roles.service.js");

/**
 * Central authentication/authorization middleware.
 *
 * Authenticate performs FULL validation: JWT signature + issuer/audience,
 * typ === 'access', session row alive (not revoked/expired, token hash
 * matches — so logout and role switches invalidate old tokens immediately),
 * user active, token version current. req.auth then carries the unified
 * claims (user_id/sub, sid, active_role/mode, roles, provider,
 * company_id/factory_id).
 */

const extractBearer = (req) => {
    const authHeader = req.headers["authorization"];
    if (!authHeader?.startsWith("Bearer ")) return null;
    const token = authHeader.split(" ")[1];
    if (!token || typeof token !== "string" || !token.trim() || token === "null" || token === "undefined") {
        return null;
    }
    return token;
};

const unauthorized = (req, res, keyFallback = "AUTH.UNAUTHORIZED") =>
    res.status(401).json({
        status: "error",
        message: req.t ? req.t(keyFallback) : "Unauthorized",
    });

const authenticateWith = (types) =>
    catchError(async (req, res, next) => {
        const token = extractBearer(req);
        if (!token) return unauthorized(req, res);

        let decoded;
        let session = null;
        try {
            if (types.includes("access") && types.length === 1) {
                ({ decoded, session } = await tokenService.validateAccessToken(token));
            } else {
                decoded = tokenService.verifyToken(token, { types });
                if (decoded.typ === "access") {
                    ({ session } = await tokenService.validateAccessToken(token));
                }
            }
        } catch (err) {
            if (err.name === "TokenExpiredError") {
                return unauthorized(req, res, "AUTH.TOKEN_EXPIRED");
            }
            if (err.code === "SESSION_SUPERSEDED") {
                return unauthorized(req, res, "AUTH.SESSION_SUPERSEDED");
            }
            return unauthorized(req, res);
        }

        const user = await User.findByPk(decoded.sub || decoded.user_id, {
            attributes: ["id", "status", "token_version", "role_id"],
        });
        if (!user) return unauthorized(req, res);
        if (user.status !== "active") {
            return res.status(403).json({
                status: "error",
                message: req.t("AUTH.ACCOUNT_SUSPENDED"),
            });
        }
        if (decoded.typ === "access" && (decoded.ver || 0) !== (user.token_version || 0)) {
            return unauthorized(req, res);
        }

        req.auth = {
            ...decoded,
            user_id: decoded.sub || decoded.user_id,
            sub: decoded.sub || decoded.user_id,
        };
        req.token = token; // raw token, e.g. for idempotent same-role switches
        req.session = session || undefined;
        return next();
    });

exports.Auth = class Auth {
    /** Full validation for business routes: access tokens only. */
    static Authenticate = authenticateWith(["access"]);

    /**
     * For verification endpoints (verify-otp, resend-otp): accepts the
     * short-lived verification token or a normal access token.
     * ('otp_verification' kept for tokens issued before this refactor.)
     */
    static AuthenticateVerification = authenticateWith(["verification", "access", "otp_verification"]);

    /** Require the ACTIVE role in the token to be one of the given roles. */
    static requireActiveRole = (...roles) =>
        catchError(async (req, res, next) => {
            const activeRole = req.auth?.active_role || req.auth?.mode;
            if (!roles.includes(activeRole)) {
                return res.status(403).json({
                    status: "error",
                    message: req.t("AUTH.ACCESS_DENIED"),
                });
            }
            return next();
        });

    /** Permission check (ANY of): permissions follow the active role. */
    static allowedTo = (...permissions) =>
        catchError(async (req, res, next) => {
            const activeRole = req.auth?.active_role || req.auth?.mode;
            const current = await rolesService.getPermissionsForRole(req.auth.user_id, activeRole);
            if (!permissions.some((p) => current.includes(p))) {
                return res.status(403).json({
                    status: "error",
                    message: req.t("AUTH.ACCESS_DENIED"),
                });
            }
            return next();
        });

    /** Permission check (ALL of). */
    static allowedToAnd = (...permissions) =>
        catchError(async (req, res, next) => {
            const activeRole = req.auth?.active_role || req.auth?.mode;
            const current = await rolesService.getPermissionsForRole(req.auth.user_id, activeRole);
            if (!permissions.every((p) => current.includes(p))) {
                return res.status(403).json({
                    status: "error",
                    message: req.t("AUTH.ACCESS_DENIED"),
                });
            }
            return next();
        });

    /** Legacy alias: role check against the active role from the token. */
    static allowedToRole = (...roles) => Auth.requireActiveRole(...roles);

    /** Load the full user row for handlers that need it. */
    static authUser = catchError(async (req, res, next) => {
        const user = await User.findByPk(req.auth?.user_id);
        if (!user) return unauthorized(req, res);
        if (user.status !== "active") {
            return res.status(403).json({
                status: "error",
                message: req.t("AUTH.ACCOUNT_SUSPENDED"),
            });
        }
        req.user = user;
        return next();
    });
};
