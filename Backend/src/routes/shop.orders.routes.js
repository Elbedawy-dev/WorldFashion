const express = require("express");
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const validate = require("../middlewares/validate");
const {
  updateStatusSchema,
  listShopOrders,
  getShopOrder,
  updateShopOrderStatus,
} = require("../controllers/shop.orders.controller");

const router = express.Router();

router.use(auth, requireOwnShop);

router.get("/", listShopOrders);
router.get("/:id", getShopOrder);
router.patch("/:id/status", validate(updateStatusSchema), updateShopOrderStatus);

module.exports = router;
