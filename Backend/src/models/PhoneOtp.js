const mongoose = require("mongoose");
const { OTP_EXPIRY_MINUTES } = require("../config/platform");

const EGYPTIAN_MOBILE = /^01\d{9}$/;

const phoneOtpSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      validate: {
        validator: (value) => EGYPTIAN_MOBILE.test(value),
        message: "INVALID_PHONE",
      },
    },
    codeHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

phoneOtpSchema.index({ user: 1, phone: 1, createdAt: -1 });
phoneOtpSchema.index({ user: 1, createdAt: -1 });
phoneOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

module.exports = mongoose.model("PhoneOtp", phoneOtpSchema);
