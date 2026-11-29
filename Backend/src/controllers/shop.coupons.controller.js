const { z } = require("zod");
const Coupon = require("../models/Coupon");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { logAudit } = require("../utils/audit");
const { assertObjectId } = require("../utils/objectId");

const createCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1)
      .transform((s) => s.toUpperCase()),
    type: z.enum(["percent", "fixed"]),
    value: z.number().positive(),
    minOrder: z.number().min(0).optional().default(0),
    usageLimit: z.number().int().positive().nullable().optional().default(null),
    perUserLimit: z.number().int().positive().optional().default(1),
    startsAt: z.coerce.date(),
    expiresAt: z.coerce.date(),
    isActive: z.boolean().optional().default(true),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.expiresAt <= val.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "expiresAt must be after startsAt",
        path: ["expiresAt"],
      });
    }
    if (val.type === "percent" && (val.value < 1 || val.value > 90)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "percent value must be between 1 and 90",
        path: ["value"],
      });
    }
  });

const updateCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1)
      .transform((s) => s.toUpperCase())
      .optional(),
    type: z.enum(["percent", "fixed"]).optional(),
    value: z.number().positive().optional(),
    minOrder: z.number().min(0).optional(),
    usageLimit: z.number().int().positive().nullable().optional(),
    perUserLimit: z.number().int().positive().optional(),
    startsAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

const listCouponsQuerySchema = z
  .object({
    isActive: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

function assertApprovedShop(shop) {
  if (shop.status !== "approved") {
    throw new AppError(409, CODES.SHOP_NOT_APPROVED);
  }
}

const createCoupon = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const existing = await Coupon.findOne({
    shop: req.shop._id,
    code: req.body.code,
  });

  if (existing) {
    throw new AppError(409, CODES.COUPON_CODE_TAKEN);
  }

  const coupon = await Coupon.create({
    shop: req.shop._id,
    code: req.body.code,
    type: req.body.type,
    value: req.body.value,
    minOrder: req.body.minOrder !== undefined ? req.body.minOrder : 0,
    usageLimit: req.body.usageLimit !== undefined ? req.body.usageLimit : null,
    perUserLimit: req.body.perUserLimit !== undefined ? req.body.perUserLimit : 1,
    startsAt: req.body.startsAt,
    expiresAt: req.body.expiresAt,
    isActive: req.body.isActive !== undefined ? req.body.isActive : true,
  });

  await logAudit({
    actor: req.user.id,
    action: "COUPON_CREATE",
    targetType: "Coupon",
    targetId: coupon._id,
    meta: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
    },
  });

  res.status(201).json({
    success: true,
    data: { coupon },
  });
});

const listMyCoupons = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const { isActive, page, limit } = req.query;
  const filter = { shop: req.shop._id };
  if (isActive !== undefined) {
    filter.isActive = isActive === "true";
  }

  const skip = (page - 1) * limit;
  const [coupons, total] = await Promise.all([
    Coupon.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Coupon.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      coupons,
      page,
      limit,
      total,
    },
  });
});

const getMyCoupon = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const coupon = await Coupon.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!coupon) {
    throw new AppError(404, CODES.COUPON_NOT_FOUND);
  }

  res.json({
    success: true,
    data: { coupon },
  });
});

const updateCoupon = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const coupon = await Coupon.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!coupon) {
    throw new AppError(404, CODES.COUPON_NOT_FOUND);
  }

  if (req.body.code && req.body.code !== coupon.code) {
    const existing = await Coupon.findOne({
      shop: req.shop._id,
      code: req.body.code,
      _id: { $ne: coupon._id },
    });
    if (existing) {
      throw new AppError(409, CODES.COUPON_CODE_TAKEN);
    }
    coupon.code = req.body.code;
  }

  const nextType = req.body.type || coupon.type;
  const nextValue = req.body.value !== undefined ? req.body.value : coupon.value;
  const nextStartsAt = req.body.startsAt || coupon.startsAt;
  const nextExpiresAt = req.body.expiresAt || coupon.expiresAt;

  if (new Date(nextExpiresAt) <= new Date(nextStartsAt)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "expiresAt", code: CODES.INVALID_FORMAT },
    ]);
  }

  if (nextType === "percent" && (nextValue < 1 || nextValue > 90)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "value", code: CODES.INVALID_FORMAT },
    ]);
  }

  const wasActive = coupon.isActive;

  coupon.type = nextType;
  coupon.value = nextValue;
  coupon.startsAt = nextStartsAt;
  coupon.expiresAt = nextExpiresAt;

  if (req.body.minOrder !== undefined) coupon.minOrder = req.body.minOrder;
  if (req.body.usageLimit !== undefined) coupon.usageLimit = req.body.usageLimit;
  if (req.body.perUserLimit !== undefined) coupon.perUserLimit = req.body.perUserLimit;
  if (req.body.isActive !== undefined) coupon.isActive = req.body.isActive;

  await coupon.save();

  if (wasActive && coupon.isActive === false) {
    await logAudit({
      actor: req.user.id,
      action: "COUPON_DEACTIVATE",
      targetType: "Coupon",
      targetId: coupon._id,
    });
  }

  res.json({
    success: true,
    data: { coupon },
  });
});

const deactivateCoupon = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const coupon = await Coupon.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!coupon) {
    throw new AppError(404, CODES.COUPON_NOT_FOUND);
  }

  if (coupon.isActive) {
    coupon.isActive = false;
    await coupon.save();

    await logAudit({
      actor: req.user.id,
      action: "COUPON_DEACTIVATE",
      targetType: "Coupon",
      targetId: coupon._id,
    });
  }

  res.json({
    success: true,
    data: { coupon },
  });
});

module.exports = {
  createCouponSchema,
  updateCouponSchema,
  listCouponsQuerySchema,
  createCoupon,
  listMyCoupons,
  getMyCoupon,
  updateCoupon,
  deactivateCoupon,
};
