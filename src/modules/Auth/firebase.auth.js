const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const AppError = require("../../../utils/errors/AppError.js");
const { uploadToS3 } = require("../../services/multer/s3Uploader.js");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
// const {User, Role, Permission, UserProfiles, UserAuthProvider, Otp,Company, Factory,Files} = require("../../../database/models");
const {
    User,
    Role,
    Permission,
    UserProfiles,
    UserAuthProvider,
    Otp,
    Industry,
    Files,
    AccessTokens,
    Company,
    Factory,
    sequelize,
} = require("../../../database/models/index.js")
const { Op } = require("sequelize");
const redisClient=require("../../../config/redis");
const admin=require("../../../config/firebase");
const sendOTP = require("../../services/SMS/sendOTPMISR.js");
const { sendEmailOTP } = require("../../services/emails/sender-config/sendEmail.js");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");


const crypto = require("crypto");

// Sync Firebase user (Google/Apple) with our system
const syncAuthUser = catchError(async (req, res, next) => {
    const firebaseToken = req.headers.authorization?.split("Bearer ")[1];

    const { phone, country } = req.body;
    const role = req.query.role;
    const mode = req.query.mode || role || "company";

    if (!firebaseToken) {
        return next(new AppError(req.t("AUTH.TOKEN_MISSING"), 401));
    }

    if (!["company", "factory"].includes(mode)) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 400));
    }

    const decoded = await admin.auth().verifyIdToken(firebaseToken);

    const {
        name,
        picture,
        email,
        email_verified,
        uid,
        firebase
    } = decoded;

    if (!email) {
        return next(new AppError(req.t("AUTH.EMAIL_REQUIRED"), 400));
    }

    const firebase_provider = firebase?.sign_in_provider || "google.com";

    const role_data = await Role.findOne({
        where: { name_en: role || mode }
    });

    if (!role_data) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
    }

    const f_name = name?.split(" ")[0] || "User";
    const l_name = name?.split(" ").slice(1).join(" ") || "";

    const [user, createdUser] = await User.findOrCreate({
        where: { email },
        defaults: {
            f_name,
            l_name,
            email,
            phone: phone || null,
            password: null,
            role_id: role_data.id
        }
    });

    if (!createdUser) {
        await user.update({
            f_name: user.f_name || f_name,
            l_name: user.l_name || l_name,
            phone: user.phone || phone || null,
            role_id: user.role_id || role_data.id
        });
    }

    if (mode === "company") {
        await Company.findOrCreate({
            where: { user_id: user.id },
            defaults: {
                user_id: user.id,
                industry_id: null,
                company_size: null,
                contact_email: user.email,
                contact_phone: user.phone
            }
        });
    }

    if (mode === "factory") {
        await Factory.findOrCreate({
            where: { user_id: user.id },
            defaults: {
                user_id: user.id,
                industry_id: null,
                factory_size: null,
                status: "suspended",
                contact_email: user.email,
                contact_phone: user.phone
            }
        });
    }

    await user.reload({
        include: [
            {
                model: Company,
                as: "company"
            },
            {
                model: Factory,
                as: "factory"
            }
        ]
    });

    const [profile] = await UserProfiles.findOrCreate({
        where: { user_id: user.id },
        defaults: {
            user_id: user.id,
            country: country || null,
            chat_preference: {},
            notifications_preference: {},
            profile_pic_file_id: null
        }
    });

    const [authProvider, created] = await UserAuthProvider.findOrCreate({
        where: {
            user_id: user.id,
            provider: "firebase"
        },
        defaults: {
            user_id: user.id,
            provider: "firebase",
            provider_uid: uid || null,
            email_verified: !!email_verified,
            phone_verified: false,
            firebase_provider: firebase_provider || null
        }
    });

    await authProvider.update({
        provider_uid: uid || authProvider.provider_uid,
        firebase_provider,
        email_verified: authProvider.email_verified || !!email_verified,
        phone_verified: created ? false : authProvider.phone_verified
    });

    if (picture && !profile.profile_pic_file_id) {
        const response = await axios.get(picture, {
            responseType: "arraybuffer"
        });

        const contentType = response.headers["content-type"] || "image/jpeg";
        const fileExt = contentType.split("/").pop() || "jpg";
        const fileName = `${crypto.randomUUID()}.${fileExt}`;

        const key = await uploadToS3(
            response.data,
            "users/profile_pics",
            fileExt
        );

        const fileRecord = await Files.create({
            name: fileName,
            key,
            type: contentType
        });

        await profile.update({
            profile_pic_file_id: fileRecord.id
        });
    }

    const otpExpireMinutes = Number(process.env.OTP_EXPIRE_TIME_MIN) || 10;

    const otps = {
        expiry: new Date(Date.now() + otpExpireMinutes * 60 * 1000)
    };

    const otpRecords = [];

    if (!authProvider.email_verified) {
        otps.email_otp = crypto.randomInt(100000, 1000000).toString();

        otpRecords.push({
            user_id: user.id,
            otp: otps.email_otp,
            expiry: otps.expiry,
            status: "active",
            type: "email"
        });
    }

    if (!authProvider.phone_verified && user.phone) {
        otps.phone_otp = crypto.randomInt(100000, 1000000).toString();

        otpRecords.push({
            user_id: user.id,
            otp: otps.phone_otp,
            expiry: otps.expiry,
            status: "active",
            type: "phone"
        });
    }

    await user.update({
        last_login_at: new Date()
    });

    await Otp.update(
        { status: "inactive" },
        {
            where: {
                user_id: user.id,
                status: "active"
            }
        }
    );

    if (otpRecords.length > 0) {
        await Otp.bulkCreate(otpRecords);
    }

    if (otps.email_otp) {
        sendEmailOTP(
            user.email,
            `${user.f_name} ${user.l_name}`,
            otps.email_otp
        ).catch(err => {
            console.error("Failed to send email OTP:", err.message);
        });
    }

    if (otps.phone_otp) {
        sendOTP(user.phone, otps.phone_otp).catch(err => {
            console.error("Failed to send phone OTP:", err.message);
        });
    }

    const verificationRequired =
        !authProvider.email_verified ||
        !authProvider.phone_verified;

    let accessToken = null;
    let verificationToken = null;

    if (verificationRequired) {
        verificationToken = jwt.sign(
            {
                user_id: user.id,
                typ: "verification",
                purpose: "otp_verification",
                provider: "firebase"
            },
            Buffer.from(process.env.JWT_SECRET_KEY, "base64"),
            {
                expiresIn: process.env.VERIFICATION_JWT_EXPIRATION || "10m",
                issuer: "prodex-api"
            }
        );
    }

    if (!verificationRequired) {
        if (mode === "company" && !user.company) {
            return next(new AppError(req.t("COMPANY_RECORD_NOT_FOUND"), 404));
        }

        if (mode === "factory" && !user.factory) {
            return next(new AppError(req.t("FACTORY_RECORD_NOT_FOUND"), 404));
        }

        const {
            device_id,
            platform,
            user_agent,
            ip_address
        } = req.device || {};

        const company_id = mode === "company" ? user.company.id : null;
        const factory_id = mode === "factory" ? user.factory.id : null;

        let session = await AccessTokens.findOne({
            where: {
                user_id: user.id,
                device_id,
                revoked_at: null
            }
        });

        const sid = session?.sid || uuidv4();

        accessToken = jwt.sign(
            {
                user_id: user.id,
                sid,
                mode,
                factory_id,
                company_id,
                role_id: user.role_id,
                typ: "access"
            },
            Buffer.from(process.env.JWT_SECRET_KEY, "base64"),
            {
                expiresIn: process.env.JWT_EXPIRATION || "15m",
                issuer: "prodex-api",
                audience: platform ? `prodex-${platform}` : "prodex-unknown"
            }
        );

        const token_hash = bcrypt.hashSync(accessToken, 10);

        const accessExpireMinutes = Number(process.env.JWT_EXPIRATION_MIN) || 15;

        const sessionData = {
            user_id: user.id,
            sid,
            hashed_token: token_hash,
            active_mode: mode,
            active_company_id: company_id,
            active_factory_id: factory_id,
            device_id: device_id || null,
            platform: platform || null,
            user_agent: user_agent || null,
            ip_address: ip_address || null,
            expires_at: new Date(Date.now() + accessExpireMinutes * 60 * 1000),
            last_time_used: new Date()
        };

        if (session) {
            await session.update(sessionData);
        } else {
            await AccessTokens.create(sessionData);
        }
    }

    return res.status(200).json({
        message: req.t("AUTH.SYNC_SUCCESS"),
        token: accessToken,
        verification_token: verificationToken,
        user,
        verification_required: verificationRequired,
        phone_required: !user.phone,
        otp_sent: {
            email: !!otps.email_otp,
            phone: !!otps.phone_otp
        },
        otps
    });
});

module.exports = {
    syncAuthUser
};