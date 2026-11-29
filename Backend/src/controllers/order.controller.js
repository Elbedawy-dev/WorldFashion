const { z } = require("zod");
const Order = require("../models/Order");
const SubOrder = require("../models/SubOrder");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { PAYMENT_METHODS } = require("../config/platform");
const { assertObjectId } = require("../utils/objectId");
const { toCustomerOrder, toCustomerSubOrder } = require("../utils/serializers");
const { processCheckout } = require("../services/checkout.service");
const { transitionSubOrder } = require("../services/orderFlow.service");

const EGYPTIAN_MOBILE = /^01\d{9}$/;

const checkoutSchema = z
  .object({
    paymentMethod: z.enum(PAYMENT_METHODS),
    contact: z
      .object({
        name: z.string().trim().min(1),
        phone: z.string().trim().regex(EGYPTIAN_MOBILE),
      })
      .strict(),
    deliveryAddress: z
      .object({
        city: z.string().trim().min(1),
        area: z.string().trim().min(1).optional(),
        street: z.string().trim().min(1),
        notes: z.string().trim().optional(),
      })
      .strict()
      .optional(),
    shops: z
      .array(
        z
          .object({
            shopId: z.string().trim().min(1),
            fulfillment: z.enum(["pickup", "delivery"]),
          })
          .strict()
      )
      .min(1),
    coupons: z
      .array(
        z
          .object({
            shopId: z.string().trim().min(1),
            code: z.string().trim().min(1),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

const checkout = asyncHandler(async (req, res) => {
  const headerKey =
    req.headers["idempotency-key"] || req.headers["idempotencykey"];
  if (!headerKey || typeof headerKey !== "string" || !headerKey.trim()) {
    throw new AppError(400, CODES.IDEMPOTENCY_KEY_REQUIRED);
  }

  const { paymentMethod, contact, deliveryAddress, shops, coupons } = req.body;

  const shopIds = shops.map((s) => s.shopId);
  if (new Set(shopIds).size !== shopIds.length) {
    throw new AppError(400, CODES.VALIDATION_ERROR);
  }
  for (const id of shopIds) {
    assertObjectId(id);
  }

  if (coupons && coupons.length > 0) {
    const couponShopIds = coupons.map((c) => c.shopId);
    if (new Set(couponShopIds).size !== couponShopIds.length) {
      throw new AppError(400, CODES.VALIDATION_ERROR);
    }
    for (const c of coupons) {
      assertObjectId(c.shopId);
    }
  }

  const { isExisting, order, payment } = await processCheckout({
    userId: req.user.id,
    idempotencyKey: headerKey,
    paymentMethod,
    contact,
    deliveryAddress,
    shops,
    coupons,
  });

  const statusCode = isExisting ? 200 : 201;
  res.status(statusCode).json({
    success: true,
    data: {
      order: toCustomerOrder(order),
      payment: payment || undefined,
    },
  });
});

const ACTIVE_ORDER_STATUSES = [
  "awaiting_payment",
  "placed",
  "ready",
  "out_for_delivery",
];

const listOrdersQuerySchema = z
  .object({
    group: z.enum(["active", "completed", "cancelled"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  })
  .strict();

const listMyOrders = asyncHandler(async (req, res) => {
  const { group, page, limit } = req.query;
  const skip = (page - 1) * limit;

  const filter = { customer: req.user.id };

  if (group) {
    let groupMatch;
    if (group === "active") {
      groupMatch = { statuses: { $in: ACTIVE_ORDER_STATUSES } };
    } else if (group === "completed") {
      groupMatch = {
        $and: [
          { statuses: { $nin: ACTIVE_ORDER_STATUSES } },
          { statuses: { $in: ["completed"] } },
        ],
      };
    } else {
      groupMatch = {
        $and: [
          { statuses: { $nin: [...ACTIVE_ORDER_STATUSES, "completed"] } },
          { statuses: { $in: ["cancelled"] } },
        ],
      };
    }

    const grouped = await SubOrder.aggregate([
      { $match: { customer: req.user._id } },
      { $group: { _id: "$order", statuses: { $addToSet: "$status" } } },
      { $match: groupMatch },
    ]);

    const matchingOrderIds = grouped.map((entry) => entry._id);
    if (matchingOrderIds.length === 0) {
      return res.json({
        success: true,
        data: {
          orders: [],
          page,
          limit,
          total: 0,
        },
      });
    }

    filter._id = { $in: matchingOrderIds };
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "subOrders",
        populate: { path: "shop" },
      }),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      orders: orders.map(toCustomerOrder),
      page,
      limit,
      total,
    },
  });
});

const getMyOrder = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const order = await Order.findOne({
    _id: req.params.id,
    customer: req.user.id,
  }).populate({
    path: "subOrders",
    populate: { path: "shop" },
  });

  if (!order) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      order: toCustomerOrder(order),
    },
  });
});

const cancelMySubOrder = asyncHandler(async (req, res) => {
  assertObjectId(req.params.orderId);
  assertObjectId(req.params.subId);

  const subOrder = await SubOrder.findOne({
    _id: req.params.subId,
    order: req.params.orderId,
    customer: req.user.id,
  });

  if (!subOrder) {
    throw new AppError(404, CODES.ORDER_NOT_FOUND);
  }

  if (subOrder.status !== "placed") {
    throw new AppError(409, CODES.CANCEL_NOT_ALLOWED);
  }

  const updated = await transitionSubOrder(subOrder._id, "cancelled", {
    actor: req.user,
    reason: "Cancelled by customer",
    cancelReasonCode: "CUSTOMER_CANCELLED",
  });

  const populated = await SubOrder.findById(updated._id).populate("shop");

  res.json({
    success: true,
    data: {
      subOrder: toCustomerSubOrder(populated),
    },
  });
});

module.exports = {
  checkoutSchema,
  listOrdersQuerySchema,
  checkout,
  listMyOrders,
  getMyOrder,
  cancelMySubOrder,
};
