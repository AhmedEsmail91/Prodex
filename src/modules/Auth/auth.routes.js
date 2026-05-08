const express = require("express");
const authVal = require('./auth.validation')
const validation = require("../../middlewares/validation");

const authController=require('./auth.controller')
const {Auth} = require("../../middlewares/auth");

const authRouter = express.Router();

authRouter.post('/sign-up',
  validation(authVal.signupSchemaVal),
  authController.signup);

authRouter.post('/verify-otp', Auth.Authenticate, validation(authVal.OTPScehma), authController.verifyOTP);
authRouter.post('/sync-auth/sign-up',validation(authVal.syncAuthUserVal), authController.syncAuthUser);
authRouter.post('/sign-in', validation(authVal.signinSchemaVal), authController.signin);
// authRouter.patch('/changePassword',authMiddleware.Authenticate, validation(authVal.changePasswordSchemaVal), authController.changeAuthUserPassword);

// authRouter.post('/resetPassword', validation(authVal.resetPasswordRequestVal), authController.resetPasswordRequest);
// authRouter.patch('/resetUserPassword/:token', validation(authVal.resetUserPasswordVal), authController.resetUserPassword);

authRouter.post('/sync-auth-user', authController.syncAuthUser);

module.exports = authRouter;