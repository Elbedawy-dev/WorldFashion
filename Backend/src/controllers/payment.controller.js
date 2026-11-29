const { z } = require("zod");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const PaymentEvent = require("../models/PaymentEvent");
const Order = require("../models/Order");
const paymobProvider = require("../services/payment/paymob.provider");
const {
  handlePaymentSuccess,
  handlePaymentFailure,
} = require("../services/payment");

const mockConfirmSchema = z
  .object({
    orderId: z.string().trim().min(1),
    success: z.boolean(),
  })
  .strict();

const handleMockConfirm = asyncHandler(async (req, res) => {
  if (env.NODE_ENV === "production" || env.PAYMENT_PROVIDER !== "mock") {
    throw new AppError(403, CODES.FORBIDDEN);
  }

  const { orderId, success } = req.body;

  await PaymentEvent.create({
    provider: "mock",
    orderId,
    payload: req.body,
    receivedAt: new Date(),
  }).catch((err) => console.error("PaymentEvent log error:", err));

  let result;
  if (success) {
    result = await handlePaymentSuccess(orderId, {
      transactionId: `mock_txn_${Date.now()}`,
      paymentRef: `mock_ref_${orderId}`,
    });
  } else {
    result = await handlePaymentFailure(orderId, {
      reason: "MOCK_PAYMENT_REJECTED",
    });
  }

  res.json({
    success: true,
    data: { result },
  });
});

const handlePaymobWebhook = asyncHandler(async (req, res) => {
  // 1. Verify HMAC signature
  const isValid = paymobProvider.verifyHmac(req);
  if (!isValid) {
    throw new AppError(400, CODES.INVALID_SIGNATURE);
  }

  const obj = req.body?.obj || req.body;
  const orderId =
    obj.special_reference ||
    obj.order?.merchant_order_id ||
    req.query.orderId ||
    null;

  // 2. Save PaymentEvent collection entry for audit
  await PaymentEvent.create({
    provider: "paymob",
    orderId,
    payload: req.body,
    receivedAt: new Date(),
  }).catch((err) => console.error("PaymentEvent log error:", err));

  // 3. Process payment status asynchronously/safely without blocking webhook response
  if (orderId) {
    try {
      // Find order by ID or orderNumber
      const order = await Order.findOne({
        $or: [{ _id: orderId }, { orderNumber: orderId }],
      });

      if (order) {
        if (obj.success === true && obj.pending === false) {
          await handlePaymentSuccess(order._id, {
            transactionId: obj.id,
            providerData: obj,
          });
        } else if (obj.success === false && obj.pending === false) {
          await handlePaymentFailure(order._id, {
            reason: "TRANSACTION_FAILED",
            providerData: obj,
          });
        }
      }
    } catch (procErr) {
      console.error("[PAYMOB WEBHOOK PROCESSING ERROR]", procErr);
    }
  }

  // 4. Always answer 200 quickly after a valid signature
  res.status(200).json({ received: true });
});

module.exports = {
  mockConfirmSchema,
  handleMockConfirm,
  handlePaymobWebhook,
};
