const {
    catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const AppError = require("../../../utils/errors/AppError.js");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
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
const {
    Op
} = require("sequelize");
const redisClient = require("../../../config/redis");
const admin = require("../../../config/firebase");
const sendOTP = require("../../services/SMS/sendOTPMISR.js");
const {
    sendEmailOTP
} = require("../../services/emails/sender-config/sendEmail.js");
const axios = require("axios");
const {
    v4: uuidv4
} = require("uuid");

const crypto = require("crypto");

const {
    get_device_info
} = require("../../../utils/commons.js");



const signup = catchError(async (req, res, next) => {
    const {
        f_name,
        l_name,
        email,
        phone,
        password,
        role,
        industry_id,
        company_size,
        country,
        coordinates
    } = req.body;
    // check the existence of input data
    const existed_user = await User.findOne({
        where: {
            [Op.or]: [{ email }, { phone }]
        }
    });

    if (existed_user) {
        return next(new AppError(req.t("USER.ALREADY_EXISTS"), 409));
    }

    const role_data = await Role.findOne({
        where: { name_en: role }
    });

    if (!role_data) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
    }
    // declare the variables here to be used outside the try catch block for sending OTP after committing the transaction successfully, if we declare them inside the try block we won't be able to access them outside the block to send the OTP
    let new_user;
    let token;
    let otps;
    // using transaction to make sure that all the following operations are executed successfully, if any of them failed the transaction will be rolled back and the user will not be created to avoid having a user without a profile or auth provider or company/factory record.
    const t = await sequelize.transaction();

    try {
        new_user = await User.create({
            f_name,
            l_name,
            email,
            phone,
            password,
            role_id: role_data.id
        }, { transaction: t });

        await UserProfiles.create({
            user_id: new_user.id,
            country,
            chat_preferences: {},
            notifications_preferences: {},
            profile_pic_file_id: null
        }, { transaction: t });

        const auth_data = await UserAuthProvider.create({
            user_id: new_user.id,
            provider: "local",
            provider_uid: String(new_user.id),
            email_verified: false,
            phone_verified: false
        }, { transaction: t });

        let company = null;
        let factory = null;

        if (role === "company") {
            company = await Company.create({
                user_id: new_user.id,
                industry_id,
                company_size,
                contact_email: new_user.email,
                contact_phone: new_user.phone,
                coordinates
            }, { transaction: t });
        } else if (role === "factory") {
            factory = await Factory.create({
                user_id: new_user.id,
                industry_id,
                company_size,
                contact_email: new_user.email,
                contact_phone: new_user.phone,
                coordinates
            }, { transaction: t });
        }
        const {
            device_id,
            platform,
            ip_address,
            user_agent
        } = req.device || {};
        const session_id = uuidv4();
        token = jwt.sign({
            user_id: new_user.id,
            sid: session_id,
            role_id: new_user.role_id,
            active_mode: role,
            factory_id: factory?.id || null,
            company_id: company?.id || null,
            typ: "otp_verification",
            iss: "prodex-api",
            aud: platform ? `prodex-${platform}` : "prodex-unknown",
            ver: "1.0"
        }, Buffer.from(process.env.JWT_SECRET_KEY, "base64"), {
            expiresIn: process.env.SIGNUP_JWT_EXPIRATION || "10m"
        });

        const expireMinutes = Number(process.env.OTP_EXPIRE_TIME_MIN) || 10;

        otps = {
            email_otp: crypto.randomInt(100000, 1000000).toString(),
            phone_otp: crypto.randomInt(100000, 1000000).toString(),
            expiry: new Date(Date.now() + expireMinutes * 60 * 1000)
        };

        await Otp.bulkCreate([
            {
                user_id: new_user.id,
                otp: otps.email_otp,
                expiry: otps.expiry,
                status: "active",
                type: "email"
            },
            {
                user_id: new_user.id,
                otp: otps.phone_otp,
                expiry: otps.expiry,
                status: "active",
                type: "phone"
            }
        ], { transaction: t });

        

        const expireDaysAccessToken = Number(process.env.JWT_EXPIRATION_NUM) || 7;
        const hashed_token = bcrypt.hashSync(token, 10);
        await AccessTokens.create({
            user_id: new_user.id,
            sid: session_id,
            hashed_token,
            active_mode: role,
            active_company_id: company?.id || null,
            active_factory_id: factory?.id || null,
            device_id,
            platform,
            ip_address,
            user_agent,
            expires_at: new Date(Date.now() + expireDaysAccessToken * 24 * 60 * 60 * 1000)
        }, { transaction: t });

        await t.commit();
    } catch (err) {
        await t.rollback();
        console.error(err);
        return next(new AppError(req.t("USER_CREATION_FAILED"), 500));
    }
    // TODO: uncomment the following lines on production phase
    // ? it's implemented using the developer account of email(google) change it from the .env file.
    // sendOTP(new_user.phone, otps.phone_otp).catch(err => {
    //     console.error("Failed to send OTP:", err.message);
    // });

    // sendEmailOTP(
    //     new_user.email,
    //     `${new_user.f_name} ${new_user.l_name}`,
    //     otps.email_otp
    // ).catch(err => {
    //     console.error("Failed to send OTP email:", err.message);
    // });

    return res.status(201).json({
        message: req.t("USER_CREATED"),
        user: new_user,
        otps,
        token
    });
});
// SIGNIN
const signin = catchError(async (req, res, next) => {
    const {
        phone,
        password,
        mode = "company"
    } = req.body;

    if (!["company", "factory"].includes(mode)) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 400));
    }
    const {
        device_id,
        platform,
        user_agent,
        ip_address
    } = req.device || {};

    const user = await User.findOne({
        where: { phone },
        include: [
            {
                model: Role,
                as: "role",
                where: { name_en: mode },
                attributes: ["id", "name_en", "name_ar"],
                include: [
                    {
                        model: Permission,
                        as: "permissions",
                        attributes: ["name"],
                        through: { attributes: [] }
                    }
                ]
            },
            {
                model: UserAuthProvider,
                as: "auth_provider",
                where: { provider: "local" }
            },
            {
                model: Company,
                as: "company",
                required: mode === "company"
            },
            {
                model: Factory,
                as: "factory",
                required: mode === "factory"
            }
        ]
    });
    // console.log(user);
    if (!user) {
        return next(new AppError(req.t("AUTH.INVALID_CREDENTIALS"), 401));
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return next(new AppError(req.t("AUTH.INVALID_CREDENTIALS"), 401));
    }

    if (!user.auth_provider.email_verified) {
        return next(new AppError(req.t("VERIFICATION.EMAIL_NOT_VERIFIED"), 403));
    }

    if (!user.auth_provider.phone_verified) {
        return next(new AppError(req.t("VERIFICATION.PHONE_NOT_VERIFIED"), 403));
    }

    if (mode === "company" && !user.company) {
        return next(new AppError(req.t("COMPANY_RECORD_NOT_FOUND"), 404));
    }

    if (mode === "factory" && !user.factory) {
        return next(new AppError(req.t("FACTORY_RECORD_NOT_FOUND"), 404));
    }

    const permissions = user.role.permissions.map(permission => permission.name);

    await redisClient.setEx(
        `user:${user.id}:permissions`,
        Number(process.env.REDIS_EXPIRE_AFTER_HR || 72) * 3600,
        JSON.stringify(permissions)
    );

    const company_id = mode === "company" ? user.company.id : null;
    const factory_id = mode === "factory" ? user.factory.id : null;

    let session = await AccessTokens.findOne({
        where: {
            user_id: user.id,
            device_id,
            revoked_at: null
        }
    });

    const sid = session?.session_id || uuidv4();

    const token = jwt.sign(
        {
            sub: user.id,
            sid,
            mode,
            factory_id,
            company_id,
            role_id: user.role_id,
            typ: "access"
        },
        Buffer.from(process.env.JWT_SECRET_KEY, "base64"),
        {
            expiresIn: process.env.JWT_EXPIRATION || "7d",
            issuer: "prodex-api",
            audience: platform ? `prodex-${platform}` : "prodex-unknown"
        }
    );

    const token_hash = bcrypt.hashSync(token, 10);

    const expireMinutes = Number(process.env.JWT_EXPIRATION_MIN) || 15;

    const sessionData = {
        user_id: user.id,
        session_id: sid,
        token_hash,
        active_mode: mode,
        active_company_id: company_id,
        active_factory_id: factory_id,
        device_id: device_id || null,
        platform: platform || null,
        user_agent: user_agent || null,
        ip_address: ip_address || null,
        expires_at: new Date(Date.now() + expireMinutes * 60 * 1000),
        last_time_used: new Date()
    };

    if (session) {
        await session.update(sessionData);
    } else {
        session = await AccessTokens.create(sessionData);
    }

    return res.status(200).json({
        message: req.t("USER.LOGGED_IN"),
        token
    });
});

