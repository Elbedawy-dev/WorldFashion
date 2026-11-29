const { z } = require("zod");
const Shop = require("../models/Shop");
const User = require("../models/User");
const VerificationDocument = require("../models/VerificationDocument");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { logAudit } = require("../utils/audit");
const { assertObjectId } = require("../utils/objectId");
const LedgerEntry = require("../models/LedgerEntry");
const { checkCreditAlerts } = require("../services/commission.service");
const { toPiasters, fromPiasters } = require("../utils/money");
const { DEFAULT_CREDIT_LIMIT } = require("../config/platform");
const env = require("../config/env");

const SHOP_STATUSES = ["pending", "approved", "rejected", "suspended", "closed"];

const ALLOWED_TRANSITIONS = {
  pending: ["approved", "rejected"],
  approved: ["suspended"],
  suspended: ["approved", "closed"],
};

const STATUS_ACTION = {
  approved: "SHOP_APPROVED",
  rejected: "SHOP_REJECTED",
  suspended: "SHOP_SUSPENDED",
  closed: "SHOP_CLOSED",
};

const emptyToUndefined = (val) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const listShopsQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, z.enum(SHOP_STATUSES).optional()),
    q: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    page: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().positive().default(1)
    ),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().positive().max(100).default(20)
    ),
  })
  .strict();

const updateShopStatusSchema = z
  .object({
    status: z.enum(["approved", "rejected", "suspended", "closed"]),
    reason: z.string().trim().min(1).optional(),
  })
  .strict();

function ownerPopulate() {
  return { path: "owner", select: "name email phone" };
}

function serializeShopForRole(shop, role) {
  const json = typeof shop.toPublicJSON === "function" ? shop.toPublicJSON() : shop;
  if (role === "support") {
    const { phone, commission, ...rest } = json;
    let owner = rest.owner;
    if (owner && typeof owner === "object") {
      const { phone: ownerPhone, ...ownerRest } = owner;
      owner = ownerRest;
    }
    return {
      ...rest,
      owner,
    };
  }
  return json;
}

const listShops = asyncHandler(async (req, res) => {
  const { status, q, page, limit } = req.query;
  const searchFilter = {};
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    searchFilter.$or = [{ "name.ar": regex }, { "name.en": regex }];
  }

  const filter = { ...searchFilter };
  if (status) {
    filter.status = status;
  }

  const countPipeline = Object.keys(searchFilter).length
    ? [
        { $match: searchFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]
    : [{ $group: { _id: "$status", count: { $sum: 1 } } }];

  const skip = (page - 1) * limit;
  const [shops, total, countAgg] = await Promise.all([
    Shop.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(ownerPopulate()),
    Shop.countDocuments(filter),
    Shop.aggregate(countPipeline),
  ]);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    closed: 0,
  };
  for (const row of countAgg) {
    if (row._id && counts[row._id] !== undefined) {
      counts[row._id] = row.count;
    }
  }

  res.json({
    success: true,
    data: {
      shops: shops.map((shop) => serializeShopForRole(shop, req.user?.role)),
      counts,
      countsByStatus: counts,
      page,
      limit,
      total,
    },
  });
});

const getShop = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id).populate(ownerPopulate());
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      shop: serializeShopForRole(shop, req.user?.role),
    },
  });
});

const getShopDebts = asyncHandler(async (req, res) => {
  const shops = await Shop.find({})
    .sort({ debtBalance: -1 })
    .populate(ownerPopulate());

  const result = shops.map((shop) => {
    const creditLimitEgp =
      shop.creditLimit !== undefined ? shop.creditLimit : DEFAULT_CREDIT_LIMIT;
    const creditLimitPiasters = toPiasters(creditLimitEgp);
    const debtBalancePiasters = shop.debtBalance || 0;
    const percent =
      creditLimitPiasters > 0
        ? Number(((debtBalancePiasters / creditLimitPiasters) * 100).toFixed(2))
        : 0;

    return {
      id: shop._id,
      name: shop.name,
      phone: shop.phone,
      status: shop.status,
      owner: shop.owner,
      debtBalance: fromPiasters(debtBalancePiasters),
      debtBalancePiasters,
      creditLimit: creditLimitEgp,
      creditLimitPiasters,
      percentOfCreditLimit: percent,
    };
  });

  res.json({
    success: true,
    data: {
      shops: result,
    },
  });
});

