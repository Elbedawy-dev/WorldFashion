const mongoose = require("mongoose");

const VIOLATION_TYPES = [
  "SHOP_TIMEOUT",
  "SHOP_CANCELLED_ORDER",
  "CHAT_FILTER",
  "ADMIN_MANUAL",
];

const violationSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: VIOLATION_TYPES,
      required: true,
    },
    points: {
      type: Number,
      default: 1,
      min: 1,
    },
    subOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubOrder",
      default: null,
    },
    note: {
      type: String,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

violationSchema.index({ shop: 1, createdAt: -1 });

module.exports = mongoose.model("Violation", violationSchema);
module.exports.VIOLATION_TYPES = VIOLATION_TYPES;
