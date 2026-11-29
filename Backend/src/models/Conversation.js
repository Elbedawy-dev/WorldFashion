const mongoose = require("mongoose");

const conversationContextSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["product", "order", "general"],
      default: "general",
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    subOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubOrder",
      default: null,
    },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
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
    context: {
      type: conversationContextSchema,
      default: () => ({ type: "general", product: null, subOrder: null }),
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring one conversation per context between a customer and a shop
conversationSchema.index(
  {
    customer: 1,
    shop: 1,
    "context.type": 1,
    "context.product": 1,
    "context.subOrder": 1,
  },
  { unique: true }
);

conversationSchema.index({ customer: 1, lastMessageAt: -1 });
conversationSchema.index({ shop: 1, lastMessageAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);
