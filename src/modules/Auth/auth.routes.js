const express = require("express");
const authVal = require('./auth.validation')
const validation = require("../../middlewares/validation");

const authController=require('./auth.controller')
const {Auth} = require("../../middlewares/auth");

const authRouter = express.Router();

authRouter.post('/sign-up',
  validation(authVal.signupSchemaVal),
  authController.signup);

authRouter.post('/verifyOTP',Auth.Authenticate, validation(authVal.OTPScehma), authController.verifyOTP);

authRouter.post('/sign-in', validation(authVal.signinSchemaVal), authController.signin);
// authRouter.patch('/changePassword',authMiddleware.Authenticate, validation(authVal.changePasswordSchemaVal), authController.changeAuthUserPassword);

// authRouter.post('/resetPassword', validation(authVal.resetPasswordRequestVal), authController.resetPasswordRequest);
// authRouter.patch('/resetUserPassword/:token', validation(authVal.resetUserPasswordVal), authController.resetUserPassword);

// const admin = require("../../../config/firebase");
// const { Auth } = require("firebase-admin/auth");



// authRouter.post("/firebase/login", async (req, res) => {
//   try {
//     const { token } = req.body;

//     const decoded = await admin.auth().verifyIdToken(token);

//     const { uid, email, name, picture } = decoded;

//     // 1) Check if user exists in DB
//     // 2) If not exists => create user (signup)
//     // 3) If exists => login

//     return res.json({
//       message: "Authenticated successfully",
//       user: {
//         uid,
//         email,
//         name,
//         picture,
//       },
//     });
//   } catch (err) {
//     return res.status(401).json({ message: "Invalid Firebase token" });
//   }
// });

module.exports = authRouter;