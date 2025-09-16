import { User } from "../models/user.models.js";
import { apiResponse } from "../utils/api-response.js";
import { apiError } from "../utils/api-error.js";
// We no longer need to import asyncHandler here
import { sendMail } from "../utils/mailgen.js";
import {
  emailVerificationMailGenContent,
  forgotPasswordMailgenContent,
} from "../utils/mailgen.js";
import { asyncHandler } from "../utils/aysnc-handler.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { userRegisterValidator } from "../validators/index.js";

const generateAccessAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    throw new apiError(500, console.log(error));
  }
};

const registerUser = async (req, res) => {
  try {
    const { email, username, password, role } = req.body;

    // Check if user already exists
    const existerdUser = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (existerdUser) {
      throw new apiError(409, "Username or email already exist");
    }

    // Create a new user in the database
    const user = await User.create({
      email,
      password,
      username,
      isEmailVerified: false,
    });

    // Generate and save the temporary token for email verification
    const { hashedToken, tokenExpiry, unHashedToken } =
      user.generateTempToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
      user._id,
    );
    await user.save({ validateBeforeSave: false });

    // Send the verification email
    await sendMail({
      email: user.email,
      subject: "Please verify your email",
      mailgenContent: emailVerificationMailGenContent(
        user.username,
        `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unHashedToken}`,
      ),
    });
    // Find and return the newly created user (excluding sensitive fields)
    const createdUser = await User.findById(user._id).select(
      "-password -emailVerificationToken -emailVerificationExpiry -forgotPasswordToken -forgotPasswordExpiry -refreshToken",
    );

    if (!createdUser) {
      throw new apiError(
        500,
        "Something went wrong while registering the user",
      );
    }

    // Return the successful response
    return res
      .status(201)
      .json(
        new apiResponse(
          201,
          { user: createdUser },
          "user registered successfully and verification email has been sent on your email",
        ),
      );
  } catch (error) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: error.errors,
    });
  }
};

const login = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  if (!email) {
    throw new apiError(400, " Email is required");
  }
  const user = await User.findOne({ email });
  if (!user) {
    throw new apiError(400, "User does not exist");
  }
  const result = await user.isPasswordCorrect(password);
  if (!result) {
    throw new apiError(409, "password is incorrect");
  }
  const { refreshToken, accessToken } = await generateAccessAndRefreshToken(
    user._id,
  );

  const loginUser = await User.findById(user._id).select(
    "-password -emailVerificationToken -emailVerificationExpiry -forgotPasswordToken -forgotPasswordExpiry ",
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accestoken", accessToken, options)
    .cookie("refreshtoken", refreshToken, options)
    .json(new apiResponse(200, "User login Succefully"));
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: "",
      },
    },
    {
      new: true,
    },
  );
  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accestoken", options)
    .clearCookie("refreshtoken", options)
    .json(new apiResponse(200, "user logged out"));
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { verificationToken } = req.params;
  if (!verificationToken) {
    throw new apiError(404, "Verification token missing ");
  }
  let hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new apiError(409, "Invalid/Expiry Token");
  }

  user.isEmailVerified = true;
  await user.save({ validateBeforeSave: false });
  res.status(200).json(new apiResponse(200, "email verified succefully"));
});

const resendEmail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new apiError(404, "User not found");
  }
  if (user.isEmailVerified) {
    throw new apiError(409, "Email Address is verified already");
  }
  const { hashedToken, tokenExpiry, unHashedToken } = user.generateTempToken();
  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpiry = tokenExpiry;

  await user.save({ validateBeforeSave: false });

  await sendMail({
    email: user.email,
    subject: "Please re-verify your email",
    mailgenContent: emailVerificationMailGenContent(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unHashedToken}`,
    ),
  });

  return res
    .status(200)
    .json(new apiResponse(200, "Email resent successfully"));
});

const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new apiError(404, "User not found");
  }
  return res.status(200).json(new apiResponse(200, user));
});

const refreshAccesToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshtoken;

  if (!incomingRefreshToken) {
    throw new apiError(404, "refresh token not found");
  }
  const user = await User.findById(req.user._id);
  const verifyRefreshToken = jwt.sign(
    incomingRefreshToken,
    process.env.REFRESH_TOKEN_SECRETY,
  );

  if (!verifyRefreshToken) {
    throw new apiError(409, "invalid refresh token");
  }

  if (incomingRefreshToken != user.refreshToken) {
    throw new apiError(409, "User already  logged  out");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
  );
  user.refreshToken = refreshToken;

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accestoken", accessToken, options)
    .cookie("refreshtoken", refreshToken, options)
    .json(new apiResponse(200, "Access token updated succesfully"));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new apiError(404, "Please enter a valid email");
  }
  const user = await User.findOne({ email });

  if (!user) {
    throw new apiError(404, "User not found with the email");
  }

  const { hashedToken, unHashedToken, tokenExpiry } =
    await user.generateTempToken();
  user.forgotPasswordToken = hashedToken;
  user.forgotPasswordExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });
  await sendMail({
    email: user.email,
    subject: "Reset Your Password",
    mailgenContent: forgotPasswordMailgenContent(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unHashedToken}`,
    ),
  });

  return res
    .status(200)
    .json(new apiResponse(200, "reset email sent successfully"));
});

const resetForgotPassword = asyncHandler(async (req, res) => {
  const { incomingToken } = req.params;

  if (!incomingToken) {
    throw new apiError(404, "Unauthorized access");
  }
  const hashedIncomingToken = crypto
    .createHash("sha256")
    .update(incomingToken)
    .digest("hex");

  const user = await User.findOne({
    forgotPasswordToken: hashedIncomingToken,
    forgotPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new apiError(409, "Invalid or Expired Token");
  }
  const { pass } = req.body;
  user.password = pass;
  user.forgotPasswordExpiry = undefined;
  user.forgotPasswordToken = undefined;
  await user.save({ validateBeforeSave: false });
  return res
    .status(200)
    .json(new apiResponse(200, "Password Updated succesfully"));
});

const changePassowrd = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { pass } = req.body;
  if (!user) {
    throw new apiError(404, "User not found ind database");
  }
  user.password = pass;
  user.save({ validateBeforeSave: false });
  return res
    .status(200)
    .json(new apiResponse(200, "Password changed succssfully"));
});

export {
  resendEmail,
  registerUser,
  login,
  logoutUser,
  verifyEmail,
  getUser,
  refreshAccesToken,
  forgotPassword,
  resetForgotPassword,
  changePassowrd,
};
