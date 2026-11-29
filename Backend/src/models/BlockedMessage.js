const mongoose = require("mongoose");

const blockedMessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    reasonCode: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

blockedMessageSchema.index({ conversation: 1, sender: 1, createdAt: -1 });

module.exports = mongoose.model("BlockedMessage", blockedMessageSchema);
