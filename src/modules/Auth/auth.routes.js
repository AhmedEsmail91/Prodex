const express = require("express");
const authVal = require('./auth.validation')
const validation = require("../../middlewares/validation");

const authController = require('./auth.controller');
const { syncAuthUser } = require("./firebase.auth");
const { Auth } = require("../../middlewares/auth");

const authRouter = express.Router();

authRouter.post('/sign-up',
  validation(authVal.signupSchemaVal),
  authController.signup);

authRouter.post('/sign-in', validation(authVal.signinSchemaVal), authController.signin);

// verification endpoints accept the short-lived verification token or an access token
authRouter.post('/verify-otp', Auth.AuthenticateVerification, validation(authVal.OTPScehma), authController.verifyOTP);
authRouter.post('/resend-otp', Auth.AuthenticateVerification, validation(authVal.resendOTPSchemaVal), authController.resend_otp_typed);

authRouter.patch('/switch-mode', Auth.Authenticate, validation(authVal.switchModeSchemaVal), authController.switch_mode);
authRouter.post("/logout", Auth.Authenticate, authController.logout);

// firebase authentication (both paths kept for backward compatibility)
authRouter.post('/sync-auth/sign-up', validation(authVal.syncAuthUserVal), syncAuthUser);
authRouter.post('/sync-auth-user', validation(authVal.syncAuthUserVal), syncAuthUser);

module.exports = authRouter;
