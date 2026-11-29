const env = require("../../config/env");
const AppError = require("../../utils/AppError");
const CODES = require("../../constants/codes");

module.exports = {
  method: "online",
  providerName: "mock",
  requiresOnlinePayment: true,

  async initiate(order) {
    if (env.NODE_ENV === "production") {
      throw new AppError(403, CODES.FORBIDDEN, [
        { message: "Mock payment provider is forbidden in production environment." },
      ]);
    }

    const orderId = order._id ? order._id.toString() : order.id;
    const orderNumber = order.orderNumber || "";
    const grandTotal = order.totals?.grandTotal || 0;

    // Fake checkout URL for frontend or testing
    const baseUrl = env.CLIENT_ORIGIN || "http://localhost:5173";
    const paymentUrl = `${baseUrl}/mock-payment?orderId=${orderId}&orderNumber=${encodeURIComponent(
      orderNumber
    )}&amount=${grandTotal}`;

    return {
      provider: "mock",
      paymentRef: `mock_ref_${orderId}`,
      paymentUrl,
      orderId,
      amount: grandTotal,
    };
  },

  async refund(order, amount, { reason } = {}) {
    if (env.NODE_ENV === "production") {
      throw new AppError(403, CODES.FORBIDDEN);
    }

    const orderId = order._id ? order._id.toString() : order.id;
    console.log(
      `[MOCK PAYMENT REFUND] Refunded ${amount} piasters for order ${orderId}. Reason: ${
        reason || "N/A"
      }`
    );

    return {
      success: true,
      provider: "mock",
      refundRef: `mock_refund_${Date.now()}`,
      orderId,
      amount,
      reason: reason || null,
    };
  },
};
