const { z } = require("zod");
const SubOrder = require("../models/SubOrder");
const Product = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");
const { toPiasters, fromPiasters } = require("../utils/money");
const { buildDayRange } = require("../utils/dateRange");
const {
  LOW_STOCK_THRESHOLD,
  DEFAULT_CREDIT_LIMIT,
} = require("../config/platform");

const RANGE_DAYS = {
  today: 1,
  "7d": 7,
  "30d": 30,
};

const shopStatsQuerySchema = z
  .object({
    range: z.enum(["today", "7d", "30d"]).default("7d"),
  })
  .strict();

const getShopStats = asyncHandler(async (req, res) => {
  const { range } = req.query;
  const daysCount = RANGE_DAYS[range] || 7;
  const { startDate, endDate, dates, timeZone } = buildDayRange(daysCount);
  const shopId = req.shop._id;

  const [dailyAgg, actionRequiredCount, lowStockAgg, topProductsAgg] =
    await Promise.all([
      SubOrder.aggregate([
        {
          $match: {
            shop: shopId,
            status: { $nin: ["awaiting_payment", "cancelled"] },
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: timeZone,
              },
            },
            orders: { $sum: 1 },
            totalPiasters: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, "$total", 0],
              },
            },
          },
        },
      ]),
      SubOrder.countDocuments({
        shop: shopId,
        status: "placed",
      }),
      Product.aggregate([
        { $match: { shop: shopId, status: "published" } },
        { $unwind: "$variants" },
        { $match: { "variants.stock": { $lte: LOW_STOCK_THRESHOLD } } },
        { $count: "count" },
      ]),
      SubOrder.aggregate([
        {
          $match: {
            shop: shopId,
            status: "completed",
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            qty: { $sum: "$items.qty" },
            revenuePiasters: { $sum: "$items.lineTotal" },
          },
        },
        { $sort: { revenuePiasters: -1, qty: -1 } },
        { $limit: 5 },
      ]),
    ]);

  const dailyMap = new Map(dailyAgg.map((row) => [row._id, row]));
  let ordersCount = 0;
  let salesTotalPiasters = 0;

  const salesByDay = dates.map((date) => {
    const row = dailyMap.get(date);
    const dayOrders = row?.orders || 0;
    const dayTotalPiasters = row?.totalPiasters || 0;
    ordersCount += dayOrders;
    salesTotalPiasters += dayTotalPiasters;
    return {
      date,
      total: fromPiasters(dayTotalPiasters),
      orders: dayOrders,
    };
  });

  const lowStockCount = lowStockAgg[0]?.count || 0;

  const topProducts = topProductsAgg.map((row) => ({
    productId: row._id,
    name: row.name,
    qty: row.qty,
    revenue: fromPiasters(row.revenuePiasters),
  }));

  const creditLimit =
    req.shop.creditLimit !== undefined
      ? req.shop.creditLimit
      : DEFAULT_CREDIT_LIMIT;
  const limitPiasters = toPiasters(creditLimit);
  const debtPiasters = req.shop.debtBalance || 0;
  const payablePiasters = req.shop.payableBalance || 0;

  const wallet = {
    debt: fromPiasters(debtPiasters),
    creditLimit,
    percent:
      limitPiasters > 0 ? Number((debtPiasters / limitPiasters).toFixed(4)) : 0,
    payableBalance: fromPiasters(payablePiasters),
  };

  res.json({
    success: true,
    data: {
      range,
      ordersCount,
      salesTotal: fromPiasters(salesTotalPiasters),
      actionRequiredCount,
      lowStockCount,
      topProducts,
      salesByDay,
      wallet,
    },
  });
});

module.exports = {
  shopStatsQuerySchema,
  getShopStats,
};
