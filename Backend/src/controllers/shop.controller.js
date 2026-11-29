const { z } = require("zod");
const Shop = require("../models/Shop");
const { SHOP_SLUG_REGEX, TIME_HH_MM_REGEX } = require("../models/Shop");
const ShopFollow = require("../models/ShopFollow");
const Violation = require("../models/Violation");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const {
  MAX_GALLERY_IMAGES,
  MAX_DELIVERY_FEE,
  DEFAULT_CREDIT_LIMIT,
  DEFAULT_RETURN_WINDOW_DAYS,
  MIN_RETURN_WINDOW_DAYS,
  MAX_RETURN_WINDOW_DAYS,
  VIOLATION_WINDOW_DAYS,
  AUTO_SUSPEND_POINTS,
} = require("../config/platform");
const { assertDisplayImageFile } = require("../utils/fileValidation");
const {
  uploadShopImage,
  destroyShopImage,
} = require("../services/shopImages.service");
const { notifyAdmins } = require("../services/notify.service");
const { toPublicShop } = require("../utils/serializers");
const { assertObjectId } = require("../utils/objectId");
const { logAudit } = require("../utils/audit");
const LedgerEntry = require("../models/LedgerEntry");
const { toPiasters, fromPiasters } = require("../utils/money");

const egyptianMobile = /^01\d{9}$/;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const workingHourItemSchema = z
  .object({
    day: z.number().int().min(0).max(6),
    open: z.string().trim().regex(TIME_HH_MM_REGEX).optional(),
    close: z.string().trim().regex(TIME_HH_MM_REGEX).optional(),
    closed: z.boolean(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (!val.closed) {
      if (!val.open) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["open"],
          message: CODES.REQUIRED,
        });
      }
      if (!val.close) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["close"],
          message: CODES.REQUIRED,
        });
      }
    }
  });

const updateProfileSchema = z
  .object({
    name: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().optional(),
      })
      .strict()
      .optional(),
    description: z
      .object({
        ar: z.string().trim().max(1000).optional(),
        en: z.string().trim().max(1000).optional(),
      })
      .strict()
      .optional(),
    slug: z.string().trim().toLowerCase().regex(SHOP_SLUG_REGEX).optional(),
    workingHours: z
      .array(workingHourItemSchema)
      .max(7)
      .refine(
        (items) => new Set(items.map((item) => item.day)).size === items.length,
        { message: CODES.INVALID_FORMAT }
      )
      .optional(),
  })
  .strict();

