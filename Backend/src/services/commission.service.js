const SubOrder = require("../models/SubOrder");
const Shop = require("../models/Shop");
const LedgerEntry = require("../models/LedgerEntry");
const { notify } = require("./notify.service");
const { DEFAULT_COMMISSION_RATE, DEFAULT_CREDIT_LIMIT } = require("../config/platform");
const { toPiasters } = require("../utils/money");

function calcProfit(subOrder) {
  const items = subOrder.items || [];
  return items.reduce((sum, item) => {
    const lineTotal = item.lineTotal || 0;
    const costTotal = (item.costPrice || 0) * (item.qty || 0);
    return sum + (lineTotal - costTotal);
  }, 0);
}

function calcCommission(subOrder) {
  const snapshot = subOrder.commissionSnapshot || {};

  // Check exemption
  if (snapshot.exempt) {
    const orderCreatedAt = subOrder.createdAt
      ? new Date(subOrder.createdAt)
      : new Date();

    if (!snapshot.exemptUntil || new Date(snapshot.exemptUntil) > orderCreatedAt) {
      return 0;
    }
  }

  const profit = calcProfit(subOrder);
  if (profit <= 0) {
    return 0;
  }

  const rate =
    typeof snapshot.rate === "number"
      ? snapshot.rate
      : DEFAULT_COMMISSION_RATE;

  return Math.round(profit * rate);
}

async function checkCreditAlerts(shopOrId) {
  let shopDoc = shopOrId;
  if (!shopDoc || !shopDoc.creditLimit || shopDoc.debtBalance === undefined) {
    shopDoc = await Shop.findById(shopOrId?._id || shopOrId);
  }
  if (!shopDoc) return;

  const limitPiasters = toPiasters(shopDoc.creditLimit || DEFAULT_CREDIT_LIMIT);
  const debtBalance = shopDoc.debtBalance || 0;
  const percent = limitPiasters > 0 ? debtBalance / limitPiasters : 0;

  const alerts = shopDoc.creditAlerts || { sent70: false, sent90: false };
  let sent70 = Boolean(alerts.sent70);
  let sent90 = Boolean(alerts.sent90);

  const notifications = [];

  if (percent >= 0.9) {
    if (!sent70) {
      notifications.push({
        user: shopDoc.owner,
        type: "CREDIT_ALERT_70",
        data: {
          shopId: shopDoc._id,
          debtBalance,
          creditLimit: shopDoc.creditLimit,
          percent: Number(percent.toFixed(4)),
        },
      });
      sent70 = true;
    }
    if (!sent90) {
      notifications.push({
        user: shopDoc.owner,
        type: "CREDIT_ALERT_90",
        data: {
          shopId: shopDoc._id,
          debtBalance,
          creditLimit: shopDoc.creditLimit,
          percent: Number(percent.toFixed(4)),
        },
      });
      sent90 = true;
    }
  } else if (percent >= 0.7) {
    if (!sent70) {
      notifications.push({
        user: shopDoc.owner,
        type: "CREDIT_ALERT_70",
        data: {
          shopId: shopDoc._id,
          debtBalance,
          creditLimit: shopDoc.creditLimit,
          percent: Number(percent.toFixed(4)),
        },
      });
      sent70 = true;
    }
    // Falling below 90% resets the 90% alert flag
    if (sent90) {
      sent90 = false;
    }
  } else {
    // Falling below 70% resets both flags
    if (sent70) sent70 = false;
    if (sent90) sent90 = false;
  }

  if (sent70 !== alerts.sent70 || sent90 !== alerts.sent90) {
    await Shop.updateOne(
      { _id: shopDoc._id },
      { $set: { "creditAlerts.sent70": sent70, "creditAlerts.sent90": sent90 } }
    );
    shopDoc.creditAlerts = { sent70, sent90 };
  }

  for (const notif of notifications) {
    await notify(notif.user, notif.type, notif.data);
  }
}

