const { z } = require("zod");
const DeviceToken = require("../models/DeviceToken");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");

const registerDeviceSchema = z
  .object({
    token: z.string().trim().min(1),
    platform: z.enum(["ios", "android"]),
  })
  .strict();

const registerDevice = asyncHandler(async (req, res) => {
  const { token, platform } = req.body;

  const device = await DeviceToken.findOneAndUpdate(
    { token },
    {
      user: req.user.id,
      platform,
      createdAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    data: {
      device: {
        id: device._id,
        token: device.token,
        platform: device.platform,
        createdAt: device.createdAt,
      },
    },
  });
});

const deleteDevice = asyncHandler(async (req, res) => {
  const { token } = req.params;

  const deleted = await DeviceToken.findOneAndDelete({
    token,
    user: req.user.id,
  });

  if (!deleted) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  res.json({
    success: true,
    data: { ok: true },
  });
});

module.exports = {
  registerDeviceSchema,
  registerDevice,
  deleteDevice,
};

