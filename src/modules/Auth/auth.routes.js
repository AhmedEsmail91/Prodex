const express = require("express");
const authVal = require('./auth.validation')
const validation = require("../../middlewares/validation");

const authController=require('./auth.controller');
const { syncAuthUser } = require("./firebase.auth");
const {Auth} = require("../../middlewares/auth");
const { get_device_info } = require("../../../utils/commons.js");

const authRouter = express.Router();
authRouter.use(get_device_info); // Middleware to extract device information from the request

authRouter.post('/sign-up',
  validation(authVal.signupSchemaVal),
  authController.signup);

authRouter.post('/verify-otp', Auth.Authenticate, validation(authVal.OTPScehma), authController.verifyOTP);
authRouter.post('/sync-auth/sign-up',validation(authVal.syncAuthUserVal), syncAuthUser);
authRouter.post('/sign-in', validation(authVal.signinSchemaVal), authController.signin);
authRouter.post('/resend-otp', Auth.Authenticate, validation(authVal.resendOTPSchemaVal), authController.resend_otp_typed);
// authRouter.patch('/changePassword',authMiddleware.Authenticate, validation(authVal.changePasswordSchemaVal), authController.changeAuthUserPassword);

// authRouter.post('/resetPassword', validation(authVal.resetPasswordRequestVal), authController.resetPasswordRequest);
// authRouter.patch('/resetUserPassword/:token', validation(authVal.resetUserPasswordVal), authController.resetUserPassword);
authRouter.patch('/switch-mode', Auth.Authenticate, authController.switch_mode);
authRouter.post("/logout", Auth.Authenticate, authController.logout);
authRouter.post('/sync-auth-user', syncAuthUser);

module.exports = authRouter;