const updateShopStatus = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const { status: nextStatus, reason } = req.body;
  if (
    (nextStatus === "rejected" || nextStatus === "suspended" || nextStatus === "closed") &&
    !reason
  ) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "reason", code: CODES.REQUIRED },
    ]);
  }

  const shop = await Shop.findById(req.params.id).populate(ownerPopulate());
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const from = shop.status;
  const allowed = ALLOWED_TRANSITIONS[from] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(409, CODES.INVALID_STATUS_TRANSITION);
  }

  if (nextStatus === "approved") {
    const docs = await VerificationDocument.find({
      shop: shop._id,
      isCurrent: true,
    });
    const types = new Set(docs.map((d) => d.type));
    const hasLegalDoc =
      types.has("commercial_register") || types.has("tax_card");
    const hasShopPhoto = types.has("shop_photo");
    if (!hasLegalDoc || !hasShopPhoto) {
      throw new AppError(409, CODES.DOCUMENTS_REQUIRED);
    }
    if (env.REQUIRE_PHONE_OTP && !shop.phoneVerifiedAt) {
      throw new AppError(409, CODES.PHONE_NOT_VERIFIED);
    }
  }

  shop.status = nextStatus;
  shop.statusUpdatedAt = new Date();
  shop.statusUpdatedBy = req.user.id;
  if (nextStatus === "rejected") {
    shop.rejectionReason = reason;
  }

  await shop.save();

  if (nextStatus === "approved") {
    const ownerId = shop.owner && shop.owner._id ? shop.owner._id : shop.owner;
    await User.updateOne(
      { _id: ownerId, role: { $nin: ["admin", "support"] } },
      { $set: { role: "merchant" } }
    );
  }

  await logAudit({
    actor: req.user.id,
    action: STATUS_ACTION[nextStatus],
    targetType: "Shop",
    targetId: shop._id,
    reason,
    meta: { from, to: nextStatus },
  });

  res.json({
    success: true,
    data: {
      shop: shop.toPublicJSON(),
    },
  });
});

const recordDebtPaymentSchema = z
  .object({
    amount: z.number().positive(),
    note: z.string().trim().min(1).optional(),
  })
  .strict();

const recordDebtPayment = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const { amount, note } = req.body;
  const paymentPiasters = toPiasters(amount);

  const entry = await LedgerEntry.create({
    shop: shop._id,
    type: "DEBT_PAYMENT",
    amount: -paymentPiasters, // negative: payment reduces debt
    note: note || "Debt payment",
    createdBy: req.user.id,
    meta: { amountInEgp: amount },
  });

  shop.debtBalance = (shop.debtBalance || 0) - paymentPiasters;
  await shop.save();

  // Reset alert flags if debt falls below alert threshold
  await checkCreditAlerts(shop);

  await logAudit({
    actor: req.user.id,
    action: "SHOP_DEBT_PAYMENT",
    targetType: "Shop",
    targetId: shop._id,
    meta: {
      amount,
      amountPiasters: paymentPiasters,
      note,
      newDebtBalance: shop.debtBalance,
    },
  });

  res.status(201).json({
    success: true,
    data: {
      entry: {
        id: entry._id,
        type: entry.type,
        amount: fromPiasters(entry.amount),
        note: entry.note,
        createdAt: entry.createdAt,
      },
      debtBalance: fromPiasters(shop.debtBalance),
    },
  });
});

const recordPayoutSchema = z
  .object({
    amount: z.number().positive(),
    note: z.string().trim().min(1).optional(),
  })
  .strict();

