const { z } = require("zod");
const PhoneOtp = require("../models/PhoneOtp");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const {
  OTP_EXPIRY_MINUTES,
  OTP_COOLDOWN_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RATE_LIMIT_PER_HOUR,
} = require("../config/platform");
const {
  getOtpProvider,
  generateOtpCode,
  hashOtpCode,
  verifyOtpCode,
} = require("../services/otp");

const verifyPhoneOtpSchema = z
  .object({
    code: z.string().trim().min(1).max(16),
  })
  .strict();

const sendShopPhoneOtp = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const phone = req.shop.phone;
  const now = Date.now();

  const latest = await PhoneOtp.findOne({ user: userId, phone }).sort({
    createdAt: -1,
  });

  if (latest) {
    const elapsedMs = now - latest.createdAt.getTime();
    const cooldownMs = OTP_COOLDOWN_SECONDS * 1000;
    if (elapsedMs < cooldownMs) {
      const retryAfterSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new AppError(429, CODES.OTP_COOLDOWN, [{ retryAfterSeconds }]);
    }
  }

  const oneHourAgo = new Date(now - 60 * 60 * 1000);
  const sentLastHour = await PhoneOtp.countDocuments({
    user: userId,
    createdAt: { $gte: oneHourAgo },
  });

  if (sentLastHour >= OTP_RATE_LIMIT_PER_HOUR) {
    throw new AppError(429, CODES.TOO_MANY_REQUESTS);
  }

  const code = generateOtpCode();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(now + OTP_EXPIRY_MINUTES * 60 * 1000);

  const otpDoc = await PhoneOtp.create({
    user: userId,
    phone,
    codeHash,
    expiresAt,
  });

  const provider = getOtpProvider();
  try {
    await provider.sendOtp({
      phone,
      code,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      context: {
        userId: String(userId),
        shopId: String(req.shop._id),
      },
    });
  } catch (err) {
    await PhoneOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
    throw err;
  }

  res.json({
    success: true,
    data: {
      phone,
      expiresAt,
      cooldownSeconds: OTP_COOLDOWN_SECONDS,
    },
  });
});

const verifyShopPhoneOtp = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const phone = req.shop.phone;
  const { code } = req.body;
  const now = new Date();

  const otp = await PhoneOtp.findOne({
    user: userId,
    phone,
    usedAt: null,
  }).sort({ createdAt: -1 });

  if (!otp || otp.expiresAt <= now) {
    throw new AppError(400, CODES.OTP_EXPIRED);
  }

  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(429, CODES.OTP_MAX_ATTEMPTS);
  }

  if (!verifyOtpCode(code, otp.codeHash)) {
    const updated = await PhoneOtp.findByIdAndUpdate(
      otp._id,
      { $inc: { attempts: 1 } },
      { new: true }
    );
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - (updated?.attempts || otp.attempts + 1));
    throw new AppError(400, CODES.OTP_INVALID, [
      { attemptsRemaining: remaining },
    ]);
  }

  const consumed = await PhoneOtp.findOneAndUpdate(
    {
      _id: otp._id,
      usedAt: null,
      expiresAt: { $gt: now },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    },
    { $set: { usedAt: now } },
    { new: true }
  );

  if (!consumed) {
    throw new AppError(400, CODES.OTP_EXPIRED);
  }

  req.shop.phoneVerifiedAt = now;
  await req.shop.save();

  res.json({
    success: true,
    data: {
      phoneVerifiedAt: req.shop.phoneVerifiedAt,
      shop: req.shop.toPublicJSON(),
    },
  });
});

module.exports = {
  verifyPhoneOtpSchema,
  sendShopPhoneOtp,
  verifyShopPhoneOtp,
};
