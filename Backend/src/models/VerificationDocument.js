const mongoose = require("mongoose");
const {
  TERMS_VERSION,
  DOCUMENT_RETENTION_YEARS,
} = require("../config/platform");

const storageSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
  },
  { _id: false }
);

const consentSchema = new mongoose.Schema(
  {
    termsVersion: { type: String, required: true, default: TERMS_VERSION },
    acceptedAt: { type: Date, required: true },
    ip: { type: String, required: true },
  },
  { _id: false }
);

const verificationDocumentSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["commercial_register", "tax_card", "shop_photo"],
      required: true,
    },
    storage: {
      type: storageSchema,
      required: true,
      select: false,
    },
    originalMime: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    consent: {
      type: consentSchema,
      required: true,
    },
    isCurrent: {
      type: Boolean,
      default: true,
    },
    retainUntil: {
      type: Date,
    },
  },
  { timestamps: true }
);

verificationDocumentSchema.pre("save", function (next) {
  if (!this.retainUntil) {
    const baseDate = this.createdAt || new Date();
    const retain = new Date(baseDate.getTime());
    retain.setFullYear(retain.getFullYear() + DOCUMENT_RETENTION_YEARS);
    this.retainUntil = retain;
  }
  next();
});

verificationDocumentSchema.methods.toMetadataJSON = function () {
  return {
    id: this._id,
    shop: this.shop,
    uploadedBy: this.uploadedBy,
    type: this.type,
    originalMime: this.originalMime,
    originalName: this.originalName,
    size: this.size,
    consent: this.consent,
    isCurrent: this.isCurrent,
    retainUntil: this.retainUntil,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model(
  "VerificationDocument",
  verificationDocumentSchema
);
