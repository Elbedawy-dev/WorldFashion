const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const EGYPTIAN_MOBILE = /^01\d{9}$/;

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 50 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    area: { type: String, trim: true, maxlength: 100, default: "" },
    street: { type: String, required: true, trim: true, maxlength: 200 },
    notes: { type: String, trim: true, maxlength: 300, default: "" },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: (value) =>
          value === undefined || value === null || value === "" || EGYPTIAN_MOBILE.test(value),
        message: "INVALID_PHONE",
      },
    },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      validate: {
        validator: (value) => EGYPTIAN_MOBILE.test(value),
        message: "INVALID_PHONE",
      },
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["customer", "merchant", "admin", "support"],
      default: "customer",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    noShowCount: {
      type: Number,
      default: 0,
    },
    addresses: {
      type: [addressSchema],
      default: [],
    },
    refreshTokens: {
      type: [refreshTokenSchema],
      default: [],
      select: false,
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model("User", userSchema);
