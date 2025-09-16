import Mailgen from "mailgen";
import nodemailer from "nodemailer";

const sendMail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: "default",
    product: {
      name: "Project Management App",
      link: process.env.CORS_ORIGIN || "http://localhost:3000",
    },
  });

  const emailText = mailGenerator.generatePlaintext(options.mailgenContent);
  const emailHtml = mailGenerator.generate(options.mailgenContent);

  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_TRAP_HOST,
    port: process.env.MAIL_TRAP_PORT,
    auth: {
      user: process.env.MAIL_TRAP_USER,
      pass: process.env.MAIL_TRAP_PASS,
    },
  });

  const mailOptions = {
    from: "project.x.mail.testing@gmail.com",
    to: options.email,
    subject: options.subject,
    text: emailText,
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(
      "Email Service Failed This might happen due to invalid credentials",
    );
  }
};

const emailVerificationMailGenContent = (username, verificationUrl) => {
  return {
    body: {
      name: username,

      intro:
        "welcome to project management app we are excited to have you on board",
      action: {
        instructions: "To verify your account, please click here:",
        button: {
          color: "#1a73e8",
          text: "Verify your account",
          link: verificationUrl,
        },
      },

      outro:
        "need help, or have questions? just reply to this email, we'd love to help you",
    },
  };
};

const forgotPasswordMailgenContent = (username, resetUrl) => {
  return {
    body: {
      name: username,
      intro:
        "You have received this email because a password reset request was made for your account.",
      action: {
        instructions:
          "To reset your password, please click on the following button:",
        button: {
          color: "#DC4C2F",
          text: "Reset your password",
          link: resetUrl,
        },
      },
      outro:
        "If you did not request a password reset, please ignore this email or contact support if you have concerns.",
    },
  };
};

export {
  emailVerificationMailGenContent,
  forgotPasswordMailgenContent,
  sendMail,
};
