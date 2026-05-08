const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const {catchError} = require('../../../utils/errors/catchError');
const AppError = require("../../../utils/errors/AppError");
const {User, Role, Permission, UserProfiles, UserAuthProvider, Otp,Company, Factory,Files} = require("../../../database/models");
const { Op } = require("sequelize");
const redisClient=require("../../../config/redis");
const admin=require("../../../config/firebase");
const sendOTP = require("../../services/SMS/sendOTPMISR.js");
const { sendEmailOTP } = require("../../services/emails/sender-config/sendEmail.js");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const { uploadToS3 } = require("../../services/multer/s3Uploader.js");

// SIGNIN
const signin = catchError(async (req, res, next) => {
    
    // Validate email and password presence
    const { phone, password } = req.body;

    // Find user by email
    const user = await User.findOne({
        where: {
            phone
        },
        include: [{
            model: Role,
            as: 'role',
            attributes: ['id','name_en','name_ar'],
            include: [{
                model: Permission,
                as: 'permissions',
                attributes: ['name'],
                through: { attributes: [] } // Exclude join table attributes
            }]
        },{
            model: UserAuthProvider,
            as: 'auth_provider',
            where: { provider: 'local' },
        }]
    });
    if (!user) {
        return next(new AppError("Invalid phone or password", 401));
    }

    // Check password validity
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
        return next(new AppError("Invalid phone or password", 401));
    }
    // res.json({data:user.auth_provider});
    if(!user.auth_provider.email_verified){
        return next(new AppError(req.t("VERIFICATION.EMAIL_NOT_VERIFIED"), 403));
    }
    if(!user.auth_provider.phone_verified){
        return next(new AppError(req.t("VERIFICATION.PHONE_NOT_VERIFIED"), 403));
    }
    const permissions =user.role.permissions.map(p => p.name)
    redisClient.set(`user:${user.id}`, JSON.stringify(permissions))
    // Generate JWT token
    const secret = Buffer.from(process.env.JWT_SECRET_KEY, 'base64');
    const token = jwt.sign(
        {   user_id: user.id,
            role_id: user.role_id,
            f_name: user.f_name,
            l_name: user.l_name,
            email: user.email,
            phone: user.phone,
            email_verified: user.auth_provider.email_verified,
            phone_verified: user.auth_provider.phone_verified
        },
        secret,
        { expiresIn: process.env.JWT_EXPIRATION || "7d" }
    );
    res.status(200).json({ message: req.t("USER.LOGGED_IN"), token });
});
// local signup for company and factory
const signup=catchError(async (req, res, next) => {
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
    const existed_user=await User.findOne({where:{email}});
        if(existed_user){
            return next(new AppError(req.t("USER.ALREADY_EXISTS"), 400));
        }
    // get the role_id based on the provided role name
    const role_data=await Role.findOne({where:{name_en:role}});
    if (role_data === null) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
    }
    
    const role_id=role_data.id;
    // create the user based on the role and the provided data and setting the email_verified and the phone_verified to false by default
    const new_user = await User.create({
        f_name,
        l_name,
        email,
        phone,
        password,
        role_id
    });
    const user_profile=await UserProfiles.create({
        user_id:new_user.id,
        country,
        chat_preferences: {},
        notifications_preferences: {},
        profile_pic_file_id:null
    });
    const auth_data=await UserAuthProvider.create({
        user_id:new_user.id,
        provider:"local",
        provider_uid:new_user.id,
        email_verified:false,
        phone_verified:false
    });
    const token=jwt.sign(
        {
            user_id: new_user.id,
            role_id: new_user.role_id,
            f_name: new_user.f_name,
            l_name: new_user.l_name,
            email: new_user.email,
            phone: new_user.phone,
            email_verified: auth_data.email_verified,
            phone_verified: auth_data.phone_verified
        },
        Buffer.from(process.env.JWT_SECRET_KEY, 'base64'),
        { expiresIn: process.env.SIGNUP_JWT_EXPIRATION || "10m" }
    );
    const otps = {
        email_otp: Math.floor(100000 + Math.random() * 900000).toString(),
        phone_otp: Math.floor(100000 + Math.random() * 900000).toString(),
        expiry: new Date(Date.now() + process.env.OTP_EXPIRE_TIME||10*60*1000) // OTP expires in 10 minutes
    };
    const db_otps = await Otp.bulkCreate([
        {
            user_id: new_user.id,
            otp: otps.email_otp,
            expiry: otps.expiry,
            status: 'active',
            type: 'email'
        },
        {
            user_id: new_user.id,
            otp: otps.phone_otp,
            expiry: otps.expiry,
            status: 'active',
            type: 'phone'
        }
    ]);
    if(role==="company"){
        await Company.create({
            user_id: new_user.id,
            industry_id,
            company_size,
            contact_email: new_user.email,
            contact_phone: new_user.phone,
            coordinates
        });
    }
    if(role==="factory"){
        await Factory.create({
            user_id: new_user.id,
            industry_id,
            company_size,
            contact_email: new_user.email,
            contact_phone: new_user.phone,
            coordinates
        });
    }
    sendOTP(new_user.phone, otps.phone_otp).catch(err => {
        console.error('Failed to send OTP:', err.message);
    });
    sendEmailOTP(new_user.email, `${new_user.f_name} ${new_user.l_name}`, otps.email_otp).catch(err => {
        console.error('Failed to send OTP email:', err.message);
    });
    res.status(201).json({
        message: req.t("USER_CREATED"),
        user: new_user,
        token,
        otps,
        verification_required: true
    });
});
// OTP verification for both email and phone
const verifyOTP=catchError(async(req,res,next)=>{
    
    const {otp}=req.body;
    const {type}=req.query;
    const auth=req.auth
    const user=await User.findOne({where:{email: auth.email}});
    if(!user){
        return next(new AppError(req.t("USER.NOT_FOUND"), 404));
    }
    
    const otp_record=await Otp.findOne({
        where:{
            user_id: user.id,
            otp,
            type,
            status: 'active',
            expiry: {
                [Op.gt]: new Date()
            }
        }
    });
    if(!otp_record){
        return next(new AppError(req.t("OTP.INVALID"), 400));
    }
    otp_record.status='inactive';
    await otp_record.destroy();
    if(type==="email"){
        await UserAuthProvider.update({email_verified:true},{where:{user_id:user.id}});
    }else if(type==="phone"){
        await UserAuthProvider.update({phone_verified:true},{where:{user_id:user.id}});
    }
    
    res.status(200).json({message:req.t("OTP.VERIFIED_SUCCESSFULLY")});
});
// Sync Firebase user (Google/Apple) with our system
const syncAuthUser = catchError(async (req, res, next) => {
    const token = req.headers.authorization?.split("Bearer ")[1];
    // get country from body for profile creation/updating
    const {phone,country}=req.body;
    if (!token) {
        return next(new AppError(req.t("AUTH.TOKEN_MISSING"), 401));
    }
    
    // 1) verify firebase token
    const decoded = await admin.auth().verifyIdToken(token);

    const {
        name,
        picture,
        email,
        email_verified,
        uid,
        firebase
    } = decoded;

    const firebase_provider = firebase?.sign_in_provider; // google.com / apple.com
    const role = req.query.role;
    

    // 2) validate role
    const role_data = await Role.findOne({ where: { name_en: role } });
    if (!role_data) {
        return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
    }

    const role_id = role_data.id;

    // 3) prepare user data
    const f_name = name?.split(" ")[0] || "User";
    const l_name = name?.split(" ").slice(1).join(" ") || "";

    const userDefaults = {
        f_name,
        l_name,
        email,
        phone: phone || null, // google/apple doesn't provide phone
        password: null,
        role_id
    };

    // 4) create user if not exists
    const [user, createdUser] = await User.findOrCreate({
        where: { email },
        defaults: userDefaults
    });

    // 4.1 update missing fields if user already exists
    if (!createdUser) {
        await user.update({
            f_name: user.f_name || f_name,
            l_name: user.l_name || l_name,
            phone: user.phone || phone || null,
            role_id: user.role_id || role_id,
        });
    }
    // 4.2 create company or factory record if not exists based on the role
    // *for sync auth we can set default values for industry and company size,
    // *and allow them to update later from their profile
    // this triggers if only there's no company/factory record for the user, meaning it's the first time they login/signup with sync auth, after that they should update their profile to add the missing data
    if(role==="company"){
        // if found user but no company record, create it with default values but if company record exists just update the contact email and phone if not exists
        await Company.findOrCreate({
            where: { user_id: user.id },
            defaults: {
                user_id: user.id,
                industry_id: null,
                company_size: null,
                contact_email: user.email,
                contact_phone: user.phone,
            }
        });
    } else if(role==="factory"){
        await Factory.findOrCreate({
            where: { user_id: user.id },
            defaults: {
                user_id: user.id,
                industry_id: null,
                factory_size: null,
                status: 'suspended',
                contact_email: user.email,
                contact_phone: user.phone,
            }
        });
    }
    // 5) create user profile if not exists
    const [profile] = await UserProfiles.findOrCreate({
        where: { user_id: user.id },
        defaults: {
            user_id: user.id,
            country: req.body.country || null,
            chat_preference: {},
            notifications_preference: {},
            profile_pic_file_id: null
        }
    });

    // 6) create auth provider record if not exists
    const [authProvider] = await UserAuthProvider.findOrCreate({
        where: {
            user_id: user.id,
            provider: "firebase"
        },
        defaults: {
            user_id: user.id,
            provider: "firebase",
            provider_uid: uid, // firebase uid
            email_verified: !!email_verified,
            firebase_provider
        }
    });

    // update auth provider data if exists
    await authProvider.update({
        provider_uid: uid,
        firebase_provider,
        email_verified: authProvider.email_verified || !!email_verified,
        phone_verified: authProvider.phone_verified // keep it as is
    });

    // 7) profile picture handling (only once)
    if (picture && !profile.profile_pic_file_id) { 
        // fetch the picture as a buffer and upload to S3, then save the file record and associate with profile
        const response = await axios.get(picture, { responseType: "arraybuffer" });
        const fileName = `${uuidv4()}.jpg`; // you can extract extension from content-type if needed
        const contentType = response.headers["content-type"] || "image/jpeg";
        // file extension can be determined from content-type if needed, for now we assume jpg
        const fileExt= contentType.split("/").pop() || "jpg";
        // uploadBufferToS3 must be implemented by you
        const key = await uploadToS3(response.data, "users/profile_pics", fileExt);

        const fileRecord = await Files.create({
            name: fileName,
            key,
            type: contentType,
        }, { returning: true });

        await profile.update({
            profile_pic_file_id: fileRecord.id
        });
    }

    // 8) OTP Logic
    // google/apple -> email is usually verified, phone is never verified
    const expireMinutes = parseInt(process.env.OTP_EXPIRE_TIME || "10");

    const otps = {
    expiry: new Date(Date.now() + expireMinutes * 60 * 1000)
    };

    const otpRecords = [];

    // if email is not verified (rare case)
    if (!authProvider.email_verified) {
        otps.email_otp = Math.floor(100000 + Math.random() * 900000).toString();

        otpRecords.push({
            user_id: user.id,
            otp: otps.email_otp,
            expiry: otps.expiry,
            status: "active",
            type: "email"
        });
    }

    // phone otp only if phone exists and not verified
    if (!authProvider.phone_verified) {
        otps.phone_otp = Math.floor(100000 + Math.random() * 900000).toString();

        otpRecords.push({
            user_id: user.id,
            otp: otps.phone_otp,
            expiry: otps.expiry,
            status: "active",
            type: "phone"
        });
    }
    user.last_login_at = new Date();
    await user.save();
    // expire old OTPs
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
    // send email otp if generated
    if (otps.email_otp) {
        await sendEmailOTP(user.email, `${user.f_name} ${user.l_name}`, otps.email_otp).catch(err => {
            console.error("Failed to send email OTP:", err.message);
        });
    }

    // send phone otp if generated
    if (otps.phone_otp) {
        await sendOTP(user.phone, otps.phone_otp).catch(err => {
            console.error("Failed to send phone OTP:", err.message);
        });
    }

    // 9) generate your system jwt
    const systemToken = jwt.sign(
        {
            user_id: user.id,
            role_id: user.role_id,
            f_name: user.f_name,
            l_name: user.l_name,
            email: user.email,
            phone: user.phone,
            email_verified: authProvider.email_verified,
            phone_verified: authProvider.phone_verified
        },
        Buffer.from(process.env.JWT_SECRET_KEY, "base64"),
        { expiresIn: process.env.LOGIN_JWT_EXPIRATION || "30d" }
    );

    return res.status(200).json({
        message: req.t("AUTH.SYNC_SUCCESS"),
        token: systemToken,
        user,
        verification_required: (!authProvider.email_verified || !authProvider.phone_verified),
        phone_required: !user.phone,
        otp_sent: {
            email: !!otps.email_otp,
            phone: !!otps.phone_otp
        },
        otps: otps
    });
});
module.exports= {
    verifyOTP,
    signin,
    signup,
    syncAuthUser
};