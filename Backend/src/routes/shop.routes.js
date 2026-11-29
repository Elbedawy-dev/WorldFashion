const express = require("express");
const rateLimit = require("express-rate-limit");
const validate = require("../middlewares/validate");
const auth = require("../middlewares/auth");
const softAuth = require("../middlewares/softAuth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const { validateQuery } = validate;
const {
  listReviewsQuerySchema,
  getShopReviews,
} = require("../controllers/review.controller");
const { uploadImage } = require("../middlewares/upload");
const { OTP_RATE_LIMIT_PER_HOUR } = require("../config/platform");
const {
  applyShopSchema,
  updateApplicationSchema,
  updateProfileSchema,
  listPublicShopsQuerySchema,
  updateDeliverySchema,
  updateReturnsSchema,
  listMyViolationsQuerySchema,
  apply,
  getMe,
  updateApplication,
  resubmitApplication,
  updateProfile,
  updateLogo,
  updateCover,
  addGalleryImage,
  removeGalleryImage,
  updateDelivery,
  updateReturns,
  getMyViolations,
  listPublicShops,
  getPublicShopBySlug,
  getPublicShop,
  followShop,
  unfollowShop,
  getMyBalance,
  getMyLedger,
} = require("../controllers/shop.controller");
const {
  verifyPhoneOtpSchema,
  sendShopPhoneOtp,
  verifyShopPhoneOtp,
} = require("../controllers/shop.phoneOtp.controller");

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id || req.user.id) : req.ip),
  handler: (req, res, next) => next(new AppError(429, CODES.TOO_MANY_REQUESTS)),
});

const otpSendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: OTP_RATE_LIMIT_PER_HOUR,
  skipFailedRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id || req.user.id) : req.ip),
  handler: (req, res, next) => next(new AppError(429, CODES.TOO_MANY_REQUESTS)),
});

router.get("/", validateQuery(listPublicShopsQuerySchema), listPublicShops);
router.post("/apply", auth, validate(applyShopSchema), apply);
router.get("/me", auth, getMe);
router.patch(
  "/me/application",
  auth,
  requireOwnShop,
  validate(updateApplicationSchema),
  updateApplication
);
router.post("/me/resubmit", auth, requireOwnShop, resubmitApplication);
router.post(
  "/me/phone-otp/send",
  auth,
  requireOwnShop,
  otpSendLimiter,
  sendShopPhoneOtp
);
router.post(
  "/me/phone-otp/verify",
  auth,
  requireOwnShop,
  validate(verifyPhoneOtpSchema),
  verifyShopPhoneOtp
);
router.patch(
  "/me/profile",
  auth,
  requireOwnShop,
  validate(updateProfileSchema),
  updateProfile
);
router.patch(
  "/me/returns",
  auth,
  requireOwnShop,
  validate(updateReturnsSchema),
  updateReturns
);
router.get(
  "/me/violations",
  auth,
  requireOwnShop,
  validateQuery(listMyViolationsQuerySchema),
  getMyViolations
);
router.get("/me/balance", auth, requireOwnShop, getMyBalance);
router.get("/me/ledger", auth, requireOwnShop, getMyLedger);

router.put("/me/images/logo", auth, requireOwnShop, uploadLimiter, uploadImage, updateLogo);
router.put("/me/images/cover", auth, requireOwnShop, uploadLimiter, uploadImage, updateCover);
router.post("/me/images/gallery", auth, requireOwnShop, uploadLimiter, uploadImage, addGalleryImage);
router.delete(
  "/me/images/gallery/:publicId",
  auth,
  requireOwnShop,
  removeGalleryImage
);

router.patch(
  "/me/delivery",
  auth,
  requireOwnShop,
  validate(updateDeliverySchema),
  updateDelivery
);

router.get("/by-slug/:slug", softAuth, getPublicShopBySlug);

router.post("/:id/follow", auth, followShop);
router.delete("/:id/follow", auth, unfollowShop);
router.get("/:id/reviews", validateQuery(listReviewsQuerySchema), getShopReviews);
router.get("/:id", softAuth, getPublicShop);

module.exports = router;
