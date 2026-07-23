const { catchError } = require("../../../utils/errors/catchError.js");
const AppError = require("../../../utils/errors/AppError.js");
const axios = require("axios");
const crypto = require("crypto");
const admin = require("../../../config/firebase");
const { Files, UserProfiles } = require("../../../database/models/index.js");
const authService = require("./services/auth.service.js");
const otpService = require("./services/otp.service.js");

/**
 * Firebase authentication endpoint. The ONLY provider-specific work here is
 * verifying the Firebase ID token; user linking, verification requirements,
 * role eligibility and token issuance all run through the shared pipeline in
 * auth.service (identical to local authentication).
 */
const syncAuthUser = catchError(async (req, res, next) => {
    const firebaseToken = req.headers.authorization?.split("Bearer ")[1];

    if (!firebaseToken) {
        return next(new AppError(req.t("AUTH.TOKEN_MISSING"), 401));
    }

    const requestedRole = req.query.mode || req.query.role || "company";
    if (!["company", "factory"].includes(requestedRole)) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 400));
    }

    // provider-specific identity verification
    let decoded;
    try {
        decoded = await admin.auth().verifyIdToken(firebaseToken);
    } catch (err) {
        return next(new AppError(req.t("AUTH.UNAUTHORIZED"), 401));
    }

    let result;
    try {
        result = await authService.syncFirebaseUser({
            decoded,
            payload: req.body,
            requestedRole,
            device: req.device,
        });
    } catch (err) {
        if (err.code === "PROVIDER_MISMATCH") {
            return next(new AppError(req.t("AUTH.UNAUTHORIZED"), 401));
        }
        throw err;
    }

    if (result.status === "error") {
        return next(new AppError(req.t(result.error), result.httpStatus || 400));
    }

    // best-effort profile picture import; never blocks authentication
    if (result.picture && result.user) {
        importProfilePicture(result.user, result.picture).catch((err) =>
            console.error("Failed to import profile picture:", err.message)
        );
    }

    const body = {
        message: req.t("AUTH.SYNC_SUCCESS"),
        user: result.user,
        verification_required: result.status === "verification_required",
        phone_required: !result.user.phone,
    };

    if (result.status === "verification_required") {
        body.token = null;
        body.verification_token = result.verificationToken;
        body.otp_sent = {
            email: !!result.otps.email,
            phone: !!result.otps.phone,
        };
        if (otpService.exposeCodesInResponse()) {
            body.otps = Object.fromEntries(
                Object.entries(result.otps).map(([type, v]) => [`${type}_otp`, v.code])
            );
        }
    } else {
        body.token = result.token;
        body.active_role = result.activeRole;
        body.roles = result.roles;
    }

    return res.status(200).json(body);
});

const importProfilePicture = async (user, picture) => {
    const profile = await UserProfiles.findOne({ where: { user_id: user.id } });
    if (!profile || profile.profile_pic_file_id) return;

    const fileName = `${crypto.randomUUID()}.jpg`;
    const response = await axios.get(picture, { responseType: "arraybuffer" });
    const fileRecord = await Files.create({
        name: fileName,
        key: `users/profile_pics/${fileName}`,
        url: picture,
        size: response.data.length,
        status: "uploaded",
        mime_type: response.headers["content-type"],
    });
    await profile.update({ profile_pic_file_id: fileRecord.id });
};

module.exports = {
    syncAuthUser,
};
