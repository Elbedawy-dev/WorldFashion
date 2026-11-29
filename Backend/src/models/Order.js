const mongoose = require("mongoose");
const crypto = require("crypto");
const { PAYMENT_METHODS } = require("../config/platform");

const EGYPTIAN_MOBILE = /^01\d{9}$/;

function generateOrderNumber() {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(4).toString("hex").slice(0, 5).toUpperCase();
  return `WF-${yy}${mm}${dd}-${rand}`;
}

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => EGYPTIAN_MOBILE.test(value),
        message: "INVALID_PHONE",
      },
    },
  },
  { _id: false }
);

const deliveryAddressSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true },
    area: { type: String, trim: true },
    street: { type: String, required: true, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const orderTotalsSchema = new mongoose.Schema(
  {
    itemsTotal: { type: Number, required: true, min: 0 },
    deliveryTotal: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      default: generateOrderNumber,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["not_required", "pending", "paid", "failed", "refunded"],
      default: "not_required",
      index: true,
    },
    paymentRef: {
      type: String,
      default: null,
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    paymentExpiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    contact: {
      type: contactSchema,
      required: true,
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      default: null,
    },
    subOrders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubOrder",
      },
    ],
    totals: {
      type: orderTotalsSchema,
      required: true,
    },
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
module.exports.generateOrderNumber = generateOrderNumber;