const listPublicShopsQuerySchema = z
  .object({
    q: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    sort: z.enum(["rating", "newest"]).default("rating"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  })
  .strict();

const applyShopSchema = z
  .object({
    name: z
      .object({
        ar: z.string().trim().min(1),
        en: z.string().trim().min(1).optional(),
      })
      .strict(),
    description: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    phone: z.string().trim().regex(egyptianMobile),
    address: z
      .object({
        city: z.string().trim().min(1),
        area: z.string().trim().min(1).optional(),
        street: z.string().trim().min(1),
      })
      .strict(),
  })
  .strict();

function assertApprovedShop(shop) {
  if (shop.status !== "approved") {
    throw new AppError(409, CODES.SHOP_NOT_APPROVED);
  }
}

const apply = asyncHandler(async (req, res) => {
  const existing = await Shop.findOne({ owner: req.user.id });
  if (existing) {
    throw new AppError(409, CODES.SHOP_ALREADY_EXISTS);
  }

  const { name, description, phone, address } = req.body;
  const shop = await Shop.create({
    owner: req.user.id,
    name,
    description,
    phone,
    address,
  });

  await notifyAdmins("SHOP_SUBMITTED", {
    shopId: shop._id,
    shopName: shop.name,
    ownerId: req.user._id,
  });

  res.status(201).json({
    success: true,
    data: {
      shop: shop.toPublicJSON(),
    },
  });
});

const updateApplicationSchema = z
  .object({
    name: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().optional(),
      })
      .strict()
      .optional(),
    description: z
      .object({
        ar: z.string().trim().max(1000).optional(),
        en: z.string().trim().max(1000).optional(),
      })
      .strict()
      .optional(),
    phone: z.string().trim().regex(egyptianMobile).optional(),
    address: z
      .object({
        city: z.string().trim().min(1).optional(),
        area: z.string().trim().optional(),
        street: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const updateApplication = asyncHandler(async (req, res) => {
  if (req.shop.status !== "pending" && req.shop.status !== "rejected") {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  const { name, description, phone, address } = req.body;

  if (name !== undefined) {
    req.shop.name = {
      ar: name.ar !== undefined ? name.ar : req.shop.name?.ar,
      en: name.en !== undefined ? name.en : req.shop.name?.en,
    };
  }

  if (description !== undefined) {
    req.shop.description = {
      ar:
        description.ar !== undefined
          ? description.ar
          : req.shop.description?.ar,
      en:
        description.en !== undefined
          ? description.en
          : req.shop.description?.en,
    };
  }

  if (phone !== undefined && phone !== req.shop.phone) {
    req.shop.phone = phone;
    req.shop.phoneVerifiedAt = null;
  }

  if (address !== undefined) {
    req.shop.address = {
      city: address.city !== undefined ? address.city : req.shop.address?.city,
      area: address.area !== undefined ? address.area : req.shop.address?.area,
      street:
        address.street !== undefined
          ? address.street
          : req.shop.address?.street,
    };
  }

  await req.shop.save();

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const resubmitApplication = asyncHandler(async (req, res) => {
  if (req.shop.status !== "rejected") {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  const previousRejectionReason = req.shop.rejectionReason || null;
  req.shop.status = "pending";
  req.shop.rejectionReason = null;
  req.shop.statusUpdatedAt = new Date();
  req.shop.statusUpdatedBy = req.user._id;
  await req.shop.save();

  await logAudit({
    actor: req.user.id,
    action: "SHOP_RESUBMITTED",
    targetType: "Shop",
    targetId: req.shop._id,
    meta: {
      from: "rejected",
      to: "pending",
      previousRejectionReason,
    },
  });

  await notifyAdmins("SHOP_RESUBMITTED", {
    shopId: req.shop._id,
    shopName: req.shop.name,
    ownerId: req.user._id,
  });

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const shop = await Shop.findOne({ owner: req.user.id });
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      shop: shop.toPublicJSON(),
    },
  });
});

const updateLogo = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertDisplayImageFile(req.file);

  const { url, publicId } = await uploadShopImage(req.file.buffer);

  const oldPublicId = req.shop.images?.logo?.publicId;
  if (!req.shop.images) req.shop.images = {};
  req.shop.images.logo = { url, publicId };
  await req.shop.save();

  if (oldPublicId) {
    await destroyShopImage(oldPublicId).catch(() => {});
  }

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const updateCover = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);
  assertDisplayImageFile(req.file);

  const { url, publicId } = await uploadShopImage(req.file.buffer);

  const oldPublicId = req.shop.images?.cover?.publicId;
  if (!req.shop.images) req.shop.images = {};
  req.shop.images.cover = { url, publicId };
  await req.shop.save();

  if (oldPublicId) {
    await destroyShopImage(oldPublicId).catch(() => {});
  }

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const addGalleryImage = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const currentGallery = req.shop.images?.gallery || [];
  if (currentGallery.length >= MAX_GALLERY_IMAGES) {
    throw new AppError(409, CODES.GALLERY_LIMIT_REACHED);
  }

  assertDisplayImageFile(req.file);

  const { url, publicId } = await uploadShopImage(req.file.buffer);

  if (!req.shop.images) req.shop.images = {};
  if (!Array.isArray(req.shop.images.gallery)) {
    req.shop.images.gallery = [];
  }
  req.shop.images.gallery.push({ url, publicId });
  await req.shop.save();

  res.status(201).json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const removeGalleryImage = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const { publicId } = req.params;
  const gallery = req.shop.images?.gallery || [];
  const index = gallery.findIndex((img) => img.publicId === publicId);
  if (index === -1) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  req.shop.images.gallery.splice(index, 1);
  await req.shop.save();

  await destroyShopImage(publicId).catch(() => {});

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  if (req.shop.status === "suspended") {
    throw new AppError(403, CODES.SHOP_SUSPENDED);
  }
  if (req.shop.status === "closed") {
    throw new AppError(403, CODES.SHOP_CLOSED);
  }

  const { name, description, slug, workingHours } = req.body;

  if (slug !== undefined && slug !== req.shop.slug) {
    const taken = await Shop.exists({ slug, _id: { $ne: req.shop._id } });
    if (taken) {
      throw new AppError(409, CODES.SLUG_TAKEN);
    }
    req.shop.slug = slug;
  }

  if (name !== undefined) {
    req.shop.name = {
      ar: name.ar !== undefined ? name.ar : req.shop.name?.ar,
      en: name.en !== undefined ? name.en : req.shop.name?.en,
    };
  }

  if (description !== undefined) {
    req.shop.description = {
      ar: description.ar !== undefined ? description.ar : req.shop.description?.ar,
      en: description.en !== undefined ? description.en : req.shop.description?.en,
    };
  }

  if (workingHours !== undefined) {
    req.shop.workingHours = workingHours.map((entry) => ({
      day: entry.day,
      open: entry.closed ? entry.open || "" : entry.open,
      close: entry.closed ? entry.close || "" : entry.close,
      closed: Boolean(entry.closed),
    }));
  }

  try {
    await req.shop.save();
  } catch (err) {
    if (err.code === 11000 && err.keyValue && "slug" in err.keyValue) {
      throw new AppError(409, CODES.SLUG_TAKEN);
    }
    throw err;
  }

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const listPublicShops = asyncHandler(async (req, res) => {
  const { q, city, sort, page, limit } = req.query;
  const filter = { status: "approved" };

  if (city) {
    filter["address.city"] = new RegExp(escapeRegex(city), "i");
  }

  if (q) {
    const tokens = q.trim().split(/\s+/).filter(Boolean).slice(0, 5);
    if (tokens.length > 0) {
      filter.$and = tokens.map((token) => {
        const rx = new RegExp(escapeRegex(token), "i");
        return {
          $or: [
            { "name.ar": rx },
            { "name.en": rx },
            { "description.ar": rx },
            { "description.en": rx },
            { slug: rx },
          ],
        };
      });
    }
  }

  const sortSpec =
    sort === "newest"
      ? { createdAt: -1 }
      : { ratingAvg: -1, ratingCount: -1, createdAt: -1 };

  const skip = (page - 1) * limit;

  const [shops, total] = await Promise.all([
    Shop.find(filter).sort(sortSpec).skip(skip).limit(limit),
    Shop.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      shops: shops.map((s) => toPublicShop(s)),
      page,
      limit,
      total,
    },
  });
});

const getPublicShopBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "").trim().toLowerCase();
  if (!SHOP_SLUG_REGEX.test(slug)) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const shop = await Shop.findOne({ slug, status: "approved" });
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  let options = {};
  if (req.user) {
    const following = await ShopFollow.exists({
      user: req.user._id,
      shop: shop._id,
    });
    options = { isFollowing: Boolean(following) };
  }

  res.json({
    success: true,
    data: {
      shop: toPublicShop(shop, options),
    },
  });
});

