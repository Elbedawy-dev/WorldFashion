const cashProvider = require("./cash.provider");
const mockProvider = require("./mock.provider");
const paymobProvider = require("./paymob.provider");
const env = require("../../config/env");
const AppError = require("../../utils/AppError");
const CODES = require("../../constants/codes");
const Order = require("../../models/Order");
const SubOrder = require("../../models/SubOrder");
const Product = require("../../models/Product");
const Cart = require("../../models/Cart");
const Shop = require("../../models/Shop");
const Coupon = require("../../models/Coupon");
const CouponRedemption = require("../../models/CouponRedemption");
const Notification = require("../../models/Notification");
const { SHOP_PREPARE_HOURS } = require("../../config/platform");

const providers = {
  cod: cashProvider,
  online: env.PAYMENT_PROVIDER === "paymob" ? paymobProvider : mockProvider,
};

function getProvider(method) {
  const provider = providers[method];
  if (!provider) {
    throw new AppError(400, CODES.PAYMENT_METHOD_NOT_SUPPORTED);
  }
  return provider;
}

/**
 * handlePaymentSuccess(orderId, providerData)
 * Idempotent: ignore if already paid.
 * 1. Checks and performs atomic stock decrement for all items.
 * 2. If any item sold out:
 *    - Rollback decremented stock
 *    - Call provider.refund(order)
 *    - Mark order paymentStatus = "refunded"
 *    - Cancel sub-orders with reason SOLD_OUT_DURING_PAYMENT
 *    - Notify customer
 * 3. If all succeed:
 *    - Mark order paymentStatus = "paid", paidAt = now
 *    - Sub-orders status -> "placed", prepareBy recalculated from now
 *    - Remove purchased items from cart
 *    - Notify merchants and customer
 */
