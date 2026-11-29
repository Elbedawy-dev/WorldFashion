const { z } = require("zod");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const {
  MAX_QTY_PER_ITEM,
  MAX_CART_ITEMS,
} = require("../config/platform");
const { assertObjectId } = require("../utils/objectId");
const { buildCartView } = require("../services/cart.service");
const { applyCoupon } = require("../services/pricing.service");

const addItemSchema = z
  .object({
    productId: z.string().trim().min(1),
    variantId: z.string().trim().min(1),
    qty: z.number().int().positive().max(MAX_QTY_PER_ITEM),
  })
  .strict();

const updateItemSchema = z
  .object({
    qty: z.number().int().positive().max(MAX_QTY_PER_ITEM),
  })
  .strict();

const getCart = asyncHandler(async (req, res) => {
  const cartView = await buildCartView(req.user.id);
  res.json({
    success: true,
    data: cartView,
  });
});

const addItem = asyncHandler(async (req, res) => {
  const { productId, variantId, qty } = req.body;
  assertObjectId(productId);
  assertObjectId(variantId);

  const product = await Product.findById(productId).populate("shop");
  if (
    !product ||
    product.status !== "published" ||
    !product.shop ||
    product.shop.status !== "approved"
  ) {
    throw new AppError(409, CODES.PRODUCT_NOT_AVAILABLE);
  }

  const variant = product.variants ? product.variants.id(variantId) : null;
  if (!variant) {
    throw new AppError(404, CODES.VARIANT_NOT_FOUND);
  }

  const shopOwnerId = product.shop.owner?._id || product.shop.owner;
  if (shopOwnerId && shopOwnerId.toString() === req.user.id.toString()) {
    throw new AppError(403, CODES.CANNOT_BUY_OWN_PRODUCT);
  }

  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    cart = await Cart.create({ user: req.user.id, items: [] });
  }

  const existingItem = cart.items.find(
    (item) =>
      item.product.toString() === productId &&
      item.variantId.toString() === variantId
  );

  let resultingQty = qty;
  if (existingItem) {
    resultingQty = existingItem.qty + qty;
    if (resultingQty > MAX_QTY_PER_ITEM) {
      throw new AppError(400, CODES.QTY_LIMIT_EXCEEDED);
    }
  } else {
    if (cart.items.length >= MAX_CART_ITEMS) {
      throw new AppError(400, CODES.CART_FULL);
    }
  }

  if (variant.stock < resultingQty) {
    throw new AppError(409, CODES.INSUFFICIENT_STOCK);
  }

  if (existingItem) {
    existingItem.qty = resultingQty;
  } else {
    cart.items.push({
      product: product._id,
      variantId: variant._id,
      qty,
    });
  }

  await cart.save();

  const cartView = await buildCartView(req.user.id);
  res.json({
    success: true,
    data: cartView,
  });
});

const updateItem = asyncHandler(async (req, res) => {
  assertObjectId(req.params.itemId);

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    throw new AppError(404, CODES.CART_ITEM_NOT_FOUND);
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new AppError(404, CODES.CART_ITEM_NOT_FOUND);
  }

  const product = await Product.findById(item.product).populate("shop");
  if (
    !product ||
    product.status !== "published" ||
    !product.shop ||
    product.shop.status !== "approved"
  ) {
    throw new AppError(409, CODES.PRODUCT_NOT_AVAILABLE);
  }

  const variant = product.variants ? product.variants.id(item.variantId) : null;
  if (!variant) {
    throw new AppError(404, CODES.VARIANT_NOT_FOUND);
  }

  if (variant.stock < req.body.qty) {
    throw new AppError(409, CODES.INSUFFICIENT_STOCK);
  }

  item.qty = req.body.qty;
  await cart.save();

  const cartView = await buildCartView(req.user.id);
  res.json({
    success: true,
    data: cartView,
  });
});

const removeItem = asyncHandler(async (req, res) => {
  assertObjectId(req.params.itemId);

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    throw new AppError(404, CODES.CART_ITEM_NOT_FOUND);
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new AppError(404, CODES.CART_ITEM_NOT_FOUND);
  }

  cart.items.pull(req.params.itemId);
  await cart.save();

  const cartView = await buildCartView(req.user.id);
  res.json({
    success: true,
    data: cartView,
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (cart) {
    cart.items = [];
    await cart.save();
  }

  const cartView = await buildCartView(req.user.id);
  res.json({
    success: true,
    data: cartView,
  });
});

const validateCouponSchema = z
  .object({
    shopId: z.string().trim().min(1),
    code: z.string().trim().min(1),
  })
  .strict();

const validateCoupon = asyncHandler(async (req, res) => {
  const { shopId, code } = req.body;
  assertObjectId(shopId);

  const cartView = await buildCartView(req.user.id);
  const shopGroup = cartView.groups.find(
    (g) => g.shop.id.toString() === shopId.toString()
  );

  if (!shopGroup || !shopGroup.items.length) {
    throw new AppError(400, CODES.SHOP_NOT_IN_CART);
  }

  const shopSubtotal = shopGroup.shopSubtotal;

  const coupon = await Coupon.findOne({
    shop: shopId,
    code: code.trim().toUpperCase(),
  });

  if (!coupon) {
    throw new AppError(404, CODES.COUPON_NOT_FOUND);
  }

  const discount = await applyCoupon(shopSubtotal, coupon, req.user);

  res.json({
    success: true,
    data: {
      shopId,
      code: coupon.code,
      discount,
      shopSubtotal,
      discountedSubtotal: Math.max(
        0,
        Math.round((shopSubtotal - discount) * 100) / 100
      ),
    },
  });
});

module.exports = {
  addItemSchema,
  updateItemSchema,
  validateCouponSchema,
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  validateCoupon,
};
