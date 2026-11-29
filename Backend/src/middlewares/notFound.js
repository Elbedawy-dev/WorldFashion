const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

function notFound(req, res, next) {
  next(new AppError(404, CODES.NOT_FOUND));
}

module.exports = notFound;
