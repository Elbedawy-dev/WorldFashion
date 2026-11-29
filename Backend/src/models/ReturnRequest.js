const mongoose = require("mongoose");

const RETURN_REASON_CODES = [
  "WRONG_SIZE",
  "DEFECTIVE",
  "NOT_AS_DESCRIBED",
  "CHANGED_MIND",
  "OTHER",
];

const RETURN_STATUSES = [
  "requested",
  "approved",
  "rejected",
  "received",
  "refunded",
];

const returnItemSchema = new mongoose.Schema(
  {
    itemIndex: {
      type: Number,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    reasonCode: {
      type: String,
      enum: RETURN_REASON_CODES,
      required: true,
    },
  },
  { _id: true }
);

const returnStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: RETURN_STATUSES,
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reason: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    subOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubOrder",
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    items: {
      type: [returnItemSchema],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "VALIDATION_ERROR",
      },
    },
    reasonCode: {
      type: String,
      enum: RETURN_REASON_CODES,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: RETURN_STATUSES,
      default: "requested",
      index: true,
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    statusHistory: {
      type: [returnStatusHistorySchema],
      default: [],
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    restock: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

returnRequestSchema.index({ customer: 1, createdAt: -1 });
returnRequestSchema.index({ shop: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("ReturnRequest", returnRequestSchema);
module.exports.RETURN_REASON_CODES = RETURN_REASON_CODES;
module.exports.RETURN_STATUSES = RETURN_STATUSES;
