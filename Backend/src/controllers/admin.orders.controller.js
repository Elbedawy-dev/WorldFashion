const { z } = require("zod");
const SubOrder = require("../models/SubOrder");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { fromPiasters } = require("../utils/money");
const { logAudit } = require("../utils/audit");
const { transitionSubOrder } = require("../services/orderFlow.service");

const updateAdminSubOrderStatusSchema = z
  .object({
    status: z.enum(["ready", "out_for_delivery", "completed", "cancelled"]),
    reason: z.string().trim().min(1),
  })
  .strict();

function serializeAdminSubOrder(subOrder, role = "admin") {
  const isSupport = role === "support";

  let serializedShop = subOrder.shop;
  if (serializedShop && typeof serializedShop === "object") {
    if (isSupport) {
      serializedShop = {
        id: serializedShop._id || serializedShop.id,
        name: serializedShop.name,
        address: serializedShop.address,
      };
    } else {
      serializedShop = {
        id: serializedShop._id || serializedShop.id,
        name: serializedShop.name,
        phone: serializedShop.phone,
        address: serializedShop.address,
      };
    }
  }

  const items = (subOrder.items || []).map((it) => {
    const item = {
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
      couponShare: fromPiasters(it.couponShare || 0),
      qty: it.qty,
      lineTotal: fromPiasters(it.lineTotal),
      returnable: it.returnable,
    };
    if (!isSupport) {
      item.costPrice = fromPiasters(it.costPrice);
    }
    return item;
  });

  const resObj = {
    id: subOrder._id,
    order: subOrder.order,
    customer: subOrder.customer,
    shop: serializedShop,
    fulfillment: subOrder.fulfillment,
    status: subOrder.status,
    items,
    couponCode: subOrder.couponCode || null,
    discountTotal: fromPiasters(subOrder.discountTotal || 0),
    deliveryFee: fromPiasters(subOrder.deliveryFee || 0),
    itemsTotal: fromPiasters(subOrder.itemsTotal || 0),
    total: fromPiasters(subOrder.total || 0),
    returnPolicySnapshot: subOrder.returnPolicySnapshot,
    shopAddressSnapshot: subOrder.shopAddressSnapshot,
    prepareBy: subOrder.prepareBy,
    pickupBy: subOrder.pickupBy,
    cancelledBy: subOrder.cancelledBy,
    cancelReason: subOrder.cancelReason,
    cancelReasonCode: subOrder.cancelReasonCode,
    statusHistory: subOrder.statusHistory,
    createdAt: subOrder.createdAt,
    updatedAt: subOrder.updatedAt,
  };

  if (!isSupport) {
    resObj.commissionAmount = fromPiasters(subOrder.commissionAmount || 0);
    resObj.commissionSnapshot = subOrder.commissionSnapshot;
  }

  return resObj;
}

const listAdminOrders = asyncHandler(async (req, res) => {
  const { status, shop, page = 1, limit = 20 } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status) {
    filter.status = status;
  }
  if (shop) {
    assertObjectId(shop);
    filter.shop = shop;
  }

  const [subOrders, total] = await Promise.all([
    SubOrder.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
      .populate({ path: "customer", select: "name email phone" })
      .populate({ path: "shop", select: "name phone address" }),
    SubOrder.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: subOrders.map((so) => serializeAdminSubOrder(so, req.user?.role)),
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const getAdminSubOrder = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const subOrder = await SubOrder.findById(req.params.id)
    .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
    .populate({ path: "customer", select: "name email phone" })
    .populate({ path: "shop", select: "name phone address" });

  if (!subOrder) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      subOrder: serializeAdminSubOrder(subOrder, req.user?.role),
    },
  });
});

const updateAdminSubOrderStatus = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const { status, reason } = req.body;

  const subOrder = await SubOrder.findById(req.params.id);
  if (!subOrder) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  const from = subOrder.status;

  const updated = await transitionSubOrder(subOrder._id, status, {
    actor: req.user,
    reason,
    cancelReasonCode: status === "cancelled" ? "ADMIN_CANCELLED" : null,
  });

  await logAudit({
    actor: req.user.id,
    action: "SUB_ORDER_STATUS_CHANGED",
    targetType: "SubOrder",
    targetId: subOrder._id,
    reason,
    meta: {
      from,
      to: status,
      reason,
    },
  });

  const populated = await SubOrder.findById(updated._id)
    .populate({ path: "order", select: "orderNumber contact deliveryAddress" })
    .populate({ path: "customer", select: "name email phone" })
    .populate({ path: "shop", select: "name phone address" });

  res.json({
    success: true,
    data: {
      subOrder: serializeAdminSubOrder(populated, req.user?.role),
    },
  });
});

module.exports = {
  updateAdminSubOrderStatusSchema,
  listAdminOrders,
  getAdminSubOrder,
  updateAdminSubOrderStatus,
};
