const { z } = require("zod");
const LedgerEntry = require("../models/LedgerEntry");
const { LEDGER_ENTRY_TYPES } = LedgerEntry;
const asyncHandler = require("../utils/asyncHandler");
const { assertObjectId } = require("../utils/objectId");
const { fromPiasters } = require("../utils/money");

const listLedgerQuerySchema = z
  .object({
    shop: z.string().trim().optional(),
    type: z.enum(LEDGER_ENTRY_TYPES).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const getAdminLedger = asyncHandler(async (req, res) => {
  const { shop, type, page, limit } = req.query;
  const filter = {};

  if (shop) {
    assertObjectId(shop);
    filter.shop = shop;
  }

  if (type) {
    filter.type = type;
  }

  const skip = (page - 1) * limit;

  const [entries, total] = await Promise.all([
    LedgerEntry.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "shop", select: "name" })
      .populate({ path: "order", select: "orderNumber" })
      .populate({
        path: "subOrder",
        populate: { path: "order", select: "orderNumber" },
      })
      .populate({ path: "createdBy", select: "name email" }),
    LedgerEntry.countDocuments(filter),
  ]);

  const items = entries.map((entry) => ({
    id: entry._id,
    shop: entry.shop,
    type: entry.type,
    amount: fromPiasters(entry.amount),
    amountPiasters: entry.amount,
    orderNumber:
      entry.order?.orderNumber ||
      entry.subOrder?.order?.orderNumber ||
      null,
    subOrder: entry.subOrder?._id || entry.subOrder || null,
    order: entry.order?._id || entry.order || null,
    note: entry.note || undefined,
    meta: entry.meta || undefined,
    createdBy: entry.createdBy,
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
  listLedgerQuerySchema,
  getAdminLedger,
};
