const ReturnRequest = require("../models/ReturnRequest");
const SubOrder = require("../models/SubOrder");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const { notify } = require("./notify.service");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const { DEFAULT_RETURN_WINDOW_DAYS } = require("../config/platform");
const { calcProfit, reverseCommission } = require("./commission.service");
const { getProvider } = require("./payment");

/**
 * createReturnRequest
 * Validates eligibility:
 * - SubOrder exists and belongs to customer
 * - SubOrder status is "completed"
 * - now <= completedAt + returnPolicySnapshot.windowDays
 * - Each item has returnable === true
 * - Requested qty <= purchased qty minus already requested
 * - No duplicate open request for the same items
 */
async function createReturnRequest(customerId, { subOrderId, items, reasonCode, details }) {
  const subOrder = await SubOrder.findById(subOrderId);
  if (!subOrder) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  if (subOrder.customer.toString() !== customerId.toString()) {
    throw new AppError(403, CODES.FORBIDDEN);
  }

  // 1. Status must be "completed"
  if (subOrder.status !== "completed") {
    throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
      { field: "status", message: "Sub-order is not completed" },
    ]);
  }

  // 2. Return window check
  let completedAt = null;
  if (Array.isArray(subOrder.statusHistory)) {
    const completedHistory = subOrder.statusHistory.find(
      (h) => h.status === "completed"
    );
    if (completedHistory?.at) {
      completedAt = new Date(completedHistory.at);
    }
  }
  if (!completedAt) {
    completedAt = subOrder.updatedAt ? new Date(subOrder.updatedAt) : new Date();
  }

  const windowDays =
    typeof subOrder.returnPolicySnapshot?.windowDays === "number"
      ? subOrder.returnPolicySnapshot.windowDays
      : DEFAULT_RETURN_WINDOW_DAYS;

  const windowMs = windowDays * 24 * 60 * 60 * 1000;
  if (Date.now() > completedAt.getTime() + windowMs) {
    throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
      { field: "window", message: "Return window has expired" },
    ]);
  }

  // 3. Find existing return requests for this subOrder
  const existingReturns = await ReturnRequest.find({
    subOrder: subOrder._id,
    status: { $ne: "rejected" },
  });

  const returnItems = [];
  let totalRefundAmount = 0;

  for (const reqItem of items) {
    // Find matching subOrder item by itemIndex or variantId
    let subItem = null;
    let itemIndex = undefined;

    if (reqItem.itemIndex !== undefined && subOrder.items[reqItem.itemIndex]) {
      subItem = subOrder.items[reqItem.itemIndex];
      itemIndex = reqItem.itemIndex;
    } else if (reqItem.variantId) {
      itemIndex = subOrder.items.findIndex(
        (i) => i.variantId.toString() === reqItem.variantId.toString()
      );
      if (itemIndex !== -1) {
        subItem = subOrder.items[itemIndex];
      }
    }

    if (!subItem) {
      throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
        { field: "items", message: "Item not found in sub-order", item: reqItem },
      ]);
    }

    // Check returnable flag
    if (subItem.returnable === false) {
      throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
        {
          field: "returnable",
          variantId: subItem.variantId,
          message: "Item is marked non-returnable",
        },
      ]);
    }

    // Check no duplicate open request for the same item
    const hasOpenRequest = existingReturns.some(
      (r) =>
        ["requested", "approved"].includes(r.status) &&
        r.items.some(
          (ri) => ri.variantId.toString() === subItem.variantId.toString()
        )
    );
    if (hasOpenRequest) {
      throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
        {
          field: "duplicate",
          variantId: subItem.variantId,
          message: "An open return request already exists for this item",
        },
      ]);
    }

    // Quantity check: qty <= purchased qty minus already requested
    let alreadyRequestedQty = 0;
    for (const r of existingReturns) {
      for (const ri of r.items) {
        if (ri.variantId.toString() === subItem.variantId.toString()) {
          alreadyRequestedQty += ri.qty;
        }
      }
    }

    const availableQty = subItem.qty - alreadyRequestedQty;
    if (reqItem.qty > availableQty) {
      throw new AppError(400, CODES.RETURN_NOT_ELIGIBLE, [
        {
          field: "qty",
          variantId: subItem.variantId,
          availableQty,
          requestedQty: reqItem.qty,
          message: "Requested quantity exceeds available returnable quantity",
        },
      ]);
    }

    const unitRefund = Math.round(subItem.lineTotal / subItem.qty);
    const lineRefund = unitRefund * reqItem.qty;
    totalRefundAmount += lineRefund;

    returnItems.push({
      itemIndex,
      variantId: subItem.variantId,
      product: subItem.product,
      qty: reqItem.qty,
      reasonCode: reqItem.reasonCode || reasonCode,
    });
  }

  const returnRequest = await ReturnRequest.create({
    subOrder: subOrder._id,
    order: subOrder.order,
    customer: customerId,
    shop: subOrder.shop,
    items: returnItems,
    reasonCode,
    details: details || "",
    status: "requested",
    refundAmount: totalRefundAmount,
    statusHistory: [
      {
        status: "requested",
        at: new Date(),
        by: customerId,
      },
    ],
  });

  // Notify merchant
  const shop = await Shop.findById(subOrder.shop);
  if (shop?.owner) {
    await notify(
      shop.owner,
      "RETURN_REQUESTED",
      {
        returnRequestId: returnRequest._id,
        subOrderId: subOrder._id,
        refundAmount: totalRefundAmount,
      }
    ).catch(console.error);
  }

  return returnRequest;
}

