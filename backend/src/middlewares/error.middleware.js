import { ApiError } from "../utils/apiError.js";

const errorHandler = (err, req, res, next) => {
  // Se è già un ApiError, usa i suoi dettagli
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
      success: false,
      ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
  }

  // Per altri errori (errori non gestiti)
  const statusCode = err.statusCode || 500;
  const message = err.message || "Errore interno del server";

  return res.status(statusCode).json({
    statusCode,
    message,
    success: false,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export { errorHandler };
