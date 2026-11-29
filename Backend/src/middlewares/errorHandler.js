const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const { mapZodIssue } = require("./validate");

function sendError(res, statusCode, code, details) {
  const payload = { success: false, code };
  if (details && details.length) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.details);
  }

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(res, 413, CODES.FILE_TOO_LARGE);
    }
    return sendError(res, 400, CODES.VALIDATION_ERROR);
  }

  if (err.type === "entity.too.large" || err.status === 413) {
    return sendError(res, 413, CODES.FILE_TOO_LARGE);
  }

  if (err.message === "Not allowed by CORS") {
    return sendError(res, 403, CODES.FORBIDDEN);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    if (field === "owner") {
      return sendError(res, 409, CODES.SHOP_ALREADY_EXISTS);
    }
    if (field === "slug") {
      return sendError(res, 409, CODES.SLUG_TAKEN);
    }
    const code = field === "phone" ? CODES.PHONE_TAKEN : CODES.EMAIL_TAKEN;
    return sendError(res, 409, code);
  }

  if (err.name === "ValidationError") {
    const details = Object.keys(err.errors || {}).map((field) => {
      const item = err.errors[field];
      let code = CODES.VALIDATION_ERROR;
      if (item.kind === "required") {
        code = CODES.REQUIRED;
      } else if (field === "phone") {
        code = CODES.INVALID_PHONE;
      } else if (field === "email") {
        code = CODES.INVALID_EMAIL;
      }
      return { field, code };
    });
    return sendError(res, 400, CODES.VALIDATION_ERROR, details);
  }

  if (err.name === "CastError") {
    return sendError(res, 400, CODES.INVALID_ID);
  }

  if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError" ||
    err.name === "NotBeforeError"
  ) {
    return sendError(res, 401, CODES.UNAUTHORIZED);
  }

  if (err.name === "ZodError") {
    const details = (err.issues || []).map(mapZodIssue);
    return sendError(res, 400, CODES.VALIDATION_ERROR, details);
  }

  console.error(err);
  return sendError(res, 500, CODES.INTERNAL_ERROR);
}

module.exports = errorHandler;