const recordPayout = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const { amount, note } = req.body;
  const payoutPiasters = toPiasters(amount);

  const currentPayable = shop.payableBalance || 0;
  if (payoutPiasters > currentPayable) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "amount", message: "Payout amount exceeds payable balance" },
    ]);
  }

  // TODO: The real automatic split depends on what Paymob confirms in live production.
  const entry = await LedgerEntry.create({
    shop: shop._id,
    type: "PAYOUT",
    amount: -payoutPiasters,
    note: note || "Shop payout",
    createdBy: req.user.id,
    meta: { amountInEgp: amount },
  });

  shop.payableBalance = currentPayable - payoutPiasters;
  await shop.save();

  await logAudit({
    actor: req.user.id,
    action: "SHOP_PAYOUT",
    targetType: "Shop",
    targetId: shop._id,
    meta: {
      amount,
      amountPiasters: payoutPiasters,
      note,
      newPayableBalance: shop.payableBalance,
    },
  });

  res.status(201).json({
    success: true,
    data: {
      entry: {
        id: entry._id,
        type: entry.type,
        amount: fromPiasters(entry.amount),
        note: entry.note,
        createdAt: entry.createdAt,
      },
      payableBalance: fromPiasters(shop.payableBalance),
    },
  });
});

const updateCommissionSchema = z
  .object({
    rate: z.number().min(0).max(0.5).optional(),
    exempt: z.boolean().optional(),
    exemptUntil: z.string().datetime().nullable().optional(),
    exemptReason: z.string().trim().nullable().optional(),
  })
  .strict();

const updateCommission = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const { rate, exempt, exemptUntil, exemptReason } = req.body;
  const willBeExempt =
    exempt !== undefined ? exempt : shop.commission?.exempt;
  const finalReason =
    exemptReason !== undefined ? exemptReason : shop.commission?.exemptReason;

  if (willBeExempt && (!finalReason || finalReason.trim().length === 0)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "exemptReason", code: CODES.REQUIRED },
    ]);
  }

  const from = shop.commission
    ? { ...shop.commission.toObject() }
    : {};

  if (!shop.commission) shop.commission = {};
  if (rate !== undefined) shop.commission.rate = rate;
  if (exempt !== undefined) shop.commission.exempt = exempt;
  if (exemptUntil !== undefined) {
    shop.commission.exemptUntil = exemptUntil ? new Date(exemptUntil) : null;
  }
  if (exemptReason !== undefined) shop.commission.exemptReason = exemptReason;

  await shop.save();

  await logAudit({
    actor: req.user.id,
    action: "SHOP_COMMISSION_UPDATED",
    targetType: "Shop",
    targetId: shop._id,
    meta: { from, to: shop.commission },
  });

  res.json({
    success: true,
    data: {
      commission: shop.commission,
    },
  });
});

const updateCreditLimitSchema = z
  .object({
    creditLimit: z.number().min(0),
  })
  .strict();

const updateCreditLimit = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const { creditLimit } = req.body;
  const from = shop.creditLimit;

  shop.creditLimit = creditLimit;
  await shop.save();

  await checkCreditAlerts(shop);

  await logAudit({
    actor: req.user.id,
    action: "SHOP_CREDIT_LIMIT_UPDATED",
    targetType: "Shop",
    targetId: shop._id,
    meta: { from, to: creditLimit },
  });

  res.json({
    success: true,
    data: {
      creditLimit: shop.creditLimit,
    },
  });
});

module.exports = {
  listShopsQuerySchema,
  updateShopStatusSchema,
  recordDebtPaymentSchema,
  recordPayoutSchema,
  updateCommissionSchema,
  updateCreditLimitSchema,
  listShops,
  getShop,
  updateShopStatus,
  recordDebtPayment,
  recordPayout,
  updateCommission,
  updateCreditLimit,
  getShopDebts,
};
