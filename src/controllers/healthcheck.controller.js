import { apiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/aysnc-handler.js";

// const healthcheck = async (req, res, next) => {
//   try {
//     res
//       .status(200)
//       .json(new apiResponse(200, { message: "server is running" }));
//   } catch (error) {
//     next(error);
//   }
// };

const healthcheck = asyncHandler(async (req, res, next) => {
  res.status(200).json(new apiResponse(200, { message: "Server is runing" }));
});

export { healthcheck };
