const express = require("express");
const rateLimit = require("express-rate-limit");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const { uploadImage } = require("../middlewares/upload");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
  updateProductStatusSchema,
  createProduct,
  listMyProducts,
  getMyProduct,
  updateProduct,
  updateProductStatus,
  uploadProductImageHandler,
} = require("../controllers/shop.products.controller");

const router = express.Router();

const productImageUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user ? String(req.user._id || req.user.id) : req.ip,
  handler: (req, res, next) =>
    next(new AppError(429, CODES.TOO_MANY_REQUESTS)),
});

router.use(auth, requireOwnShop);

router.post(
  "/images",
  productImageUploadLimiter,
  uploadImage,
  uploadProductImageHandler
);
router.post("/", validate(createProductSchema), createProduct);
router.get("/", validateQuery(listProductsQuerySchema), listMyProducts);
router.get("/:id", getMyProduct);
router.patch("/:id/status", validate(updateProductStatusSchema), updateProductStatus);
router.patch("/:id", validate(updateProductSchema), updateProduct);

module.exports = router;