const getPublicShop = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop || shop.status !== "approved") {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  let options = {};
  if (req.user) {
    const following = await ShopFollow.exists({
      user: req.user._id,
      shop: shop._id,
    });
    options = { isFollowing: Boolean(following) };
  }

  res.json({
    success: true,
    data: {
      shop: toPublicShop(shop, options),
    },
  });
});

const followShop = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop || shop.status !== "approved") {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  try {
    await ShopFollow.create({
      user: req.user._id,
      shop: shop._id,
    });

    const updated = await Shop.findByIdAndUpdate(
      shop._id,
      { $inc: { followersCount: 1 } },
      { new: true }
    );

    return res.status(201).json({
      success: true,
      data: {
        following: true,
        followersCount: Number(updated?.followersCount || 0),
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.json({
        success: true,
        data: {
          following: true,
          followersCount: Number(shop.followersCount || 0),
        },
      });
    }
    throw err;
  }
});

const unfollowShop = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const deleted = await ShopFollow.findOneAndDelete({
    user: req.user._id,
    shop: shop._id,
  });

  let updated = shop;
  if (deleted) {
    updated =
      (await Shop.findOneAndUpdate(
        { _id: shop._id, followersCount: { $gt: 0 } },
        { $inc: { followersCount: -1 } },
        { new: true }
      )) || (await Shop.findById(shop._id));
  }

  res.json({
    success: true,
    data: {
      following: false,
      followersCount: Number(updated?.followersCount || 0),
    },
  });
});

const updateDeliverySchema = z
  .object({
    enabled: z.boolean(),
    fee: z.number().min(0).max(MAX_DELIVERY_FEE).optional(),
    notes: z.string().trim().max(200).optional(),
  })
  .strict();

const updateDelivery = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const { enabled, fee, notes } = req.body;
  const from = {
    enabled: req.shop.delivery?.enabled || false,
    fee: req.shop.delivery?.fee || 0,
    notes: req.shop.delivery?.notes || "",
  };

  const nextDelivery = {
    enabled,
    fee: fee !== undefined ? fee : req.shop.delivery?.fee || 0,
    notes: notes !== undefined ? notes : req.shop.delivery?.notes || "",
  };

  req.shop.delivery = nextDelivery;
  await req.shop.save();

  await logAudit({
    actor: req.user.id,
    action: "SHOP_DELIVERY_CHANGED",
    targetType: "Shop",
    targetId: req.shop._id,
    meta: {
      from,
      to: nextDelivery,
    },
  });

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const updateReturnsSchema = z
  .object({
    windowDays: z
      .number()
      .int()
      .min(MIN_RETURN_WINDOW_DAYS)
      .max(MAX_RETURN_WINDOW_DAYS)
      .optional(),
    conditions: z.string().trim().max(500).optional(),
    shippingPaidBy: z.enum(["shop", "customer"]).optional(),
  })
  .strict();