// OTP verification for both email and phone
const verifyOTP = catchError(async (req, res, next) => {

    const {
        otp
    } = req.body;
    const {
        type
    } = req.query;
    const auth = req.auth
    
    const user = await User.findOne({
        where: {
            id: auth.user_id
        },
        include: [{
            model: UserAuthProvider,
            as: 'auth_provider'
        }]
    });
    if (!user) {
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }

    const otp_record = await Otp.findOne({
        where: {
            user_id: user.id,
            otp,
            type,
            status: 'active',
            expiry: {
                [Op.gt]: new Date()
            }
        }
    });
    if (!otp_record) {
        return next(new AppError(req.t("OTP.INVALID"), 400));
    }
    otp_record.status = 'inactive';
    await otp_record.destroy();
    if (type === "email") {
        await UserAuthProvider.update({
            email_verified: true
        }, {
            where: {
                user_id: user.id
            }
        });
        if (user.auth_provider.phone_verified) {
            res.status(200).json({
                message: req.t("OTP.VERIFIED_SUCCESSFULLY"),
            });
        }
    } else if (type === "phone") {
        await UserAuthProvider.update({
            phone_verified: true
        }, {
            where: {
                user_id: user.id
            }
        });
    }

    res.status(200).json({
        message: req.t("OTP.VERIFIED_SUCCESSFULLY")
    });
});
const resend_otp_typed = catchError(async (req, res, next) => {
    const auth = req.auth;
    const {
        type
    } = req.query;

    if (!["email", "phone"].includes(type)) {
        return next(new AppError(req.t("OTP.INVALID_TYPE"), 400));
    }
    console.log(req.auth)
    const user = await User.findOne({
        where: {
            id: auth.user_id
        },
        include: [{
            model: UserAuthProvider,
            as: "auth_provider",
        }, ],
    });

    if (!user) {
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }

    // verification check
    if (type === "email" && user.auth_provider.email_verified) {
        return next(new AppError(req.t("OTP.EMAIL_ALREADY_VERIFIED"), 400));
    }

    if (type === "phone") {
        if (user.auth_provider.phone_verified) {
            return next(new AppError(req.t("OTP.PHONE_ALREADY_VERIFIED"), 400));
        }

        if (!user.phone) {
            return next(new AppError(req.t("OTP.PHONE_REQUIRED"), 400));
        }
    }

    // OTP Expiry
    let expireMinutes = Number(process.env.OTP_EXPIRE_TIME_MIN);
    if (!expireMinutes || isNaN(expireMinutes) || expireMinutes <= 0) expireMinutes = 10;

    const expiryDate = new Date(Date.now() + expireMinutes * 60 * 1000);

    // OTP generation
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();

    // Optional: rate limit resend (simple check)
    const lastOtp = await Otp.findOne({
        where: {
            user_id: user.id,
            type,
            status: "active",
            expiry: {
                [Op.gt]: new Date()
            },
        },
        order: [
            ["createdAt", "DESC"]
        ],
    });

    if (lastOtp) {
        return next(new AppError(req.t("OTP.WAIT_BEFORE_RESEND"), 429));
    }

    // atomic update + insert
    await sequelize.transaction(async (t) => {
        await Otp.update({
            status: "inactive"
        }, {
            where: {
                user_id: user.id,
                status: "active",
                type,
            },
            transaction: t,
        });

        await Otp.create({
            user_id: user.id,
            otp: newOtp,
            expiry: expiryDate,
            status: "active",
            type,
        }, {
            transaction: t
        });
    });

    // send otp
    if (type === "email") {
        await sendEmailOTP(user.email, `${user.f_name} ${user.l_name}`, newOtp);
    }

    if (type === "phone") {
        await sendOTP(user.phone, newOtp);
    }

    return res.status(200).json({
        message: req.t("OTP.RESEND_SUCCESS"),
        expiry: expiryDate,
        otp_sent: {
            email: type === "email",
            phone: type === "phone",
        },
        newOtp, // remove this in production, only for testing purposes
    });
});
const logout=catchError(async(req,res,next)=>{
    const auth=req.auth;
    const session=await AccessTokens.findOne({
        where:{
            user_id: auth.user_id,
            sid: auth.sid,
            revoked_at: null
         }
    });
    if(!session){
        return next(new AppError(req.t("AUTH.SESSION_NOT_FOUND"),404));
    }
    session.revoked_at=new Date();
    await session.save();
    return res.status(200).json({
        message: req.t("AUTH.LOGGED_OUT")
    });
});
const switch_mode=catchError(async(req,res,next)=>{
    const auth=req.auth;
    const {mode}=req.body;
    const session=await AccessTokens.findOne({
        where:{
            user_id: auth.user_id,
            sid: auth.sid,
            revoked_at: null
         }
    });
    if(!session){
        return next(new AppError(req.t("AUTH.SESSION_NOT_FOUND"),404));
    }
    const user=await User.findByPk(auth.user_id,{
        include:[
            {
                model:Company,
                as:"company"
            },
            {
                model:Factory,
                as:"factory"
            }
        ]
    });
    if(!user){
        return next(new AppError(req.t("USER.NOT_FOUND"),404));
    }
    // if the mode is factory and the user doesn't have a factory record, or if the mode is company and the user doesn't have a company record, return an error
    if((mode==="factory" && !user.factory) || (mode==="company" && !user.company)){
        return next(new AppError(req.t("AUTH.MODE_SWITCH_FAILED"),400));
    }
    session.role_id=user.role.id;
    session.active_mode=mode;
    session.active_company_id=mode==="company"?user.company.id:null;
    session.active_factory_id=mode==="factory"?user.factory.id:null;
    await session.save();
    return res.status(200).json({
        message: req.t("AUTH.MODE_SWITCHED")
    });
});
module.exports = {
    verifyOTP,
    logout,
    resend_otp_typed,
    signin,
    signup,
    switch_mode
};
