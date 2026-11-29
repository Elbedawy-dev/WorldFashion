const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Offer = require("../models/Offer");
const { getEffectivePrice } = require("./pricing.service");
const { toPiasters } = require("../utils/money");
const { DEFAULT_CREDIT_LIMIT } = require("../config/platform");

async function buildCartView(userId) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart || !cart.items || !cart.items.length) {
    return {
      groups: [],
      total: 0,
      itemsCount: 0,
    };
  }

  const productIds = cart.items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } }).populate(
    "shop"
  );
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const shopIds = [
    ...new Set(
      products
        .map((p) => (p.shop ? p.shop._id || p.shop : null))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  const now = new Date();
  const activeOffers = await Offer.find({
    shop: { $in: shopIds },
    isActive: true,
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  });

  const shopGroupsMap = new Map();

  for (const item of cart.items) {
    const product = productMap.get(item.product.toString());
    let variant = null;
    let shop = null;
    let status = "OK";
    let availableQty;

    if (
      !product ||
      product.status !== "published" ||
      !product.shop ||
      product.shop.status !== "approved"
    ) {
      status = "UNAVAILABLE";
    }

    if (product) {
      shop = product.shop;
      variant = product.variants ? product.variants.id(item.variantId) : null;
      if (!variant) {
        status = "UNAVAILABLE";
      }
    }

    if (status !== "UNAVAILABLE") {
      if (variant.stock <= 0) {
        status = "OUT_OF_STOCK";
      } else if (variant.stock < item.qty) {
        status = "LOW_STOCK";
        availableQty = variant.stock;
      } else {
        status = "OK";
      }
    }

    let originalUnitPrice = variant ? variant.price : 0;
    let unitPrice = originalUnitPrice;

    if (variant && product) {
      const effective = await getEffectivePrice(variant, product, now, activeOffers);
      originalUnitPrice = effective.originalUnitPrice;
      unitPrice = effective.unitPrice;
    }

    const lineTotal = unitPrice * item.qty;

    const itemData = {
      itemId: item._id.toString(),
      productId: item.product.toString(),
      variantId: item.variantId.toString(),
      name: product ? product.name : null,
      image:
        product && product.images && product.images.length > 0
          ? product.images[0]
          : null,
      color: variant ? variant.color : null,
      size: variant ? variant.size : null,
      originalUnitPrice,
      unitPrice,
      qty: item.qty,
      lineTotal,
      status,
    };

    if (status === "LOW_STOCK") {
      itemData.availableQty = availableQty;
    }

    const shopId = shop
      ? shop._id
        ? shop._id.toString()
        : shop.toString()
      : "unknown";

    if (!shopGroupsMap.has(shopId)) {
      const isApproved = shop?.status === "approved";
      const debtPiasters = shop?.debtBalance || 0;
      const limitPiasters = toPiasters(
        shop?.creditLimit || DEFAULT_CREDIT_LIMIT
      );
      const acceptingOrders = isApproved && debtPiasters < limitPiasters;

      shopGroupsMap.set(shopId, {
        shop: {
          id: shopId,
          name: shop ? shop.name : null,
          city: shop && shop.address ? shop.address.city : null,
          delivery: {
            enabled: Boolean(shop?.delivery?.enabled),
            fee: Number(shop?.delivery?.fee || 0),
          },
          acceptingOrders,
        },
        items: [],
      });
    }

    shopGroupsMap.get(shopId).items.push(itemData);
  }

  let total = 0;
  let itemsCount = 0;
  const groups = [];

  for (const group of shopGroupsMap.values()) {
    let shopSubtotal = 0;
    for (const item of group.items) {
      if (item.status === "OK") {
        shopSubtotal += item.lineTotal;
        total += item.lineTotal;
        itemsCount += item.qty;
      }
    }
    group.shopSubtotal = shopSubtotal;
    groups.push(group);
  }

  return {
    groups,
    total,
    itemsCount,
  };
}

module.exports = {
  buildCartView,
};
