const Joi = require('joi')
// user registering
const signupSchemaVal = Joi.object({
    f_name: Joi.string().min(2).max(20).required(),
    l_name: Joi.string().min(2).max(20).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^01[0125][0-9]{8}$/).required(), // Egyptian mobile number pattern ex: 01012345678
    role: Joi.string().required().valid('company', 'factory'),
    industry_id: Joi.string().uuid().required(),
    company_size: Joi.string().required(),
    country: Joi.string().required(),
    coordinates: Joi.string().pattern(/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/).optional(),
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).required(),
}) // Require either role or mode, but not both
const signinSchemaVal = Joi.object({
    phone: Joi.string().pattern(/^01[0125][0-9]{8}$/).required(), // Egyptian mobile number pattern ex: 01012345678
    password: Joi.string().required(),
    // optional: when omitted the first eligible role (company/factory/admin) is activated
    mode: Joi.string().valid('company', 'factory', 'admin').optional(),
})

const switchModeSchemaVal = Joi.object({
    mode: Joi.string().valid('company', 'factory', 'admin').required(),
})

const resendOTPSchemaVal = Joi.object({
    type: Joi.string().valid('email', 'phone').required()
})
const changePasswordSchemaVal = Joi.object({
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).required(),
    rePassword: Joi.valid(Joi.ref('password')).required(),
})
const OTPScehma = Joi.object({
    type: Joi.string().valid('email', 'phone').required(),
    otp: Joi.string().length(6).required()
})
const resetPasswordRequestVal=Joi.object({
    email: Joi.string().email().required(),
})
const resetUserPasswordVal=Joi.object({
    password: Joi.string().pattern(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/).required(),
    rePassword: Joi.valid(Joi.ref('password')).required(),
    token: Joi.string().required()
})
const syncAuthUserVal=Joi.object({
    phone: Joi.string().pattern(/^01[0125][0-9]{8}$/).required(), // Egyptian mobile number pattern ex: 01012345678
    country: Joi.string().required(),
    role: Joi.string().required().valid('company', 'factory'),
    industry_id: Joi.string().uuid().required(),
})


module.exports= {
    signupSchemaVal,
    signinSchemaVal,
    switchModeSchemaVal,
    changePasswordSchemaVal,
    OTPScehma,
    resendOTPSchemaVal,
    resetPasswordRequestVal,
    resetUserPasswordVal,
    syncAuthUserVal
}