const express = require("express");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const {
  createCouponSchema,
  updateCouponSchema,
  listCouponsQuerySchema,
  createCoupon,
  listMyCoupons,
  getMyCoupon,
  updateCoupon,
  deactivateCoupon,
} = require("../controllers/shop.coupons.controller");

const router = express.Router();

router.use(auth, requireOwnShop);

router.post("/", validate(createCouponSchema), createCoupon);
router.get("/", validateQuery(listCouponsQuerySchema), listMyCoupons);
router.get("/:id", getMyCoupon);
router.patch("/:id/deactivate", deactivateCoupon);
router.delete("/:id", deactivateCoupon);
router.patch("/:id", validate(updateCouponSchema), updateCoupon);

module.exports = router;
