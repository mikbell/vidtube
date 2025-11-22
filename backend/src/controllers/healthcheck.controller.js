import { ApiResponse } from "../utils/apiResponse.js";

const healthcheck = async (req, res, next) => {
  try {
    return res.status(200).json(new ApiResponse(200, "OK"));
  } catch (error) {
    next(error);
  }
};

export { healthcheck };