async function handlePaymentSuccess(orderId, providerData = {}) {
  const order = await Order.findById(orderId).populate("subOrders");
  if (!order) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  // Idempotency: ignore if already marked as paid
  if (order.paymentStatus === "paid") {
    return { alreadyPaid: true, order };
  }

  const provider = getProvider(order.paymentMethod);

  // Extract all items across all subOrders
  const allItems = [];
  for (const subOrder of order.subOrders) {
    for (const item of subOrder.items) {
      allItems.push({
        product: item.product,
        variantId: item.variantId,
        qty: item.qty,
        subOrderId: subOrder._id,
      });
    }
  }

  // Atomic stock decrement
  const decremented = [];
  let soldOut = false;

  for (const item of allItems) {
    const result = await Product.updateOne(
      {
        _id: item.product,
        variants: {
          $elemMatch: {
            _id: item.variantId,
            stock: { $gte: item.qty },
          },
        },
      },
      {
        $inc: { "variants.$.stock": -item.qty },
      }
    );

    if (result.modifiedCount !== 1) {
      soldOut = true;
      break;
    }

    decremented.push(item);
  }

  // If sold out meanwhile: rollback, refund, cancel sub-orders
  if (soldOut) {
    for (const d of decremented) {
      await Product.updateOne(
        { _id: d.product, "variants._id": d.variantId },
        { $inc: { "variants.$.stock": d.qty } }
      ).catch(console.error);
    }

    // Call refund on provider
    await provider.refund(order, order.totals.grandTotal, {
      reason: "SOLD_OUT_DURING_PAYMENT",
    }).catch(console.error);

    order.paymentStatus = "refunded";
    order.paymentRef =
      providerData?.transactionId || providerData?.paymentRef || order.paymentRef;
    await order.save();

    for (const subOrder of order.subOrders) {
      subOrder.status = "cancelled";
      subOrder.cancelReason = "Item sold out during payment processing";
      subOrder.cancelReasonCode = "SOLD_OUT_DURING_PAYMENT";
      subOrder.statusHistory.push({
        status: "cancelled",
        at: new Date(),
        reason: "SOLD_OUT_DURING_PAYMENT",
      });
      await subOrder.save();

      // Release coupon if used
      const redemptions = await CouponRedemption.find({
        subOrder: subOrder._id,
      });
      for (const r of redemptions) {
        await Coupon.updateOne(
          { _id: r.coupon },
          { $inc: { usedCount: -1 } }
        ).catch(console.error);
        await CouponRedemption.deleteOne({ _id: r._id }).catch(console.error);
      }
    }

    await Notification.create({
      user: order.customer,
      type: "ORDER_REFUNDED_SOLD_OUT",
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        message:
          "Unfortunately, an item sold out before your payment completed. Your payment has been fully refunded.",
      },
    }).catch(console.error);

    return {
      success: false,
      soldOut: true,
      order,
    };
  }

  // All stock decrements succeeded: complete order
  order.paymentStatus = "paid";
  order.paidAt = new Date();
  if (providerData?.transactionId || providerData?.paymentRef) {
    order.paymentRef = String(providerData.transactionId || providerData.paymentRef);
  }
  await order.save();

  const now = new Date();
  const prepareByDate = new Date(
    now.getTime() + SHOP_PREPARE_HOURS * 60 * 60 * 1000
  );

  for (const subOrder of order.subOrders) {
    subOrder.status = "placed";
    subOrder.prepareBy = prepareByDate;
    subOrder.statusHistory.push({
      status: "placed",
      at: now,
      reason: "ONLINE_PAYMENT_CONFIRMED",
    });
    await subOrder.save();

    // Notify merchant
    const shop = await Shop.findById(subOrder.shop);
    if (shop?.owner) {
      await Notification.create({
        user: shop.owner,
        type: "SUB_ORDER_PLACED",
        data: {
          subOrderId: subOrder._id,
          orderId: order._id,
          orderNumber: order.orderNumber,
          fulfillment: subOrder.fulfillment,
          prepareBy: prepareByDate,
        },
      }).catch(console.error);
    }
  }

  // Remove purchased items from customer's Cart
  const cart = await Cart.findOne({ user: order.customer });
  if (cart) {
    const purchasedKeys = new Set(
      allItems.map((it) => `${it.product.toString()}_${it.variantId.toString()}`)
    );
    cart.items = cart.items.filter(
      (it) => !purchasedKeys.has(`${it.product.toString()}_${it.variantId.toString()}`)
    );
    await cart.save();
  }

  // Notify customer
  await Notification.create({
    user: order.customer,
    type: "ORDER_PAYMENT_SUCCESS",
    data: {
      orderId: order._id,
      orderNumber: order.orderNumber,
      message: "Your payment was confirmed and your order has been placed with the shops.",
    },
  }).catch(console.error);

  return { success: true, order };
}

/**
 * handlePaymentFailure(orderId, opts)
 * Sets paymentStatus = "failed", cancels sub-orders (no stock to restore).
 */
async function handlePaymentFailure(orderId, { reason = "PAYMENT_FAILED", providerData = null } = {}) {
  const order = await Order.findById(orderId).populate("subOrders");
  if (!order) {
    return;
  }

  if (order.paymentStatus === "paid") {
    // Cannot fail an already paid order
    return;
  }

  order.paymentStatus = "failed";
  if (providerData?.transactionId || providerData?.paymentRef) {
    order.paymentRef = String(providerData.transactionId || providerData.paymentRef);
  }
  await order.save();

  for (const subOrder of order.subOrders) {
    if (subOrder.status === "awaiting_payment") {
      subOrder.status = "cancelled";
      subOrder.cancelReason = reason;
      subOrder.cancelReasonCode = reason;
      subOrder.statusHistory.push({
        status: "cancelled",
        at: new Date(),
        reason,
      });
      await subOrder.save();
    }
  }

  await Notification.create({
    user: order.customer,
    type: "ORDER_PAYMENT_FAILED",
    data: {
      orderId: order._id,
      orderNumber: order.orderNumber,
      reason,
      message: "Online payment was not completed or failed. Your order has been cancelled.",
    },
  }).catch(console.error);
}

module.exports = {
  getProvider,
  handlePaymentSuccess,
  handlePaymentFailure,
};
