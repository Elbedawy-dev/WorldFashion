const { z } = require("zod");
const SubOrder = require("../models/SubOrder");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { fromPiasters } = require("../utils/money");
const { transitionSubOrder } = require("../services/orderFlow.service");

const CANCELLATION_REASONS = ["OUT_OF_STOCK", "CUSTOMER_REQUEST", "OTHER"];

const updateStatusSchema = z
  .object({
    status: z.enum(["ready", "out_for_delivery", "completed", "cancelled"]),
    reasonCode: z.enum(CANCELLATION_REASONS).optional(),
  })
  .strict();

function serializeMerchantSubOrder(subOrder) {
  const isDelivery = subOrder.fulfillment === "delivery";

  const customer = {
    id: subOrder.customer?._id || subOrder.customer,
    name: subOrder.order?.contact?.name || subOrder.customer?.name || null,
    phone: isDelivery
      ? subOrder.order?.contact?.phone || subOrder.customer?.phone || null
      : undefined,
  };

  const deliveryAddress = isDelivery
    ? subOrder.order?.deliveryAddress || null
    : undefined;

  return {
    id: subOrder._id,
    orderId: subOrder.order?._id || subOrder.order,
    orderNumber: subOrder.order?.orderNumber || null,
    customer,
    deliveryAddress,
    fulfillment: subOrder.fulfillment,
    status: subOrder.status,
    items: (subOrder.items || []).map((it) => ({
      product: it.product,
      variantId: it.variantId,
      name: it.name,
      image: it.image,
      color: it.color,
      size: it.size,
      originalUnitPrice:
        it.originalUnitPrice !== undefined
          ? fromPiasters(it.originalUnitPrice)
          : fromPiasters(it.unitPrice),
      unitPrice: fromPiasters(it.unitPrice),
      costPrice: fromPiasters(it.costPrice),
      couponShare: fromPiasters(it.couponShare || 0),
      qty: it.qty,
      lineTotal: fromPiasters(it.lineTotal),
      returnable: it.returnable,
    })),
    couponCode: subOrder.couponCode || null,
    discountTotal: fromPiasters(subOrder.discountTotal || 0),
    deliveryFee: fromPiasters(subOrder.deliveryFee || 0),
    itemsTotal: fromPiasters(subOrder.itemsTotal || 0),
    total: fromPiasters(subOrder.total || 0),
    prepareBy: subOrder.prepareBy,
    pickupBy: subOrder.pickupBy,
    cancelledBy: subOrder.cancelledBy,
    cancelReason: subOrder.cancelReason,
    cancelReasonCode: subOrder.cancelReasonCode,
    statusHistory: subOrder.statusHistory,
    createdAt: subOrder.createdAt,
    updatedAt: subOrder.updatedAt,
  };
}

const listShopOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { shop: req.shop._id };
  if (status) {
    filter.status = status;
  }

  const [subOrders, total] = await Promise.all([
    SubOrder.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
      .populate({ path: "customer", select: "name phone" }),
    SubOrder.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: subOrders.map(serializeMerchantSubOrder),
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const getShopOrder = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const subOrder = await SubOrder.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  })
    .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
    .populate({ path: "customer", select: "name phone" });

  if (!subOrder) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      subOrder: serializeMerchantSubOrder(subOrder),
    },
  });
});

const updateShopOrderStatus = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const { status, reasonCode } = req.body;

  if (status === "cancelled") {
    if (!reasonCode || !CANCELLATION_REASONS.includes(reasonCode)) {
      throw new AppError(400, CODES.VALIDATION_ERROR, [
        { field: "reasonCode", code: CODES.REQUIRED },
      ]);
    }
  }

  const subOrder = await SubOrder.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!subOrder) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  const updated = await transitionSubOrder(subOrder._id, status, {
    actor: req.user,
    reason: reasonCode || null,
    cancelReasonCode: reasonCode || null,
  });

  const populated = await SubOrder.findById(updated._id)
    .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
    .populate({ path: "customer", select: "name phone" });

  res.json({
    success: true,
    data: {
      subOrder: serializeMerchantSubOrder(populated),
    },
  });
});

module.exports = {
  updateStatusSchema,
  listShopOrders,
  getShopOrder,
  updateShopOrderStatus,
  serializeMerchantSubOrder,
};
