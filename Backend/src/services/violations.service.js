const Violation = require("../models/Violation");
const Shop = require("../models/Shop");
const { notify } = require("./notify.service");
const AuditLog = require("../models/AuditLog");
const { VIOLATION_WINDOW_DAYS, AUTO_SUSPEND_POINTS } = require("../config/platform");

/**
 * addViolation(shopId, data)
 * Central function to create a Violation and check for auto-suspension.
 * data = { type, points?, subOrder?, note?, createdBy? }
 */
async function addViolation(shopId, { type, points = 1, subOrder = null, note = null, createdBy = null } = {}) {
  const violation = await Violation.create({
    shop: shopId,
    type,
    points,
    subOrder: subOrder || null,
    note: note || null,
    createdBy: createdBy || null,
  });

  // Check total violation points inside the window
  const windowStart = new Date(Date.now() - VIOLATION_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const agg = await Violation.aggregate([
    {
      $match: {
        shop: violation.shop,
        createdAt: { $gte: windowStart },
      },
    },
    {
      $group: {
        _id: null,
        totalPoints: { $sum: "$points" },
      },
    },
  ]);

  const totalPoints = agg[0]?.totalPoints || 0;

  if (totalPoints >= AUTO_SUSPEND_POINTS) {
    // Load shop and check if it's already suspended/closed
    const shop = await Shop.findById(shopId);
    if (shop && shop.status === "approved") {
      shop.status = "suspended";
      shop.statusUpdatedAt = new Date();
      shop.statusUpdatedBy = null;
      await shop.save();

      // AuditLog for auto-suspension
      await AuditLog.create({
        actor: createdBy || shop._id, // use the violation creator or a placeholder
        action: "SHOP_AUTO_SUSPENDED",
        targetType: "Shop",
        targetId: shop._id,
        reason: `Auto-suspended: ${totalPoints} violation points in ${VIOLATION_WINDOW_DAYS} days`,
        meta: { totalPoints, violationId: violation._id },
      });

      // Notification to the shop owner
      if (shop.owner) {
        await notify(
          shop.owner,
          "SHOP_AUTO_SUSPENDED",
          {
            shopId: shop._id,
            totalPoints,
            windowDays: VIOLATION_WINDOW_DAYS,
            reason: "Your shop has been suspended due to repeated policy violations.",
          }
        ).catch(() => {});
      }
    }
  }

  return violation;
}

module.exports = { addViolation };
