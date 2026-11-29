const mongoose = require("mongoose");
const { PRODUCT_TYPES, AUDIENCES, FIT_NOTES, PRODUCT_STATUSES } = require("../config/measurements");
const { CATEGORY_SLUGS } = require("../config/categories");

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, required: true, min: 0 },
    measurements: { type: mongoose.Schema.Types.Mixed, default: {} },
    sku: { type: String, trim: true },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    name: {
      ar: { type: String, required: true, trim: true },
      en: { type: String, trim: true },
    },
    description: {
      ar: { type: String, trim: true },
      en: { type: String, trim: true },
    },
    productType: {
      type: String,
      enum: PRODUCT_TYPES,
      required: true,
    },
    category: {
      type: String,
      enum: CATEGORY_SLUGS,
      required: function isCategoryRequired() {
        return this.isNew;
      },
      index: true,
    },
    audience: {
      type: String,
      enum: AUDIENCES,
      required: true,
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (value) => Array.isArray(value) && value.length <= 8,
        message: "VALIDATION_ERROR",
      },
    },
    variants: {
      type: [variantSchema],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length >= 1,
        message: "VALIDATION_ERROR",
      },
    },
    fitNote: {
      type: String,
      enum: FIT_NOTES,
    },
    modelInfo: {
      height: { type: Number },
      size: { type: String, trim: true },
    },
    returnable: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: "draft",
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

productSchema.index({ shop: 1, status: 1 });
productSchema.index({ shop: 1, status: 1, createdAt: -1 });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, createdAt: -1 });
productSchema.index(
  {
    "name.ar": "text",
    "name.en": "text",
    "description.ar": "text",
    "description.en": "text",
  },
  { default_language: "none", name: "product_text_search" }
);

module.exports = mongoose.model("Product", productSchema);
