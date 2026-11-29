const express = require("express");
const rateLimit = require("express-rate-limit");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  createReportSchema,
  createReport,
} = require("../controllers/report.controller");

const router = express.Router();

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id || req.user.id) : req.ip),
  handler: (req, res, next) => next(new AppError(429, CODES.TOO_MANY_REQUESTS)),
});

router.use(auth);
router.post("/", reportLimiter, validate(createReportSchema), createReport);

module.exports = router;
