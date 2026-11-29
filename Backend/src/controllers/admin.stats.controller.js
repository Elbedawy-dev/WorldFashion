const { z } = require("zod");
const Shop = require("../models/Shop");
const User = require("../models/User");
const SubOrder = require("../models/SubOrder");
const LedgerEntry = require("../models/LedgerEntry");
const Report = require("../models/Report");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { fromPiasters } = require("../utils/money");
const { buildDayRange } = require("../utils/dateRange");
const { ORDER_STATUSES } = require("../config/platform");

const adminStatsQuerySchema = z
  .object({
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
    days: z.coerce
      .number()
      .int()
      .refine((v) => v === 7 || v === 30, { message: CODES.INVALID_FORMAT })
      .default(7),
  })
  .strict();

const getAdminStats = asyncHandler(async (req, res) => {
  const { from, to, days } = req.query;

  const dateFilter = {};
  if (from) {
    const d = new Date(from);
    if (!isNaN(d.getTime())) dateFilter.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!isNaN(d.getTime())) dateFilter.$lte = d;
  }
  const hasDateFilter = Object.keys(dateFilter).length > 0;

  // 1. Shops count by status
  const shopCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    closed: 0,
  };
  const shopAgg = await Shop.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  for (const row of shopAgg) {
    if (row._id && shopCounts[row._id] !== undefined) {
      shopCounts[row._id] = row.count;
    }
  }

  // 2. Users count by role
  const userCounts = {
    customer: 0,
    merchant: 0,
    admin: 0,
    support: 0,
  };
  const userAgg = await User.aggregate([
    { $group: { _id: "$role", count: { $sum: 1 } } },
  ]);
  for (const row of userAgg) {
    if (row._id && userCounts[row._id] !== undefined) {
      userCounts[row._id] = row.count;
    }
  }

  // 3. Orders count by status (SubOrder statuses)
  const orderMatch = hasDateFilter ? { createdAt: dateFilter } : {};
  const orderAgg = await SubOrder.aggregate([
    { $match: orderMatch },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const orderCounts = {};
  for (const st of ORDER_STATUSES) {
    orderCounts[st] = 0;
  }
  for (const row of orderAgg) {
    if (row._id) {
      orderCounts[row._id] = row.count;
    }
  }

  // 4. GMV (sum of completed sub-order totals)
  const gmvMatch = {
    status: "completed",
    ...(hasDateFilter ? { createdAt: dateFilter } : {}),
  };
  const gmvAgg = await SubOrder.aggregate([
    { $match: gmvMatch },
    { $group: { _id: null, total: { $sum: "$total" } } },
  ]);
  const gmvPiasters = gmvAgg[0]?.total || 0;
  const gmv = fromPiasters(gmvPiasters);

  // 5. Total commission accrued
  const commMatch = {
    type: "COMMISSION_ACCRUED",
    ...(hasDateFilter ? { createdAt: dateFilter } : {}),
  };
  const commAgg = await LedgerEntry.aggregate([
    { $match: commMatch },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const commissionPiasters = commAgg[0]?.total || 0;
  const totalCommissionAccrued = fromPiasters(commissionPiasters);

  // 6. Total outstanding debt
  const debtAgg = await Shop.aggregate([
    { $group: { _id: null, total: { $sum: "$debtBalance" } } },
  ]);
  const debtPiasters = debtAgg[0]?.total || 0;
  const totalOutstandingDebt = fromPiasters(debtPiasters);

  // 7. Total payableBalance
  const payableAgg = await Shop.aggregate([
    { $group: { _id: null, total: { $sum: "$payableBalance" } } },
  ]);
  const payablePiasters = payableAgg[0]?.total || 0;
  const totalPayableBalance = fromPiasters(payablePiasters);

  // 8. Open reports count
  const openReportsCount = await Report.countDocuments({ status: "open" });

  // 9. Time-series (7d or 30d): salesByDay & salesByCategory
  const {
    startDate: seriesStart,
    endDate: seriesEnd,
    dates,
    timeZone,
  } = buildDayRange(days);

  const [gmvDailyAgg, commDailyAgg, categoryAgg] = await Promise.all([
    SubOrder.aggregate([
      {
        $match: {
          status: "completed",
          createdAt: { $gte: seriesStart, $lte: seriesEnd },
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
          gmvPiasters: { $sum: "$total" },
        },
      },
    ]),
    LedgerEntry.aggregate([
      {
        $match: {
          type: "COMMISSION_ACCRUED",
          createdAt: { $gte: seriesStart, $lte: seriesEnd },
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
          commissionPiasters: { $sum: "$amount" },
        },
      },
    ]),
    SubOrder.aggregate([
      {
        $match: {
          status: "completed",
          createdAt: { $gte: seriesStart, $lte: seriesEnd },
        },
      },
      { $unwind: "$items" },
      {
        $lookup: {
          from: "products",
          localField: "items.product",
          foreignField: "_id",
          as: "productDoc",
        },
      },
      {
        $unwind: {
          path: "$productDoc",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: { $ifNull: ["$productDoc.category", "uncategorized"] },
          totalPiasters: { $sum: "$items.lineTotal" },
        },
      },
      { $sort: { totalPiasters: -1 } },
    ]),
  ]);

  const gmvByDayMap = new Map(
    gmvDailyAgg.map((row) => [row._id, row.gmvPiasters || 0])
  );
  const commByDayMap = new Map(
    commDailyAgg.map((row) => [row._id, row.commissionPiasters || 0])
  );

  const salesByDay = dates.map((date) => ({
    date,
    gmv: fromPiasters(gmvByDayMap.get(date) || 0),
    commission: fromPiasters(commByDayMap.get(date) || 0),
  }));

  const salesByCategory = categoryAgg.map((row) => ({
    category: row._id,
    total: fromPiasters(row.totalPiasters || 0),
  }));

  res.json({
    success: true,
    data: {
      days,
      shopsCountByStatus: shopCounts,
      shopsByStatus: shopCounts,
      usersCountByRole: userCounts,
      usersByRole: userCounts,
      ordersCountByStatus: orderCounts,
      ordersByStatus: orderCounts,
      gmv,
      gmvPiasters,
      totalCommissionAccrued,
      totalCommissionAccruedPiasters: commissionPiasters,
      totalOutstandingDebt,
      totalOutstandingDebtPiasters: debtPiasters,
      totalPayableBalance,
      totalPayableBalancePiasters: payablePiasters,
      openReportsCount,
      salesByDay,
      salesByCategory,
    },
  });
});

module.exports = {
  adminStatsQuerySchema,
  getAdminStats,
};

