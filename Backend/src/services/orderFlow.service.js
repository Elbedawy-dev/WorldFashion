const SubOrder = require("../models/SubOrder");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const Coupon = require("../models/Coupon");
const CouponRedemption = require("../models/CouponRedemption");
const { notify } = require("./notify.service");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const { PICKUP_WINDOW_DAYS } = require("../config/platform");
const { accrueCommission } = require("./commission.service");
const { addViolation } = require("./violations.service");
const { getProvider } = require("./payment");

async function transitionSubOrder(
  subOrderId,
  toStatus,
  { actor = null, reason = null, cancelReasonCode = null } = {}
) {
  // 1. Fetch current sub-order
  const currentSubOrder = await SubOrder.findById(subOrderId);
  if (!currentSubOrder) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  const fromStatus = currentSubOrder.status;

  // 2. Validate allowed state transitions
  if (toStatus === "ready") {
    if (fromStatus !== "placed") {
      throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
    }
  } else if (toStatus === "out_for_delivery") {
    if (fromStatus !== "ready" || currentSubOrder.fulfillment !== "delivery") {
      throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
    }
  } else if (toStatus === "completed") {
    if (!["ready", "out_for_delivery"].includes(fromStatus)) {
      throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
    }
  } else if (toStatus === "cancelled") {
    if (!["placed", "ready", "out_for_delivery"].includes(fromStatus)) {
      throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
    }
  } else {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  // 3. Prepare update payload
  const actorId = actor?._id || actor?.id || (typeof actor === "string" ? actor : null);
  const historyEntry = {
    status: toStatus,
    at: new Date(),
    by: actorId,
    reason: reason || null,
  };

  const updateFields = {
    $set: { status: toStatus },
    $push: { statusHistory: historyEntry },
  };

  if (toStatus === "ready" && currentSubOrder.fulfillment === "pickup") {
    updateFields.$set.pickupBy = new Date(
      Date.now() + PICKUP_WINDOW_DAYS * 24 * 60 * 60 * 1000
    );
  }

  if (toStatus === "cancelled") {
    updateFields.$set.cancelledBy = actorId;
    updateFields.$set.cancelReason = reason || null;
    updateFields.$set.cancelReasonCode = cancelReasonCode || null;
  }

  // 4. Atomic findOneAndUpdate with expected current status in filter
  const updatedSubOrder = await SubOrder.findOneAndUpdate(
    { _id: subOrderId, status: fromStatus },
    updateFields,
    { new: true }
  );

  if (!updatedSubOrder) {
    // Concurrent modification happened
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  // 5. Side effects
  if (toStatus === "completed") {
    // Accrue commission and update debt / payable balance
    await accrueCommission(updatedSubOrder._id);
  }

  if (toStatus === "cancelled") {
    // Atomic restock of every variant in this sub-order
    for (const item of updatedSubOrder.items) {
      await Product.updateOne(
        { _id: item.product, "variants._id": item.variantId },
        { $inc: { "variants.$.stock": item.qty } }
      ).catch((err) => console.error("Atomic restock error:", err));
    }

    // Release coupon if one was used
    try {
      const redemptions = await CouponRedemption.find({
        subOrder: updatedSubOrder._id,
      });
      for (const r of redemptions) {
        await Coupon.updateOne(
          { _id: r.coupon },
          { $inc: { usedCount: -1 } }
        ).catch((err) => console.error("Release coupon error:", err));
        await CouponRedemption.deleteOne({ _id: r._id }).catch((err) =>
          console.error("Coupon redemption delete error:", err)
        );
      }
    } catch (couponErr) {
      console.error("Coupon release error:", couponErr);
    }

    // Violation creation for merchant out-of-stock or preparation timeout
    const isTimeout = cancelReasonCode === "SHOP_TIMEOUT";
    const isOutOfStock =
      cancelReasonCode === "OUT_OF_STOCK" || reason === "OUT_OF_STOCK";

    if (isTimeout || isOutOfStock) {
      await addViolation(updatedSubOrder.shop, {
        type: isTimeout ? "SHOP_TIMEOUT" : "SHOP_CANCELLED_ORDER",
        points: 1,
        subOrder: updatedSubOrder._id,
        note: reason || cancelReasonCode,
        createdBy: actorId,
      }).catch((err) => console.error("Violation creation error:", err));
    }

    // Online payment refund for customer cancel/return
    try {
      const parentOrder = await Order.findById(updatedSubOrder.order);
      if (parentOrder && parentOrder.paymentMethod === "online" && parentOrder.paymentStatus === "paid") {
        const provider = getProvider("online");
        await provider.refund(parentOrder, updatedSubOrder.total, {
          subOrderId: updatedSubOrder._id,
          reason: cancelReasonCode || reason || "SUB_ORDER_CANCELLED",
        });

        // Check if all subOrders of the order are now cancelled
        const nonCancelledCount = await SubOrder.countDocuments({
          order: parentOrder._id,
          status: { $ne: "cancelled" },
        });
        if (nonCancelledCount === 0) {
          parentOrder.paymentStatus = "refunded";
          await parentOrder.save();
        }
      }
    } catch (refundErr) {
      console.error("Online suborder refund error:", refundErr);
    }
  }

  // 6. In-app notifications
  // Customer notification for any status change
  await notify(
    updatedSubOrder.customer,
    `SUB_ORDER_${toStatus.toUpperCase()}`,
    {
      subOrderId: updatedSubOrder._id,
      orderId: updatedSubOrder.order,
      status: toStatus,
      fulfillment: updatedSubOrder.fulfillment,
      reason: reason || null,
    }
  ).catch((err) => console.error("Customer notification error:", err));

  // Merchant notification when customer cancels
  if (
    toStatus === "cancelled" &&
    (actor?.role === "customer" || cancelReasonCode === "CUSTOMER_CANCELLED")
  ) {
    const shop = await Shop.findById(updatedSubOrder.shop);
    if (shop?.owner) {
      await notify(
        shop.owner,
        "SUB_ORDER_CANCELLED",
        {
          subOrderId: updatedSubOrder._id,
          orderId: updatedSubOrder.order,
          reason: reason || "Cancelled by customer",
        }
      ).catch((err) => console.error("Merchant notification error:", err));
    }
  }

  return updatedSubOrder;
}

module.exports = {
  transitionSubOrder,
};
