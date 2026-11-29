const mongoose = require("mongoose");
const { ORDER_STATUSES, SHOP_PREPARE_HOURS } = require("../config/platform");

const subOrderItemSnapshotSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    name: {
      ar: { type: String, required: true },
      en: { type: String },
    },
    image: {
      type: String,
      default: null,
    },
    color: {
      type: String,
      required: true,
    },
    size: {
      type: String,
      required: true,
    },
    originalUnitPrice: {
      type: Number,
    },
    unitPrice: {
      type: Number,
      required: true,
    },
    costPrice: {
      type: Number,
      required: true,
    },
    couponShare: {
      type: Number,
      default: 0,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
    },
    returnable: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const subOrderSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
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
    fulfillment: {
      type: String,
      enum: ["pickup", "delivery"],
      required: true,
    },
    items: {
      type: [subOrderItemSnapshotSchema],
      required: true,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    itemsTotal: {
      type: Number,
      required: true,
    },
    couponCode: {
      type: String,
      default: null,
    },
    discountTotal: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
    },
    returnPolicySnapshot: {
      windowDays: { type: Number },
      conditions: { type: String },
      shippingPaidBy: { type: String },
    },
    commissionSnapshot: {
      rate: { type: Number },
      exempt: { type: Boolean, default: false },
      exemptUntil: { type: Date, default: null },
    },
    commissionAmount: {
      type: Number,
      default: 0,
    },
    shopAddressSnapshot: {
      city: { type: String, required: true },
      area: { type: String },
      street: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "placed",
    },
    prepareBy: {
      type: Date,
    },
    pickupBy: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    cancelReason: {
      type: String,
      default: null,
    },
    cancelReasonCode: {
      type: String,
      default: null,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        at: { type: Date, default: Date.now },
        by: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
        reason: { type: String, default: null },
      },
    ],
  },
  { timestamps: true }
);

subOrderSchema.pre("save", function (next) {
  if (!this.prepareBy) {
    const baseDate = this.createdAt || new Date();
    this.prepareBy = new Date(
      baseDate.getTime() + SHOP_PREPARE_HOURS * 60 * 60 * 1000
    );
  }
  if (!this.statusHistory || this.statusHistory.length === 0) {
    this.statusHistory = [
      {
        status: this.status || "placed",
        at: this.createdAt || new Date(),
        by: null,
        reason: null,
      },
    ];
  }
  next();
});

subOrderSchema.index({ shop: 1, status: 1, createdAt: -1 });
subOrderSchema.index({ shop: 1, createdAt: -1 });
subOrderSchema.index({ customer: 1, createdAt: -1 });
subOrderSchema.index({ status: 1, createdAt: -1 });
subOrderSchema.index({ order: 1 });

module.exports = mongoose.model("SubOrder", subOrderSchema);
