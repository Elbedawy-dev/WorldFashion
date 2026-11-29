const crypto = require("crypto");
const mongoose = require("mongoose");
const {
  DEFAULT_COMMISSION_RATE,
  DEFAULT_CREDIT_LIMIT,
  DEFAULT_RETURN_WINDOW_DAYS,
  MIN_RETURN_WINDOW_DAYS,
} = require("../config/platform");

const EGYPTIAN_MOBILE = /^01\d{9}$/;
const SHOP_SLUG_REGEX = /^[a-z0-9-]{3,40}$/;
const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function generateShopSlug() {
  return `shop-${crypto.randomBytes(4).toString("hex")}`;
}

const workingHourSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    open: {
      type: String,
      trim: true,
      validate: {
        validator: (v) => v === undefined || v === null || v === "" || TIME_HH_MM_REGEX.test(v),
        message: "INVALID_FORMAT",
      },
    },
    close: {
      type: String,
      trim: true,
      validate: {
        validator: (v) => v === undefined || v === null || v === "" || TIME_HH_MM_REGEX.test(v),
        message: "INVALID_FORMAT",
      },
    },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const shopSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      default: generateShopSlug,
      validate: {
        validator: (value) => SHOP_SLUG_REGEX.test(value),
        message: "INVALID_FORMAT",
      },
    },
    name: {
      ar: { type: String, required: true, trim: true },
      en: { type: String, trim: true },
    },
    description: {
      ar: { type: String, trim: true },
      en: { type: String, trim: true },
    },
    phone: {
      type: String,
      required: true,
      validate: {
        validator: (value) => EGYPTIAN_MOBILE.test(value),
        message: "INVALID_PHONE",
      },
    },
    phoneVerifiedAt: {
      type: Date,
      default: null,
    },
    address: {
      city: { type: String, required: true, trim: true },
      area: { type: String, trim: true },
      street: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended", "closed"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
    },
    statusUpdatedAt: {
      type: Date,
    },
    statusUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    commission: {
      rate: { type: Number, default: DEFAULT_COMMISSION_RATE },
      exempt: { type: Boolean, default: false },
      exemptUntil: { type: Date, default: null },
      exemptReason: { type: String, default: null },
    },
    creditLimit: {
      type: Number,
      default: DEFAULT_CREDIT_LIMIT,
    },
    debtBalance: {
      type: Number,
      default: 0,
    },
    payableBalance: {
      type: Number,
      default: 0,
    },
    creditAlerts: {
      sent70: { type: Boolean, default: false },
      sent90: { type: Boolean, default: false },
    },
    returns: {
      windowDays: {
        type: Number,
        default: DEFAULT_RETURN_WINDOW_DAYS,
        min: MIN_RETURN_WINDOW_DAYS,
      },
      conditions: { type: String },
      shippingPaidBy: {
        type: String,
        enum: ["shop", "customer"],
        default: "shop",
      },
    },
    images: {
      logo: {
        url: { type: String },
        publicId: { type: String },
      },
      cover: {
        url: { type: String },
        publicId: { type: String },
      },
      gallery: [
        {
          _id: false,
          url: { type: String, required: true },
          publicId: { type: String, required: true },
        },
      ],
    },
    delivery: {
      enabled: { type: Boolean, default: false },
      fee: { type: Number, min: 0, default: 0 },
      notes: { type: String, maxlength: 200, trim: true },
    },
    workingHours: {
      type: [workingHourSchema],
      default: [],
    },
    followersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

shopSchema.pre("validate", function ensureSlug(next) {
  if (!this.slug) {
    this.slug = generateShopSlug();
  }
  next();
});

shopSchema.index({ status: 1, createdAt: -1 });
shopSchema.index({ status: 1, ratingAvg: -1, createdAt: -1 });
shopSchema.index({ status: 1, "address.city": 1 });

function formatOwner(owner) {
  if (!owner) {
    return owner;
  }
  if (typeof owner === "object" && owner._id) {
    const formatted = { id: owner._id };
    if (owner.name !== undefined) formatted.name = owner.name;
    if (owner.email !== undefined) formatted.email = owner.email;
    if (owner.phone !== undefined) formatted.phone = owner.phone;
    return formatted;
  }
  return owner;
}

shopSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    slug: this.slug || null,
    owner: formatOwner(this.owner),
    name: this.name,
    description: this.description,
    phone: this.phone,
    phoneVerifiedAt: this.phoneVerifiedAt || null,
    address: this.address,
    images: this.images || { logo: null, cover: null, gallery: [] },
    delivery: this.delivery || { enabled: false, fee: 0 },
    workingHours: this.workingHours || [],
    followersCount: Number(this.followersCount || 0),
    status: this.status,
    rejectionReason: this.rejectionReason,
    statusUpdatedAt: this.statusUpdatedAt,
    statusUpdatedBy: this.statusUpdatedBy,
    commission: this.commission,
    creditLimit: this.creditLimit,
    returns: this.returns,
    ratingAvg: this.ratingAvg || 0,
    ratingCount: this.ratingCount || 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model("Shop", shopSchema);
module.exports.SHOP_SLUG_REGEX = SHOP_SLUG_REGEX;
module.exports.TIME_HH_MM_REGEX = TIME_HH_MM_REGEX;
module.exports.generateShopSlug = generateShopSlug;
