const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const {catchError} = require('../../../utils/errors/catchError');
const AppError = require("../../../utils/errors/AppError");

const redisClient=require("../../../config/redis");
const sendOTP = require("../../services/SMS/sendOTPMISR.js");
const { sendEmailOTP } = require("../../services/emails/sender-config/sendEmail.js");
// SIGNIN
const signin = catchError(async (req, res, next) => {
    
    // Validate email and password presence
    const { email, password } = req.body;
    if (!email || !password) {
        return next(new AppError("Email and password are required", 400));
    }

    // Find user by email
    const user = await User.findOne({
        where: {
            email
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
        }]
    });
    if (!user) {
        return next(new AppError("Invalid email or password", 401));
    }

    // Check password validity
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
        return next(new AppError("Invalid email or password", 401));
    }
    const permissions =user.role.permissions.map(p => p.name)
    redisClient.set(`user:${user.id}`, JSON.stringify(permissions))
    // Generate JWT token
    const secret = Buffer.from(process.env.JWT_SECRET_KEY, 'base64');
    const token = jwt.sign(
        {user_id: user.id, role_id: user.role.id,username:user.username},
        secret,
        { expiresIn: process.env.JWT_EXPIRATION || "7d" }
    );
    res.status(200).json({ message: req.t("USER.LOGGED_IN"), token });
});

const signup=catchError(async (req, res, next) => {
    const {
        f_name,
        l_name,
        email,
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
    // create the user based on the role and the provided data and setting the email_verified and the phone_verified to false by default
    const new_user = await User.create({
        f_name,
        l_name,
        email,
        password,
        role,
        industry_id,
        company_size,
        country,
        coordinates
    });
    const user_profile=await UserProfile.create({
        user_id:new_user.id,
        country,
        chat_preferences: {},
        notifications_preferences: {},
        profile_pic_file_id:null
    });
    const auth_data=await AuthProvider.create({
        user_id:new_user.id,
        provider:"local",
        provider_uid:new_user.id,
        email_verified:false,
        phone_verified:false
    });
    const token=jwt.sign(
        {
            user_id: new_user.id,
            role: new_user.role,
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
        expiry: new Date(Date.now() + 10 * 60 * 1000) // OTP expires in 10 minutes
    };
    const db_otps = await Otp.bulkInsert([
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
    sendOTP(new_user.phone, otps.phone_otp).catch(err => {
        console.error('Failed to send OTP:', err.message);
    });
    sendEmailOTP(new_user.email, `${new_user.f_name} ${new_user.l_name}`, otps.email_otp).catch(err => {
        console.error('Failed to send OTP email:', err.message);
    });
    res.status(201).json({
        message: req.t("SUCCESS.USER_CREATED"),
        user: new_user,
        token,
        otps,
        verification_required: true
    });
});
module.exports= {
    signin,
    signup
};