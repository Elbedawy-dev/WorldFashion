const express = require("express");
const authRoutes = require("./auth.routes");
const categoriesRoutes = require("./categories.routes");
const metaRoutes = require("./meta.routes");
const shopRoutes = require("./shop.routes");
const shopVerificationRoutes = require("./shop.verification.routes");
const adminShopRoutes = require("./admin.shops.routes");
const adminDocumentRoutes = require("./admin.documents.routes");
const shopProductRoutes = require("./shop.products.routes");
const shopOrderRoutes = require("./shop.orders.routes");
const shopOfferRoutes = require("./shop.offers.routes");
const shopCouponRoutes = require("./shop.coupons.routes");
const shopStatsRoutes = require("./shop.stats.routes");
const productRoutes = require("./products.routes");
const favoriteRoutes = require("./favorite.routes");
const meRoutes = require("./me.routes");
const cartRoutes = require("./cart.routes");
const orderRoutes = require("./order.routes");
const adminLedgerRoutes = require("./admin.ledger.routes");
const adminOrderRoutes = require("./admin.orders.routes");
const notificationRoutes = require("./notification.routes");
const conversationRoutes = require("./conversation.routes");
const reportRoutes = require("./report.routes");
const adminModerationRoutes = require("./admin.moderation.routes");
const paymentRoutes = require("./payment.routes");
const returnRoutes = require("./return.routes");
const shopReturnRoutes = require("./shop.returns.routes");
const reviewRoutes = require("./review.routes");
const adminUserRoutes = require("./admin.users.routes");
const adminStatsRoutes = require("./admin.stats.routes");
const adminAuditRoutes = require("./admin.audit.routes");
const deviceRoutes = require("./device.routes");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/categories", categoriesRoutes);
router.use("/meta", metaRoutes);
router.use("/shops/me/verification-documents", shopVerificationRoutes);
router.use("/shops", shopRoutes);
router.use("/shop/products", shopProductRoutes);
router.use("/shop/orders", shopOrderRoutes);
router.use("/shop/returns", shopReturnRoutes);
router.use("/shop/offers", shopOfferRoutes);
router.use("/shop/coupons", shopCouponRoutes);
router.use("/shop/stats", shopStatsRoutes);
router.use("/products", productRoutes);
router.use("/favorites", favoriteRoutes);
router.use("/me", meRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/returns", returnRoutes);
router.use("/reviews", reviewRoutes);
router.use("/notifications", notificationRoutes);
router.use("/conversations", conversationRoutes);
router.use("/reports", reportRoutes);
router.use("/payments", paymentRoutes);
router.use("/devices", deviceRoutes);
router.use("/admin", adminDocumentRoutes);
router.use("/admin", adminModerationRoutes);
router.use("/admin", adminStatsRoutes);
router.use("/admin/audit-logs", adminAuditRoutes);
router.use("/admin/users", adminUserRoutes);
router.use("/admin/shops", adminShopRoutes);
router.use("/admin/ledger", adminLedgerRoutes);
router.use("/admin/orders", adminOrderRoutes);

router.get("/admin/ping", auth, authorize("admin", "support"), (req, res) => {
  res.json({
    success: true,
    data: { ok: true },
  });
});

module.exports = router;
