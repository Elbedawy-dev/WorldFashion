const express = require("express");
const rateLimit = require("express-rate-limit");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  checkoutSchema,
  listOrdersQuerySchema,
  checkout,
  listMyOrders,
  getMyOrder,
  cancelMySubOrder,
} = require("../controllers/order.controller");

const router = express.Router();

const checkoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user ? String(req.user._id || req.user.id) : req.ip,
  handler: (req, res, next) => {
    next(new AppError(429, CODES.TOO_MANY_REQUESTS));
  },
});

router.use(auth);

router.post("/checkout", checkoutLimiter, validate(checkoutSchema), checkout);
router.get("/", validateQuery(listOrdersQuerySchema), listMyOrders);
router.get("/:id", getMyOrder);
router.patch("/:orderId/sub-orders/:subId/cancel", cancelMySubOrder);

module.exports = router;