const updateReturns = asyncHandler(async (req, res) => {
  assertApprovedShop(req.shop);

  const { windowDays, conditions, shippingPaidBy } = req.body;
  const from = {
    windowDays: req.shop.returns?.windowDays ?? DEFAULT_RETURN_WINDOW_DAYS,
    conditions: req.shop.returns?.conditions || "",
    shippingPaidBy: req.shop.returns?.shippingPaidBy || "shop",
  };

  const nextReturns = {
    windowDays: windowDays !== undefined ? windowDays : from.windowDays,
    conditions: conditions !== undefined ? conditions : from.conditions,
    shippingPaidBy:
      shippingPaidBy !== undefined ? shippingPaidBy : from.shippingPaidBy,
  };

  req.shop.returns = nextReturns;
  await req.shop.save();

  await logAudit({
    actor: req.user.id,
    action: "SHOP_RETURNS_CHANGED",
    targetType: "Shop",
    targetId: req.shop._id,
    meta: {
      from,
      to: nextReturns,
    },
  });

  res.json({
    success: true,
    data: {
      shop: req.shop.toPublicJSON(),
    },
  });
});

const listMyViolationsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const getMyViolations = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;
  const windowStart = new Date(
    Date.now() - VIOLATION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const [violations, total, pointsAgg] = await Promise.all([
    Violation.find({ shop: req.shop._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Violation.countDocuments({ shop: req.shop._id }),
    Violation.aggregate([
      {
        $match: {
          shop: req.shop._id,
          createdAt: { $gte: windowStart },
        },
      },
      {
        $group: {
          _id: null,
          totalPoints: { $sum: "$points" },
        },
      },
    ]),
  ]);

  const currentPoints = pointsAgg[0]?.totalPoints || 0;
  const items = violations.map((v) => ({
    id: v._id,
    type: v.type,
    points: v.points,
    note: v.note || null,
    createdAt: v.createdAt,
  }));

  res.json({
    success: true,
    data: {
      violations: items,
      items,
      currentPoints,
      windowDays: VIOLATION_WINDOW_DAYS,
      autoSuspendPoints: AUTO_SUSPEND_POINTS,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getMyBalance = asyncHandler(async (req, res) => {
  const limit = req.shop.creditLimit || DEFAULT_CREDIT_LIMIT;
  const limitPiasters = toPiasters(limit);
  const debtPiasters = req.shop.debtBalance || 0;
  const payablePiasters = req.shop.payableBalance || 0;
  const debt = fromPiasters(debtPiasters);
  const payableBalance = fromPiasters(payablePiasters);
  const creditLimit = limit;
  const percent =
    limitPiasters > 0 ? Number((debtPiasters / limitPiasters).toFixed(4)) : 0;
  const acceptingOrders =
    req.shop.status === "approved" && debtPiasters < limitPiasters;

  res.json({
    success: true,
    data: {
      debt,
      payableBalance,
      creditLimit,
      percent,
      acceptingOrders,
    },
  });
});

const getMyLedger = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [entries, total] = await Promise.all([
    LedgerEntry.find({ shop: req.shop._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "order", select: "orderNumber" })
      .populate({
        path: "subOrder",
        populate: { path: "order", select: "orderNumber" },
      }),
    LedgerEntry.countDocuments({ shop: req.shop._id }),
  ]);

  const items = entries.map((entry) => ({
    id: entry._id,
    type: entry.type,
    amount: fromPiasters(entry.amount),
    orderNumber:
      entry.order?.orderNumber ||
      entry.subOrder?.order?.orderNumber ||
      null,
    note: entry.note || undefined,
    createdAt: entry.createdAt,
  }));

  res.json({
    success: true,
    data: {
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

module.exports = {
  applyShopSchema,
  updateApplicationSchema,
  updateProfileSchema,
  listPublicShopsQuerySchema,
  updateDeliverySchema,
  updateReturnsSchema,
  listMyViolationsQuerySchema,
  apply,
  getMe,
  updateApplication,
  resubmitApplication,
  updateProfile,
  updateLogo,
  updateCover,
  addGalleryImage,
  removeGalleryImage,
  updateDelivery,
  updateReturns,
  getMyViolations,
  listPublicShops,
  getPublicShopBySlug,
  getPublicShop,
  followShop,
  unfollowShop,
  getMyBalance,
  getMyLedger,
};
