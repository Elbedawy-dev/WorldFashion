const Offer = require("../models/Offer");
const Coupon = require("../models/Coupon");
const CouponRedemption = require("../models/CouponRedemption");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

/**
 * Checks if an offer applies to a product at a given date/time.
 */
function isOfferActiveForProduct(offer, productId, shopId, now = new Date()) {
  if (!offer.isActive) return false;
  const offerShopId = (offer.shop?._id || offer.shop).toString();
  if (offerShopId !== shopId.toString()) return false;

  const startsAt = new Date(offer.startsAt);
  const endsAt = new Date(offer.endsAt);
  if (now < startsAt || now > endsAt) return false;

  if (offer.scope === "all") return true;
  if (offer.scope === "products") {
    return (offer.products || []).some(
      (p) => (p?._id || p).toString() === productId.toString()
    );
  }
  return false;
}

/**
 * Computes effective price synchronously if offers are provided.
 */
function getEffectivePriceSync(variant, product, now = new Date(), preloadedOffers = []) {
  const originalUnitPrice = Number(variant.price);
  if (!preloadedOffers || preloadedOffers.length === 0) {
    return { originalUnitPrice, unitPrice: originalUnitPrice };
  }

  const productId = product._id || product.id;
  const shopId = product.shop?._id || product.shop;
  if (!productId || !shopId) {
    return { originalUnitPrice, unitPrice: originalUnitPrice };
  }

  const matchingOffers = preloadedOffers.filter((o) =>
    isOfferActiveForProduct(o, productId, shopId, now)
  );

  let bestUnitPrice = originalUnitPrice;

  for (const offer of matchingOffers) {
    let discount = 0;
    if (offer.type === "percent") {
      discount = Math.round(originalUnitPrice * (offer.value / 100) * 100) / 100;
    } else if (offer.type === "fixed") {
      discount = Number(offer.value);
    }
    const candidateUnitPrice = Math.round((originalUnitPrice - discount) * 100) / 100;
    if (candidateUnitPrice < bestUnitPrice) {
      bestUnitPrice = candidateUnitPrice;
    }
  }

  if (bestUnitPrice <= 0) {
    bestUnitPrice = 0.01;
  }

  return {
    originalUnitPrice,
    unitPrice: bestUnitPrice,
  };
}

/**
 * getEffectivePrice:
 * Applies the BEST single active offer (no stacking) -> { originalUnitPrice, unitPrice }
 */
async function getEffectivePrice(variant, product, now = new Date(), preloadedOffers = null) {
  if (preloadedOffers !== null) {
    return getEffectivePriceSync(variant, product, now, preloadedOffers);
  }

  const originalUnitPrice = Number(variant.price);
  const productId = product._id || product.id;
  const shopId = product.shop?._id || product.shop;
  if (!productId || !shopId) {
    return { originalUnitPrice, unitPrice: originalUnitPrice };
  }

  const matchingOffers = await Offer.find({
    shop: shopId,
    isActive: true,
    startsAt: { $lte: now },
    endsAt: { $gte: now },
    $or: [
      { scope: "all" },
      { scope: "products", products: productId },
    ],
  });

  return getEffectivePriceSync(variant, product, now, matchingOffers);
}

/**
 * applyCoupon(shopSubtotal, coupon, user):
 * Validates active, dates, minOrder, usageLimit, perUserLimit -> discount amount (never more than the subtotal).
 * Errors: COUPON_INVALID, COUPON_EXPIRED, COUPON_MIN_ORDER, COUPON_LIMIT_REACHED, COUPON_ALREADY_USED.
 */
async function applyCoupon(shopSubtotal, coupon, user, now = new Date()) {
  if (!coupon || !coupon.isActive) {
    throw new AppError(400, CODES.COUPON_INVALID);
  }

  const startsAt = new Date(coupon.startsAt);
  const expiresAt = new Date(coupon.expiresAt);

  if (now > expiresAt) {
    throw new AppError(400, CODES.COUPON_EXPIRED);
  }
  if (now < startsAt) {
    throw new AppError(400, CODES.COUPON_INVALID);
  }

  const subtotal = Number(shopSubtotal || 0);
  const minOrder = Number(coupon.minOrder || 0);
  if (subtotal < minOrder) {
    throw new AppError(400, CODES.COUPON_MIN_ORDER);
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    throw new AppError(400, CODES.COUPON_LIMIT_REACHED);
  }

  const userId = user?._id || user?.id || user;
  if (userId && coupon.perUserLimit) {
    const redemptionCount = await CouponRedemption.countDocuments({
      coupon: coupon._id,
      user: userId,
    });
    if (redemptionCount >= coupon.perUserLimit) {
      throw new AppError(400, CODES.COUPON_ALREADY_USED);
    }
  }

  let discount = 0;
  if (coupon.type === "percent") {
    discount = Math.round(subtotal * (coupon.value / 100) * 100) / 100;
  } else if (coupon.type === "fixed") {
    discount = Number(coupon.value);
  }

  // Never more than the subtotal
  discount = Math.min(subtotal, discount);
  discount = Math.max(0, discount);
  discount = Math.round(discount * 100) / 100;

  return discount;
}

module.exports = {
  getEffectivePrice,
  getEffectivePriceSync,
  applyCoupon,
  isOfferActiveForProduct,
};
