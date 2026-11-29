const Notification = require("../models/Notification");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");

const listNotifications = asyncHandler(async (req, res) => {
  const { unread, page = 1, limit = 20 } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { user: req.user.id };
  if (unread === "true" || unread === "1") {
    filter.readAt = null;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user.id, readAt: null }),
  ]);

  const items = notifications.map((n) => ({
    id: n._id,
    type: n.type,
    data: n.data,
    readAt: n.readAt,
    createdAt: n.createdAt,
  }));

  res.json({
    success: true,
    data: {
      items,
      unreadCount,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user.id, readAt: null },
    { $set: { readAt: new Date() } }
  );

  res.json({
    success: true,
    data: {
      updated: true,
      modifiedCount: result.modifiedCount,
    },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user.id,
  });

  if (!notification) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }

  res.json({
    success: true,
    data: {
      notification: {
        id: notification._id,
        type: notification.type,
        data: notification.data,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
      },
    },
  });
});

module.exports = {
  listNotifications,
  markAllAsRead,
  markAsRead,
};
