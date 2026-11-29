const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyAccessToken } = require("../utils/token");
const CODES = require("../constants/codes");

const auth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  const token = header.slice(7).trim();
  if (!token) {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  req.user = user;
  next();
});

module.exports = auth;
