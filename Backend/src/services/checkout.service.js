const mongoose = require("mongoose");
const Order = require("../models/Order");
const SubOrder = require("../models/SubOrder");
const Shop = require("../models/Shop");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Offer = require("../models/Offer");
const Coupon = require("../models/Coupon");
const CouponRedemption = require("../models/CouponRedemption");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const { DEFAULT_CREDIT_LIMIT, SHOP_PREPARE_HOURS, PAYMENT_EXPIRY_MINUTES } = require("../config/platform");
const { toPiasters, fromPiasters } = require("../utils/money");
const { buildCartView } = require("./cart.service");
const { getEffectivePrice, applyCoupon } = require("./pricing.service");
const { getProvider } = require("./payment");

async function processCheckout({
  userId,
  idempotencyKey,
  paymentMethod,
  contact,
  deliveryAddress,
  shops,
  coupons = [],
}) {
  const trimmedKey = idempotencyKey.trim();

  // 1. Check existing order by customer + idempotencyKey
  const existingOrder = await Order.findOne({
    customer: userId,
    idempotencyKey: trimmedKey,
  }).populate({
    path: "subOrders",
    populate: { path: "shop" },
  });

  if (existingOrder) {
    return { isExisting: true, order: existingOrder };
  }

  // 2. Validate payment provider exists
  const provider = getProvider(paymentMethod);

  // 3. Get live cart view
  const cartView = await buildCartView(userId);
  const cartGroupsByShop = new Map(
    cartView.groups.map((group) => [group.shop.id.toString(), group])
  );

  const listedShopIds = shops.map((s) => s.shopId.toString());
  const hasDelivery = shops.some((s) => s.fulfillment === "delivery");

  if (hasDelivery && (!deliveryAddress || !deliveryAddress.city || !deliveryAddress.street)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "deliveryAddress", code: CODES.REQUIRED },
    ]);
  }

  // Check each listed shop has items in cart and items are status OK
  for (const shopEntry of shops) {
    const shopGroup = cartGroupsByShop.get(shopEntry.shopId.toString());
    if (!shopGroup || !shopGroup.items.length) {
      throw new AppError(400, CODES.SHOP_NOT_IN_CART);
    }

    const problemItems = shopGroup.items.filter((it) => it.status !== "OK");
    if (problemItems.length > 0) {
      throw new AppError(
        409,
        CODES.CART_HAS_ISSUES,
        problemItems.map((it) => ({
          itemId: it.itemId,
          status: it.status,
        }))
      );
    }
  }

  // 4. Fetch live Shop documents from DB
  const shopDocs = await Shop.find({ _id: { $in: listedShopIds } });
  const shopMap = new Map(shopDocs.map((s) => [s._id.toString(), s]));

  for (const shopEntry of shops) {
    const shopDoc = shopMap.get(shopEntry.shopId.toString());
    if (!shopDoc || shopDoc.status !== "approved") {
      throw new AppError(409, CODES.PRODUCT_NOT_AVAILABLE);
    }

    // Credit-limit check applies ONLY to cash on delivery (cod)
    if (paymentMethod === "cod") {
      const limitPiasters = toPiasters(
        shopDoc.creditLimit || DEFAULT_CREDIT_LIMIT
      );
      if ((shopDoc.debtBalance || 0) >= limitPiasters) {
        throw new AppError(409, CODES.SHOP_CREDIT_LIMIT_REACHED, {
          shopId: shopDoc._id.toString(),
        });
      }
    }

    if (shopEntry.fulfillment === "delivery" && !shopDoc.delivery?.enabled) {
      throw new AppError(409, CODES.DELIVERY_NOT_AVAILABLE);
    }
  }

  // 5. Fetch fresh live Product documents for all items to be purchased
  const itemsToBuy = [];
  for (const shopEntry of shops) {
    const shopGroup = cartGroupsByShop.get(shopEntry.shopId.toString());
    for (const it of shopGroup.items) {
      itemsToBuy.push({
        shopId: shopEntry.shopId.toString(),
        itemId: it.itemId,
        productId: it.productId,
        variantId: it.variantId,
        qty: it.qty,
      });
    }
  }

  const productIds = [...new Set(itemsToBuy.map((it) => it.productId))];
  const freshProducts = await Product.find({ _id: { $in: productIds } });
  const freshProductMap = new Map(
    freshProducts.map((p) => [p._id.toString(), p])
  );

  // Group items by shop and prepare live snapshot data
  const itemsByShop = new Map();
  for (const item of itemsToBuy) {
    const product = freshProductMap.get(item.productId);
    if (!product || product.status !== "published") {
      throw new AppError(409, CODES.PRODUCT_NOT_AVAILABLE);
    }
    const variant = product.variants ? product.variants.id(item.variantId) : null;
    if (!variant) {
      throw new AppError(404, CODES.VARIANT_NOT_FOUND);
    }

    if (!itemsByShop.has(item.shopId)) {
      itemsByShop.set(item.shopId, []);
    }
    itemsByShop.get(item.shopId).push({
      itemId: item.itemId,
      product,
      variant,
      qty: item.qty,
    });
  }

  // 6. Stock check / Atomic stock decrement
  const isOnline = paymentMethod === "online";
  const decremented = [];

  if (isOnline) {
    // For online: stock check happens, but DO NOT decrement yet
    for (const item of itemsToBuy) {
      const product = freshProductMap.get(item.productId);
      const variant = product ? product.variants.id(item.variantId) : null;
      if (!variant || variant.stock < item.qty) {
        throw new AppError(409, CODES.INSUFFICIENT_STOCK, [
          {
            productId: item.productId,
            variantId: item.variantId,
            itemId: item.itemId,
          },
        ]);
      }
    }
  } else {
    // For COD: Atomic stock decrement right away
    for (const item of itemsToBuy) {
      const result = await Product.updateOne(
        {
          _id: item.productId,
          variants: {
            $elemMatch: {
              _id: item.variantId,
              stock: { $gte: item.qty },
            },
          },
        },
        {
          $inc: { "variants.$.stock": -item.qty },
        }
      );

      if (result.modifiedCount !== 1) {
        // Rollback all decrements done so far
        for (const d of decremented) {
          await Product.updateOne(
            { _id: d.productId, "variants._id": d.variantId },
            { $inc: { "variants.$.stock": d.qty } }
          ).catch(console.error);
        }

        throw new AppError(409, CODES.INSUFFICIENT_STOCK, [
          {
            productId: item.productId,
            variantId: item.variantId,
            itemId: item.itemId,
          },
        ]);
      }

      decremented.push({
        productId: item.productId,
        variantId: item.variantId,
        qty: item.qty,
      });
    }
  }

  // 7. Create SubOrders, Order, and link them
  const appliedCoupons = [];
  const createdRedemptions = [];

  try {
    const orderId = new mongoose.Types.ObjectId();
    const createdSubOrders = [];

    const now = new Date();
    const activeOffers = await Offer.find({
      shop: { $in: listedShopIds },
      isActive: true,
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    });

    const couponsByShop = new Map(
      (coupons || []).map((c) => [c.shopId.toString(), c.code.trim().toUpperCase()])
    );

    const subOrderStatus = isOnline ? "awaiting_payment" : "placed";
    const prepareByDate = isOnline
      ? null
      : new Date(now.getTime() + SHOP_PREPARE_HOURS * 60 * 60 * 1000);

    for (const shopEntry of shops) {
      const shopDoc = shopMap.get(shopEntry.shopId.toString());
      const shopItems = itemsByShop.get(shopEntry.shopId.toString()) || [];

      // 1. Calculate effective prices for all items in this shop
      const lineCalculations = [];
      let shopItemsBasePiasters = 0;

      for (const it of shopItems) {
        const effective = await getEffectivePrice(
          it.variant,
          it.product,
          now,
          activeOffers
        );
        const originalUnitPricePiasters = toPiasters(effective.originalUnitPrice);
        const unitPricePiasters = toPiasters(effective.unitPrice);
        const lineBasePiasters = unitPricePiasters * it.qty;
        shopItemsBasePiasters += lineBasePiasters;

        lineCalculations.push({
          it,
          originalUnitPricePiasters,
          unitPricePiasters,
          lineBasePiasters,
        });
      }

      // 2. Validate and compute coupon discount if coupon provided for this shop
      const couponCode = couponsByShop.get(shopEntry.shopId.toString());
      let couponDoc = null;
      let discountPiasters = 0;

      if (couponCode) {
        couponDoc = await Coupon.findOne({
          shop: shopDoc._id,
          code: couponCode,
        });
        if (!couponDoc) {
          throw new AppError(404, CODES.COUPON_NOT_FOUND);
        }

        const shopSubtotalEgp = fromPiasters(shopItemsBasePiasters);
        const discountEgp = await applyCoupon(shopSubtotalEgp, couponDoc, userId, now);
        discountPiasters = Math.min(shopItemsBasePiasters, toPiasters(discountEgp));

        // Atomic coupon usage increment
        const couponResult = await Coupon.updateOne(
          {
            _id: couponDoc._id,
            $or: [
              { usageLimit: null },
              { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
            ],
          },
          { $inc: { usedCount: 1 } }
        );

        if (couponResult.modifiedCount !== 1) {
          throw new AppError(409, CODES.COUPON_LIMIT_REACHED);
        }

        appliedCoupons.push(couponDoc);
      }

      // 3. Proportionally allocate coupon discount across sub-order lines (integer piasters, last line absorbs remainder)
      let remainingDiscount = discountPiasters;
      const itemSnapshots = [];

      for (let i = 0; i < lineCalculations.length; i++) {
        const calc = lineCalculations[i];
        let lineCouponShare = 0;

        if (discountPiasters > 0 && shopItemsBasePiasters > 0) {
          if (i === lineCalculations.length - 1) {
            lineCouponShare = remainingDiscount;
          } else {
            lineCouponShare = Math.round(
              discountPiasters * (calc.lineBasePiasters / shopItemsBasePiasters)
            );
            lineCouponShare = Math.min(
              lineCouponShare,
              remainingDiscount,
              calc.lineBasePiasters
            );
            remainingDiscount -= lineCouponShare;
          }
        }

        const lineTotalPiasters = calc.lineBasePiasters - lineCouponShare;

        itemSnapshots.push({
          product: calc.it.product._id,
          variantId: calc.it.variant._id,
          name: {
            ar: calc.it.product.name.ar,
            en: calc.it.product.name.en,
          },
          image:
            calc.it.product.images && calc.it.product.images.length > 0
              ? calc.it.product.images[0]
              : null,
          color: calc.it.variant.color,
          size: calc.it.variant.size,
          originalUnitPrice: calc.originalUnitPricePiasters,
          unitPrice: calc.unitPricePiasters,
          couponShare: lineCouponShare,
          costPrice: toPiasters(calc.it.variant.costPrice),
          qty: calc.it.qty,
          lineTotal: lineTotalPiasters,
          returnable: Boolean(calc.it.product.returnable),
        });
      }

      const itemsTotalPiasters = itemSnapshots.reduce(
        (sum, item) => sum + item.lineTotal,
        0
      );

      const deliveryFeePiasters =
        shopEntry.fulfillment === "delivery"
          ? toPiasters(shopDoc.delivery?.fee || 0)
          : 0;

      const subOrderTotal = itemsTotalPiasters + deliveryFeePiasters;

      const subOrder = await SubOrder.create({
        order: orderId,
        customer: userId,
        shop: shopDoc._id,
        fulfillment: shopEntry.fulfillment,
        items: itemSnapshots,
        couponCode: couponDoc ? couponDoc.code : null,
        discountTotal: discountPiasters,
        deliveryFee: deliveryFeePiasters,
        itemsTotal: itemsTotalPiasters,
        total: subOrderTotal,
        returnPolicySnapshot: {
          windowDays: shopDoc.returns?.windowDays,
          conditions: shopDoc.returns?.conditions,
          shippingPaidBy: shopDoc.returns?.shippingPaidBy,
        },
        commissionSnapshot: {
          rate: shopDoc.commission?.rate,
          exempt: Boolean(shopDoc.commission?.exempt),
          exemptUntil: shopDoc.commission?.exemptUntil || null,
        },
        shopAddressSnapshot: {
          city: shopDoc.address.city,
          area: shopDoc.address.area,
          street: shopDoc.address.street,
        },
        status: subOrderStatus,
        prepareBy: prepareByDate,
      });

      if (couponDoc) {
        const redemption = await CouponRedemption.create({
          coupon: couponDoc._id,
          user: userId,
          subOrder: subOrder._id,
        });
        createdRedemptions.push(redemption);
      }

      createdSubOrders.push(subOrder);
    }

    const itemsTotalAll = createdSubOrders.reduce(
      (sum, s) => sum + s.itemsTotal,
      0
    );
    const deliveryTotalAll = createdSubOrders.reduce(
      (sum, s) => sum + s.deliveryFee,
      0
    );
    const grandTotalAll = itemsTotalAll + deliveryTotalAll;

    const paymentExpiresAt = isOnline
      ? new Date(now.getTime() + PAYMENT_EXPIRY_MINUTES * 60 * 1000)
      : null;

    const order = await Order.create({
      _id: orderId,
      customer: userId,
      idempotencyKey: trimmedKey,
      paymentMethod,
      paymentStatus: isOnline ? "pending" : "not_required",
      paymentExpiresAt,
      contact,
      deliveryAddress: hasDelivery ? deliveryAddress : null,
      subOrders: createdSubOrders.map((s) => s._id),
      totals: {
        itemsTotal: itemsTotalAll,
        deliveryTotal: deliveryTotalAll,
        grandTotal: grandTotalAll,
      },
    });

    // Populate subOrders on order so payment provider has full data
    order.subOrders = createdSubOrders;

    // 8. Initiate payment provider
    const paymentResult = await provider.initiate(order);
    if (paymentResult?.paymentRef) {
      order.paymentRef = String(paymentResult.paymentRef);
      await Order.updateOne({ _id: order._id }, { $set: { paymentRef: order.paymentRef } });
    }

    // 9. Remove purchased items from cart ONLY for COD (for online, removed on payment success)
    if (!isOnline) {
      const purchasedItemIds = new Set(
        itemsToBuy.map((it) => it.itemId.toString())
      );
      const cart = await Cart.findOne({ user: userId });
      if (cart) {
        cart.items = cart.items.filter(
          (it) => !purchasedItemIds.has(it._id.toString())
        );
        await cart.save();
      }
    }

    // Attach shop documents to subOrders for serializer
    order.subOrders = createdSubOrders.map((so) => {
      const copy = so.toObject();
      copy.shop = shopMap.get(so.shop.toString());
      return copy;
    });

    return { isExisting: false, order, payment: isOnline ? paymentResult : undefined };
  } catch (err) {
    // Rollback coupons
    for (const applied of appliedCoupons) {
      await Coupon.updateOne(
        { _id: applied._id },
        { $inc: { usedCount: -1 } }
      ).catch(console.error);
    }
    for (const r of createdRedemptions) {
      await CouponRedemption.deleteOne({ _id: r._id }).catch(console.error);
    }

    // Rollback stock decrements if Order / SubOrder creation fails
    for (const d of decremented) {
      await Product.updateOne(
        { _id: d.productId, "variants._id": d.variantId },
        { $inc: { "variants.$.stock": d.qty } }
      ).catch(console.error);
    }

    // Handle concurrent duplicate idempotency key
    if (err.code === 11000) {
      const concurrentOrder = await Order.findOne({
        customer: userId,
        idempotencyKey: trimmedKey,
      }).populate({
        path: "subOrders",
        populate: { path: "shop" },
      });
      if (concurrentOrder) {
        return { isExisting: true, order: concurrentOrder };
      }
    }

    throw err;
  }
}

module.exports = {
  processCheckout,
};
