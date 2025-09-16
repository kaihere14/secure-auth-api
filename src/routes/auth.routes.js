import { Router } from "express";
import {
  registerUser,
  login,
  logoutUser,
  verifyEmail,
  resendEmail,
  getUser,
  refreshAccesToken,
  forgotPassword,
  resetForgotPassword,
  changePassowrd,
} from "../controllers/auth.controllers.js";
import { validate } from "../middlewares/validator.middlewares.js";
import { userRegisterValidator } from "../validators/index.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

//Unsecure Routes
router.route("/register").post(userRegisterValidator(), validate, registerUser);
router.route("/login").post(login);
router.route("/forgot-password").post(forgotPassword);
router.route("/reset-pass/:incomingToken").post(resetForgotPassword);
router.route("/verify-email/:verificationToken").get(verifyEmail);
router.route("/resend-email").get(resendEmail);
router.route("/refresh-access-token").get(refreshAccesToken);

//Secure Routes
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/getuser").get(verifyJWT, getUser);
router.route("/change-pass").post(verifyJWT, changePassowrd);

export default router;
