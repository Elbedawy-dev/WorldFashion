const mongoose = require("mongoose");

const shopFollowSchema = new mongoose.Schema(
  {
    user: {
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
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

shopFollowSchema.index({ user: 1, shop: 1 }, { unique: true });
shopFollowSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("ShopFollow", shopFollowSchema);
