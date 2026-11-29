const mongoose = require("mongoose");

const REPORT_TARGET_TYPES = [
  "shop",
  "message",
  "conversation",
  "order",
  "product",
  "review",
  "return",
];

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: REPORT_TARGET_TYPES,
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    reasonCode: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: String,
      maxlength: 500,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      index: true,
    },
    resolution: {
      type: String,
      default: null,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Report", reportSchema);
module.exports.REPORT_TARGET_TYPES = REPORT_TARGET_TYPES;
