const cron = require("node-cron");
const Order = require("../models/Order");
const SubOrder = require("../models/SubOrder");
const User = require("../models/User");
const { notify } = require("../services/notify.service");
const { transitionSubOrder } = require("../services/orderFlow.service");
const { handlePaymentFailure } = require("../services/payment");

async function runOrdersCron() {
  const now = new Date();
  console.log(`[CRON] Orders job started at ${now.toISOString()}`);

  let timeoutCount = 0;
  let noShowCount = 0;

  // 1. Placed sub-orders with prepareBy < now -> cancel (reason SHOP_TIMEOUT) + Violation + notifications
  try {
    const timedOutOrders = await SubOrder.find({
      status: "placed",
      prepareBy: { $ne: null, $lt: now },
    });

    for (const subOrder of timedOutOrders) {
      try {
        await transitionSubOrder(subOrder._id, "cancelled", {
          actor: null,
          reason: "Shop preparation timeout (24h)",
          cancelReasonCode: "SHOP_TIMEOUT",
        });
        timeoutCount++;
      } catch (err) {
        console.warn(
          `[CRON] Timeout cancel skipped for ${subOrder._id}:`,
          err.message
        );
      }
    }
  } catch (err) {
    console.error("[CRON] Error querying timed-out orders:", err);
  }

  // 2. Ready pickup sub-orders with pickupBy < now -> cancel (reason CUSTOMER_NO_SHOW), restock, customer.noShowCount++, and from 2nd no-show send warning Notification
  try {
    const expiredPickupOrders = await SubOrder.find({
      status: "ready",
      fulfillment: "pickup",
      pickupBy: { $ne: null, $lt: now },
    });

    for (const subOrder of expiredPickupOrders) {
      try {
        const updated = await transitionSubOrder(subOrder._id, "cancelled", {
          actor: null,
          reason: "Customer failed to pick up order in window",
          cancelReasonCode: "CUSTOMER_NO_SHOW",
        });

        if (updated) {
          noShowCount++;

          const customer = await User.findByIdAndUpdate(
            subOrder.customer,
            { $inc: { noShowCount: 1 } },
            { new: true }
          );

          if (customer && customer.noShowCount >= 2) {
            await notify(
              customer._id,
              "CUSTOMER_NO_SHOW_WARNING",
              {
                subOrderId: subOrder._id,
                orderId: subOrder.order,
                noShowCount: customer.noShowCount,
                message:
                  "Multiple pickup orders missed. Please note that repeated no-shows may affect account privileges.",
              }
            ).catch((e) =>
              console.error("[CRON] Warning notification error:", e)
            );
          }
        }
      } catch (err) {
        console.warn(
          `[CRON] No-show cancel skipped for ${subOrder._id}:`,
          err.message
        );
      }
    }
  } catch (err) {
    console.error("[CRON] Error querying expired pickup orders:", err);
  }

  console.log(
    `[CRON] Orders job completed: ${timeoutCount} timed-out cancelled, ${noShowCount} no-shows handled.`
  );
  return { timeoutCount, noShowCount };
}

/**
 * runPaymentExpiryCron()
 * Cancels online orders in "pending" status past paymentExpiresAt.
 */
async function runPaymentExpiryCron() {
  const now = new Date();
  try {
    const expiredOrders = await Order.find({
      paymentMethod: "online",
      paymentStatus: "pending",
      paymentExpiresAt: { $ne: null, $lt: now },
    });

    for (const order of expiredOrders) {
      try {
        await handlePaymentFailure(order._id, { reason: "PAYMENT_EXPIRED" });
      } catch (err) {
        console.error(`[CRON] Error expiring order ${order._id}:`, err);
      }
    }
  } catch (err) {
    console.error("[CRON] Error querying expired online orders:", err);
  }
}

function startOrdersCron() {
  const ordersTask = cron.schedule("*/10 * * * *", () => {
    runOrdersCron().catch((err) =>
      console.error("[CRON] Unhandled error in runOrdersCron:", err)
    );
  });

  const paymentExpiryTask = cron.schedule("*/5 * * * *", () => {
    runPaymentExpiryCron().catch((err) =>
      console.error("[CRON] Unhandled error in runPaymentExpiryCron:", err)
    );
  });

  console.log("[CRON] Orders and payment expiry cron jobs scheduled");
  return { ordersTask, paymentExpiryTask };
}

module.exports = {
  runOrdersCron,
  runPaymentExpiryCron,
  startOrdersCron,
};
