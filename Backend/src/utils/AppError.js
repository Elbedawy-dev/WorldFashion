class AppError extends Error {
  constructor(statusCode, code, details) {
    super(code);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;