/**
 * decideReturnRequest
 * Merchant decides to approve or reject
 */
async function decideReturnRequest(merchantShopId, returnRequestId, { decision, rejectionReason, actorId }) {
  const returnRequest = await ReturnRequest.findOne({
    _id: returnRequestId,
    shop: merchantShopId,
  });

  if (!returnRequest) {
    throw new AppError(404, CODES.RETURN_NOT_FOUND);
  }

  if (returnRequest.status !== "requested") {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  if (decision === "reject") {
    if (!rejectionReason || !rejectionReason.trim()) {
      throw new AppError(400, CODES.REQUIRED, [
        { field: "rejectionReason", message: "rejectionReason is required when rejecting a return" },
      ]);
    }

    returnRequest.status = "rejected";
    returnRequest.rejectionReason = rejectionReason.trim();
    returnRequest.statusHistory.push({
      status: "rejected",
      at: new Date(),
      by: actorId,
      reason: rejectionReason.trim(),
    });
    await returnRequest.save();

    await notify(
      returnRequest.customer,
      "RETURN_REJECTED",
      {
        returnRequestId: returnRequest._id,
        rejectionReason: rejectionReason.trim(),
      }
    ).catch(console.error);

    return returnRequest;
  }

  if (decision === "approve") {
    returnRequest.status = "approved";
    returnRequest.statusHistory.push({
      status: "approved",
      at: new Date(),
      by: actorId,
    });
    await returnRequest.save();

    await notify(
      returnRequest.customer,
      "RETURN_APPROVED",
      {
        returnRequestId: returnRequest._id,
      }
    ).catch(console.error);

    return returnRequest;
  }

  throw new AppError(400, CODES.VALIDATION_ERROR);
}

/**
 * processReturnRefund
 * Handles refund calculations, commission reversal, payment provider refund, and notifications
 */
async function processReturnRefund(returnRequest, { actorId } = {}) {
  const subOrder = await SubOrder.findById(returnRequest.subOrder);
  const order = await Order.findById(returnRequest.order);

  if (!subOrder || !order) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  // 1. Calculate refund amount and returned profit
  let refundAmount = 0;
  let returnedProfit = 0;

  for (const retItem of returnRequest.items) {
    const subItem = subOrder.items.find(
      (si) => si.variantId.toString() === retItem.variantId.toString()
    );
    if (subItem) {
      const lineRefund = Math.round((subItem.lineTotal / subItem.qty) * retItem.qty);
      const lineCost = Math.round(subItem.costPrice * retItem.qty);
      refundAmount += lineRefund;
      returnedProfit += (lineRefund - lineCost);
    }
  }

  returnRequest.refundAmount = refundAmount;

  // 2. Reverse commission: ratio = returned profit / total profit
  const totalProfit = calcProfit(subOrder);
  let ratio = 0;
  if (totalProfit > 0) {
    ratio = Math.min(Math.max(returnedProfit / totalProfit, 0), 1);
  }

  await reverseCommission(subOrder._id, {
    ratio,
    reason: `Return #${returnRequest._id}: ${returnRequest.reasonCode}`,
    returnRequestId: returnRequest._id,
    idempotencyKey: `return-${returnRequest._id}`,
  });

  // 3. For online orders call provider.refund; for cod just mark refunded
  if (order.paymentMethod === "online") {
    const provider = getProvider("online");
    await provider.refund(order, refundAmount, {
      reason: returnRequest.reasonCode,
    });
  }

  // 4. Mark refunded
  returnRequest.status = "refunded";
  returnRequest.statusHistory.push({
    status: "refunded",
    at: new Date(),
    by: actorId || null,
  });
  await returnRequest.save();

  // 5. Notifications to both sides
  await notify(
    returnRequest.customer,
    "RETURN_REFUNDED",
    {
      returnRequestId: returnRequest._id,
      subOrderId: subOrder._id,
      refundAmount,
    }
  ).catch(console.error);

  const shop = await Shop.findById(returnRequest.shop);
  if (shop?.owner) {
    await notify(
      shop.owner,
      "RETURN_REFUNDED",
      {
        returnRequestId: returnRequest._id,
        subOrderId: subOrder._id,
        refundAmount,
      }
    ).catch(console.error);
  }

  return returnRequest;
}

/**
 * receiveAndRefundReturn
 * Merchant marks return received, restocks if requested, then triggers refund step
 */
async function receiveAndRefundReturn(merchantShopId, returnRequestId, { restock, actorId }) {
  const returnRequest = await ReturnRequest.findOne({
    _id: returnRequestId,
    shop: merchantShopId,
  });

  if (!returnRequest) {
    throw new AppError(404, CODES.RETURN_NOT_FOUND);
  }

  if (returnRequest.status !== "approved") {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  returnRequest.status = "received";
  returnRequest.restock = Boolean(restock);
  returnRequest.statusHistory.push({
    status: "received",
    at: new Date(),
    by: actorId,
  });

  // Restock if restock === true (atomic $inc)
  if (restock) {
    for (const item of returnRequest.items) {
      await Product.updateOne(
        { _id: item.product, "variants._id": item.variantId },
        { $inc: { "variants.$.stock": item.qty } }
      ).catch((err) => console.error("Atomic restock error on return:", err));
    }
  }

  await returnRequest.save();

  // Call refund step
  await processReturnRefund(returnRequest, { actorId });

  return returnRequest;
}

module.exports = {
  createReturnRequest,
  decideReturnRequest,
  processReturnRefund,
  receiveAndRefundReturn,
};
