const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, CODES.FORBIDDEN));
    }
    next();
  };
}

module.exports = authorize;
