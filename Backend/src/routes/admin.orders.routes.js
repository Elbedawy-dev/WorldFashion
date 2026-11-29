const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const {
  updateAdminSubOrderStatusSchema,
  listAdminOrders,
  getAdminSubOrder,
  updateAdminSubOrderStatus,
} = require("../controllers/admin.orders.controller");

const router = express.Router();

router.use(auth);

// Admin & Support: list orders and get detail (no costPrice for support)
router.get("/", authorize("admin", "support"), listAdminOrders);
router.get("/sub-orders/:id", authorize("admin", "support"), getAdminSubOrder);
router.get("/:id", authorize("admin", "support"), getAdminSubOrder);

// Admin only: change sub-order status
router.patch(
  "/sub-orders/:id/status",
  authorize("admin"),
  validate(updateAdminSubOrderStatusSchema),
  updateAdminSubOrderStatus
);

module.exports = router;
