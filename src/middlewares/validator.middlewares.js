import { validationResult } from "express-validator";
import { apiError } from "../utils/api-error.js";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const extratcedErrors = [];
  errors.array().map((err) => extratcedErrors.push({ [err.path]: err.msg }));
  throw new apiError(402, "Received Data is not valid", extractedErrors);
};
