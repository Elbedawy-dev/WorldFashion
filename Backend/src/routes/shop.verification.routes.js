const express = require("express");
const rateLimit = require("express-rate-limit");
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const uploadDoc = require("../middlewares/upload");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  uploadDocument,
  getMyDocuments,
} = require("../controllers/verificationDocuments.controller");

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id || req.user.id) : req.ip),
  handler: (req, res, next) => {
    next(new AppError(429, CODES.TOO_MANY_REQUESTS));
  },
});

router.use(auth, requireOwnShop);

router.post("/", uploadLimiter, uploadDoc, uploadDocument);
router.get("/", getMyDocuments);

module.exports = router;
