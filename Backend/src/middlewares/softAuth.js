const User = require("../models/User");
const { verifyAccessToken } = require("../utils/token");

async function softAuth(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return next();
    }

    const token = header.slice(7).trim();
    if (!token) {
      return next();
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Optional auth never fails the request
  }

  return next();
}

module.exports = softAuth;
