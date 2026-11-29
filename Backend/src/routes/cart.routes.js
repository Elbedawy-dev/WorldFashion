const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  addItemSchema,
  updateItemSchema,
  validateCouponSchema,
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  validateCoupon,
} = require("../controllers/cart.controller");

const router = express.Router();

router.use(auth);

router.get("/", getCart);
router.post("/items", validate(addItemSchema), addItem);
router.patch("/items/:itemId", validate(updateItemSchema), updateItem);
router.delete("/items/:itemId", removeItem);
router.delete("/", clearCart);
router.post("/coupons/validate", validate(validateCouponSchema), validateCoupon);

module.exports = router;
