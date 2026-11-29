const mongoose = require("mongoose");

const LEDGER_ENTRY_TYPES = [
  "COMMISSION_ACCRUED",
  "COMMISSION_REVERSED",
  "DEBT_PAYMENT",
  "ADJUSTMENT",
  "PAYOUT",
];

const ledgerEntrySchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    subOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubOrder",
      default: null,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    type: {
      type: String,
      enum: LEDGER_ENTRY_TYPES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "Amount must be an integer (piasters)",
      },
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    note: {
      type: String,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true,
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

// Unique partial index: COMMISSION_ACCRUED can exist only once per subOrder
ledgerEntrySchema.index(
  { subOrder: 1 },
  {
    name: "uniq_suborder_commission_accrued",
    unique: true,
    partialFilterExpression: {
      type: "COMMISSION_ACCRUED",
      subOrder: { $exists: true, $type: "objectId" },
    },
  }
);

// Unique partial index: COMMISSION_REVERSED per subOrder and idempotencyKey
ledgerEntrySchema.index(
  { subOrder: 1, idempotencyKey: 1 },
  {
    name: "uniq_suborder_commission_reversed",
    unique: true,
    partialFilterExpression: {
      type: "COMMISSION_REVERSED",
      subOrder: { $exists: true, $type: "objectId" },
    },
  }
);

// Fast pagination by shop or created date
ledgerEntrySchema.index({ shop: 1, createdAt: -1 });
ledgerEntrySchema.index({ createdAt: -1 });

// APPEND-ONLY: block update and delete operations
const blockMutation = function (next) {
  next(
    new Error(
      "LedgerEntry is append-only. Updates and deletions are strictly forbidden."
    )
  );
};

ledgerEntrySchema.pre("updateOne", blockMutation);
ledgerEntrySchema.pre("updateMany", blockMutation);
ledgerEntrySchema.pre("findOneAndUpdate", blockMutation);
ledgerEntrySchema.pre("deleteOne", blockMutation);
ledgerEntrySchema.pre("deleteMany", blockMutation);
ledgerEntrySchema.pre("findOneAndDelete", blockMutation);
ledgerEntrySchema.pre("findByIdAndUpdate", blockMutation);
ledgerEntrySchema.pre("findByIdAndDelete", blockMutation);

module.exports = mongoose.model("LedgerEntry", ledgerEntrySchema);
module.exports.LEDGER_ENTRY_TYPES = LEDGER_ENTRY_TYPES;
