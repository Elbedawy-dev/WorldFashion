const { z } = require("zod");
const Offer = require("../models/Offer");
const Product = require("../models/Product");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { logAudit } = require("../utils/audit");
const { assertObjectId } = require("../utils/objectId");

const createOfferSchema = z
  .object({
    name: z.string().trim().min(1),
    type: z.enum(["percent", "fixed"]),
    value: z.number().positive(),
    scope: z.enum(["all", "products"]),
    products: z.array(z.string().trim().min(1)).optional().default([]),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    isActive: z.boolean().optional().default(true),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.endsAt <= val.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "endsAt must be after startsAt",
        path: ["endsAt"],
      });
    }
    if (val.type === "percent" && (val.value < 1 || val.value > 90)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "percent value must be between 1 and 90",
        path: ["value"],
      });
    }
    if (val.scope === "products" && (!val.products || val.products.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "products list required when scope is products",
        path: ["products"],
      });
    }
  });

const updateOfferSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    type: z.enum(["percent", "fixed"]).optional(),
    value: z.number().positive().optional(),
    scope: z.enum(["all", "products"]).optional(),
    products: z.array(z.string().trim().min(1)).optional(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

const listOffersQuerySchema = z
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

async function validateOfferPriceImpact(shopId, { type, value, scope, products }) {
  let query = { shop: shopId };
  if (scope === "products") {
    for (const pid of products) {
      assertObjectId(pid);
    }
    query._id = { $in: products };
  }
  const targetProducts = await Product.find(query);
  if (scope === "products" && targetProducts.length !== products.length) {
    throw new AppError(400, CODES.OFFER_INVALID);
  }
  for (const prod of targetProducts) {
    for (const variant of prod.variants || []) {
      let discount = 0;
      if (type === "percent") {
        discount = Math.round(variant.price * (value / 100) * 100) / 100;
      } else if (type === "fixed") {
        discount = value;
      }
      const discountedPrice = variant.price - discount;
      if (discountedPrice <= 0) {
        throw new AppError(400, CODES.OFFER_INVALID);
      }
    }
  }
}

const createOffer = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  await validateOfferPriceImpact(req.shop._id, req.body);

  const offer = await Offer.create({
    shop: req.shop._id,
    name: req.body.name,
    type: req.body.type,
    value: req.body.value,
    scope: req.body.scope,
    products: req.body.scope === "products" ? req.body.products : [],
    startsAt: req.body.startsAt,
    endsAt: req.body.endsAt,
    isActive: req.body.isActive !== undefined ? req.body.isActive : true,
  });

  await logAudit({
    actor: req.user.id,
    action: "OFFER_CREATE",
    targetType: "Offer",
    targetId: offer._id,
    meta: {
      name: offer.name,
      type: offer.type,
      value: offer.value,
      scope: offer.scope,
    },
  });

  res.status(201).json({
    success: true,
    data: { offer },
  });
});

const listMyOffers = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const { isActive, page, limit } = req.query;
  const filter = { shop: req.shop._id };
  if (isActive !== undefined) {
    filter.isActive = isActive === "true";
  }

  const skip = (page - 1) * limit;
  const [offers, total] = await Promise.all([
    Offer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Offer.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      offers,
      page,
      limit,
      total,
    },
  });
});

const getMyOffer = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const offer = await Offer.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!offer) {
    throw new AppError(404, CODES.OFFER_NOT_FOUND);
  }

  res.json({
    success: true,
    data: { offer },
  });
});

const updateOffer = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const offer = await Offer.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!offer) {
    throw new AppError(404, CODES.OFFER_NOT_FOUND);
  }

  const nextType = req.body.type || offer.type;
  const nextValue = req.body.value !== undefined ? req.body.value : offer.value;
  const nextScope = req.body.scope || offer.scope;
  const nextProducts =
    req.body.products !== undefined
      ? req.body.products
      : (offer.products || []).map((p) => p.toString());
  const nextStartsAt = req.body.startsAt || offer.startsAt;
  const nextEndsAt = req.body.endsAt || offer.endsAt;

  if (new Date(nextEndsAt) <= new Date(nextStartsAt)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "endsAt", code: CODES.INVALID_FORMAT },
    ]);
  }

  if (nextType === "percent" && (nextValue < 1 || nextValue > 90)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "value", code: CODES.INVALID_FORMAT },
    ]);
  }

  if (nextScope === "products" && (!nextProducts || nextProducts.length === 0)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "products", code: CODES.REQUIRED },
    ]);
  }

  await validateOfferPriceImpact(req.shop._id, {
    type: nextType,
    value: nextValue,
    scope: nextScope,
    products: nextProducts,
  });

  const wasActive = offer.isActive;

  if (req.body.name !== undefined) offer.name = req.body.name;
  offer.type = nextType;
  offer.value = nextValue;
  offer.scope = nextScope;
  offer.products = nextScope === "products" ? nextProducts : [];
  offer.startsAt = nextStartsAt;
  offer.endsAt = nextEndsAt;
  if (req.body.isActive !== undefined) offer.isActive = req.body.isActive;

  await offer.save();

  if (wasActive && offer.isActive === false) {
    await logAudit({
      actor: req.user.id,
      action: "OFFER_DEACTIVATE",
      targetType: "Offer",
      targetId: offer._id,
    });
  }

  res.json({
    success: true,
    data: { offer },
  });
});

const deactivateOffer = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertObjectId(req.params.id);

  const offer = await Offer.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });

  if (!offer) {
    throw new AppError(404, CODES.OFFER_NOT_FOUND);
  }

  if (offer.isActive) {
    offer.isActive = false;
    await offer.save();

    await logAudit({
      actor: req.user.id,
      action: "OFFER_DEACTIVATE",
      targetType: "Offer",
      targetId: offer._id,
    });
  }

  res.json({
    success: true,
    data: { offer },
  });
});

module.exports = {
  createOfferSchema,
  updateOfferSchema,
  listOffersQuerySchema,
  createOffer,
  listMyOffers,
  getMyOffer,
  updateOffer,
  deactivateOffer,
};
