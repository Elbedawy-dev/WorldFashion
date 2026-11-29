const Notification = require("../models/Notification");
const DeviceToken = require("../models/DeviceToken");
const User = require("../models/User");

/**
 * Saves a Notification and attempts to send an Expo push notification.
 * Wrapped in try/catch so push failures never break the flow.
 * Deletes any device tokens that Expo reports as invalid.
 *
 * @param {string|mongoose.Types.ObjectId|object} userIdOrObj - User ID or notification object
 * @param {string} [type] - Notification type
 * @param {object} [data] - Additional notification data
 * @returns {Promise<Document>} The saved notification document
 */
async function notify(userIdOrObj, type, data) {
  let userId = userIdOrObj;
  let notifType = type;
  let notifData = data;

  // Support calling notify({ user, type, data }) as well as notify(userId, type, data)
  if (
    userIdOrObj &&
    typeof userIdOrObj === "object" &&
    !userIdOrObj._bsontype &&
    !userIdOrObj._id &&
    userIdOrObj.user
  ) {
    userId = userIdOrObj.user;
    notifType = userIdOrObj.type;
    notifData = userIdOrObj.data;
  }

  // 1. Save Notification
  const notification = await Notification.create({
    user: userId,
    type: notifType,
    data: notifData || {},
  });

  // 2. Try to send Expo push notification
  try {
    const devices = await DeviceToken.find({ user: userId });
    if (!devices || devices.length === 0) {
      return notification;
    }

    const messages = devices.map((d) => ({
      to: d.token,
      sound: "default",
      title: notifData?.title || notifType,
      body:
        notifData?.body ||
        notifData?.message ||
        notifData?.reason ||
        notifType,
      data: {
        type: notifType,
        ...(notifData || {}),
        notificationId: notification._id ? notification._id.toString() : undefined,
      },
    }));

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });

    const payload = await response.json().catch(() => null);

    if (payload && Array.isArray(payload.data)) {
      for (let i = 0; i < payload.data.length; i++) {
        const ticket = payload.data[i];
        if (ticket && ticket.status === "error") {
          const isInvalid =
            ticket.details?.error === "DeviceNotRegistered" ||
            ticket.details?.error === "InvalidCredentials" ||
            (ticket.message &&
              ticket.message.toLowerCase().includes("not a registered push token"));

          if (isInvalid && devices[i]) {
            await DeviceToken.deleteOne({ token: devices[i].token }).catch(() => {});
          }
        }
      }
    }
  } catch (pushErr) {
    // Push failure must never break the main flow
    console.error("[notify.service] Expo push notification error:", pushErr?.message || pushErr);
  }

  return notification;
}

/**
 * Sends a notification (via notify()) to every active platform admin.
 * Failures for individual admins are caught so the caller flow never breaks.
 *
 * @param {string} type - Notification type
 * @param {object} [data] - Notification payload data
 * @returns {Promise<Document[]>}
 */
async function notifyAdmins(type, data = {}) {
  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  if (!admins || admins.length === 0) {
    return [];
  }

  const results = await Promise.all(
    admins.map((admin) =>
      notify(admin._id, type, data).catch((err) => {
        console.error(
          "[notify.service] Admin notification failed:",
          err?.message || err
        );
        return null;
      })
    )
  );

  return results.filter(Boolean);
}

module.exports = {
  notify,
  notifyAdmins,
};

