const Shop = require("../models/Shop");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");

const requireOwnShop = asyncHandler(async (req, res, next) => {
  const shop = await Shop.findOne({ owner: req.user.id });
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  req.shop = shop;
  next();
});

module.exports = requireOwnShop;
