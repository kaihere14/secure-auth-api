import dotenv from "dotenv";
dotenv.config({
  path: "./.env",
});

import {
  sendMail,
  emailVerificationMailGenContent,
  forgotPasswordMailgenContent,
} from "./utils/mailgen.js";

const testEmailFunction = async () => {
  try {
    // Test Email Verification Email
    const verificationMailContent = emailVerificationMailGenContent(
      "TestUser",
      "http://localhost:3000/verify-email?token=testVerificationToken",
    );
    await sendMail({
      email: "armanthakur200814@@gmail.com", // Replace with an email address you can check in Mailtrap
      subject: "Verify Your Account",
      mailgenContent: verificationMailContent,
    });
    console.log("Test email verification sent successfully!");

    // Test Forgot Password Email
    const forgotPasswordContent = forgotPasswordMailgenContent(
      "TestUser",
      "http://localhost:3000/reset-password?token=testResetToken",
    );
    await sendMail({
      email: "armanthakur200814@gmail.com", // Replace with an email address you can check in Mailtrap
      subject: "Reset Your Password",
      mailgenContent: forgotPasswordContent,
    });
    console.log("Test forgot password email sent successfully!");
  } catch (error) {
    console.error("Error sending test email:", error);
  }
};

testEmailFunction();
