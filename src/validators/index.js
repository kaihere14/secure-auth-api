import { body } from "express-validator";

const userRegisterValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("email is required")
      .isEmail()
      .withMessage("email is invalid"),
    body("username")
      .trim()
      .notEmpty()
      .withMessage("please enter username")
      .isLength({ min: 3 })
      .withMessage("username must be at least three characters long"),
    body("password").trim().notEmpty().withMessage("Password is required"),
  ];
};

export { userRegisterValidator };