async function accrueCommission(subOrderId) {
  const subOrder = await SubOrder.findById(subOrderId).populate("order");
  if (!subOrder) {
    throw new Error(`SubOrder ${subOrderId} not found`);
  }

  // Idempotency: return existing accrued entry if already created
  const existing = await LedgerEntry.findOne({
    subOrder: subOrderId,
    type: "COMMISSION_ACCRUED",
  });
  if (existing) {
    return existing;
  }

  const commissionAmount = calcCommission(subOrder);
  subOrder.commissionAmount = commissionAmount;
  await SubOrder.updateOne({ _id: subOrderId }, { $set: { commissionAmount } });

  const paymentMethod = subOrder.order?.paymentMethod || "cod";

  if (paymentMethod === "cod") {
    let entry;
    try {
      entry = await LedgerEntry.create({
        shop: subOrder.shop,
        subOrder: subOrder._id,
        order: subOrder.order?._id || subOrder.order,
        type: "COMMISSION_ACCRUED",
        amount: commissionAmount,
        meta: {
          profit: calcProfit(subOrder),
          rate: subOrder.commissionSnapshot?.rate,
        },
      });
    } catch (err) {
      if (err.code === 11000) {
        return await LedgerEntry.findOne({
          subOrder: subOrderId,
          type: "COMMISSION_ACCRUED",
        });
      }
      throw err;
    }

    if (commissionAmount > 0) {
      const updatedShop = await Shop.findByIdAndUpdate(
        subOrder.shop,
        { $inc: { debtBalance: commissionAmount } },
        { new: true }
      );
      if (updatedShop) {
        await checkCreditAlerts(updatedShop);
      }
    }

    return entry;
  }

  if (paymentMethod === "online") {
    // Online orders:
    // Do NOT add to debtBalance.
    // Write ledger entry with meta.settledOnline = true
    // Add (subOrder.total - commissionAmount) to Shop.payableBalance
    // TODO: The real automatic split depends on what Paymob confirms in live production.
    let entry;
    try {
      entry = await LedgerEntry.create({
        shop: subOrder.shop,
        subOrder: subOrder._id,
        order: subOrder.order?._id || subOrder.order,
        type: "COMMISSION_ACCRUED",
        amount: commissionAmount,
        meta: {
          profit: calcProfit(subOrder),
          rate: subOrder.commissionSnapshot?.rate,
          settledOnline: true,
        },
      });
    } catch (err) {
      if (err.code === 11000) {
        return await LedgerEntry.findOne({
          subOrder: subOrderId,
          type: "COMMISSION_ACCRUED",
        });
      }
      throw err;
    }

    const payableAddition = (subOrder.total || 0) - commissionAmount;
    if (payableAddition > 0) {
      await Shop.findByIdAndUpdate(
        subOrder.shop,
        { $inc: { payableBalance: payableAddition } },
        { new: true }
      );
    }

    return entry;
  }

  return null;
}

async function reverseCommission(subOrderId, { ratio = 1, reason, returnRequestId, idempotencyKey } = {}) {
  const key = idempotencyKey || (returnRequestId ? `return-${returnRequestId}` : `suborder-${subOrderId}`);

  // Idempotency: return existing reversed entry if already created with this key
  const existing = await LedgerEntry.findOne({
    subOrder: subOrderId,
    type: "COMMISSION_REVERSED",
    idempotencyKey: key,
  });
  if (existing) {
    return existing;
  }

  const accruedEntry = await LedgerEntry.findOne({
    subOrder: subOrderId,
    type: "COMMISSION_ACCRUED",
  });

  const maxAccrued = accruedEntry ? accruedEntry.amount : 0;
  const clampedRatio = Math.min(Math.max(Number(ratio) || 0, 0), 1);
  const reverseAmount = Math.round(maxAccrued * clampedRatio);

  let entry;
  try {
    entry = await LedgerEntry.create({
      shop: accruedEntry?.shop || (await SubOrder.findById(subOrderId))?.shop,
      subOrder: subOrderId,
      order: accruedEntry?.order || null,
      type: "COMMISSION_REVERSED",
      amount: -reverseAmount, // negative signed integer piasters
      note: reason || null,
      idempotencyKey: key,
      meta: {
        ratio: clampedRatio,
        reason: reason || null,
        accruedAmount: maxAccrued,
        returnRequestId: returnRequestId || null,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return await LedgerEntry.findOne({
        subOrder: subOrderId,
        type: "COMMISSION_REVERSED",
        idempotencyKey: key,
      });
    }
    throw err;
  }

  if (reverseAmount > 0 && accruedEntry?.shop && !accruedEntry?.meta?.settledOnline) {
    const updatedShop = await Shop.findByIdAndUpdate(
      accruedEntry.shop,
      { $inc: { debtBalance: -reverseAmount } },
      { new: true }
    );
    if (updatedShop) {
      await checkCreditAlerts(updatedShop);
    }
  }

  return entry;
}

module.exports = {
  calcProfit,
  calcCommission,
  accrueCommission,
  reverseCommission,
  checkCreditAlerts,
};
