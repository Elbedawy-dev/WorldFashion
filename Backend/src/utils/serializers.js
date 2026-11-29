const { fromPiasters } = require("./money");
const { getEffectivePriceSync } = require("../services/pricing.service");
const { SHOP_TIMEZONE } = require("../config/platform");

const WEEKDAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseTimeToMinutes(value) {
  if (typeof value !== "string") return null;
  const match = TIME_HH_MM_REGEX.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getCairoNowParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: SHOP_TIMEZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(now);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }
  const day = WEEKDAY_MAP[map.weekday];
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  return {
    day,
    minutesOfDay: hour * 60 + minute,
  };
}

function computeIsOpenNow(workingHours, now = new Date()) {
  if (!Array.isArray(workingHours) || workingHours.length === 0) {
    return false;
  }

  const { day, minutesOfDay } = getCairoNowParts(now);
  if (day === undefined) {
    return false;
  }

  const byDay = new Map();
  for (const entry of workingHours) {
    if (entry && typeof entry.day === "number") {
      byDay.set(entry.day, entry);
    }
  }

  const today = byDay.get(day);
  if (today && !today.closed) {
    const openMin = parseTimeToMinutes(today.open);
    const closeMin = parseTimeToMinutes(today.close);
    if (openMin !== null && closeMin !== null) {
      if (openMin === closeMin) {
        return true;
      }
      if (openMin < closeMin) {
        if (minutesOfDay >= openMin && minutesOfDay < closeMin) {
          return true;
        }
      } else if (minutesOfDay >= openMin) {
        return true;
      }
    }
  }

  const prevDay = (day + 6) % 7;
  const yesterday = byDay.get(prevDay);
  if (yesterday && !yesterday.closed) {
    const openMin = parseTimeToMinutes(yesterday.open);
    const closeMin = parseTimeToMinutes(yesterday.close);
    if (openMin !== null && closeMin !== null && openMin > closeMin) {
      if (minutesOfDay < closeMin) {
        return true;
      }
    }
  }

  return false;
}

function asObject(doc) {
  if (!doc) {
    return doc;
  }
  if (typeof doc.toObject === "function") {
    return doc.toObject();
  }
  return doc;
}

function measurementsOf(value) {
  if (!value) {
    return {};
  }
  if (value instanceof Map) {
    return Object.fromEntries(value);
  }
  return value;
}

function publicShop(shop) {
  if (!shop || typeof shop !== "object") {
    return shop;
  }
  return {
    id: shop._id || shop.id,
    slug: shop.slug || null,
    name: shop.name,
    address: {
      city: shop.address ? shop.address.city : undefined,
    },
  };
}

function toPublicVariant(variant, effectivePrice) {
  const result = {
    color: variant.color,
    size: variant.size,
    price: variant.price,
    measurements: measurementsOf(variant.measurements),
    sku: variant.sku,
    inStock: Number(variant.stock) > 0,
  };
  if (effectivePrice !== undefined && effectivePrice < variant.price) {
    result.originalPrice = variant.price;
    result.price = effectivePrice;
  }
  return result;
}

function toMerchantVariant(variant) {
  return {
    id: variant._id,
    color: variant.color,
    size: variant.size,
    stock: variant.stock,
    price: variant.price,
    costPrice: variant.costPrice,
    measurements: measurementsOf(variant.measurements),
    sku: variant.sku,
  };
}

function toPublicProduct(product, activeOffers = null) {
  const obj = asObject(product);
  const variants = (obj.variants || []).map((v) => {
    let effectivePrice = undefined;
    if (activeOffers) {
      const effective = getEffectivePriceSync(v, obj, new Date(), activeOffers);
      effectivePrice = effective.unitPrice;
    }
    return toPublicVariant(v, effectivePrice);
  });
  return {
    id: obj._id || obj.id,
    shop: publicShop(obj.shop),
    name: obj.name,
    description: obj.description,
    productType: obj.productType,
    category: obj.category || null,
    audience: obj.audience,
    images: obj.images || [],
    variants,
    fitNote: obj.fitNote,
    modelInfo: obj.modelInfo,
    returnable: obj.returnable,
    status: obj.status,
    ratingAvg: Number(obj.ratingAvg || 0),
    ratingCount: Number(obj.ratingCount || 0),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function toMerchantProduct(product) {
  const obj = asObject(product);
  const shopId =
    obj.shop && typeof obj.shop === "object"
      ? obj.shop._id || obj.shop.id
      : obj.shop;
  const variants = (obj.variants || []).map(toMerchantVariant);
  const stockTotal = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);

  return {
    id: obj._id || obj.id,
    shop: shopId,
    name: obj.name,
    description: obj.description,
    productType: obj.productType,
    category: obj.category || null,
    audience: obj.audience,
    images: obj.images || [],
    variants,
    stockTotal,
    fitNote: obj.fitNote,
    modelInfo: obj.modelInfo,
    returnable: obj.returnable,
    status: obj.status,
    ratingAvg: Number(obj.ratingAvg || 0),
    ratingCount: Number(obj.ratingCount || 0),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function sanitizePublicImages(images) {
  if (!images) {
    return { logo: null, cover: null, gallery: [] };
  }
  const logoUrl =
    typeof images.logo === "string"
      ? images.logo
      : images.logo?.url || null;
  const coverUrl =
    typeof images.cover === "string"
      ? images.cover
      : images.cover?.url || null;
  const galleryUrls = Array.isArray(images.gallery)
    ? images.gallery
        .map((img) => (typeof img === "string" ? img : img?.url))
        .filter(Boolean)
    : [];

  return {
    logo: logoUrl,
    cover: coverUrl,
    gallery: galleryUrls,
  };
}

function toPublicShop(shop, options = {}) {
  const obj = asObject(shop);
  if (!obj || typeof obj !== "object") {
    return obj;
  }
  const workingHours = Array.isArray(obj.workingHours)
    ? obj.workingHours.map((entry) => ({
        day: entry.day,
        open: entry.open || null,
        close: entry.close || null,
        closed: Boolean(entry.closed),
      }))
    : [];

  const serialized = {
    id: obj._id || obj.id,
    slug: obj.slug || null,
    name: obj.name,
    description: obj.description,
    address: {
      city: obj.address ? obj.address.city : undefined,
      area: obj.address ? obj.address.area : undefined,
      street: obj.address ? obj.address.street : undefined,
    },
    images: sanitizePublicImages(obj.images),
    workingHours,
    isOpenNow: computeIsOpenNow(workingHours),
    delivery: {
      enabled: Boolean(obj.delivery?.enabled),
      fee: Number(obj.delivery?.fee || 0),
      notes: obj.delivery?.notes || undefined,
    },
    returns: obj.returns,
    ratingAvg: Number(obj.ratingAvg || 0),
    ratingCount: Number(obj.ratingCount || 0),
    followersCount: Number(obj.followersCount || 0),
  };

  if (typeof options.isFollowing === "boolean") {
    serialized.isFollowing = options.isFollowing;
  }

  return serialized;
}

function toCustomerSubOrder(subOrder) {
  const obj = asObject(subOrder);
  if (!obj || typeof obj !== "object") return obj;

  const shopName =
    obj.shop && typeof obj.shop === "object" ? obj.shop.name : undefined;

  return {
    id: obj._id || obj.id,
    fulfillment: obj.fulfillment,
    status: obj.status,
    shop: {
      id:
        obj.shop && typeof obj.shop === "object"
          ? obj.shop._id || obj.shop.id
          : obj.shop,
      name: shopName,
      address: obj.shopAddressSnapshot,
    },
    items: (obj.items || []).map((item) => ({
      product: item.product,
      variantId: item.variantId,
      name: item.name,
      image: item.image,
      color: item.color,
      size: item.size,
      originalUnitPrice:
        item.originalUnitPrice !== undefined
          ? fromPiasters(item.originalUnitPrice)
          : fromPiasters(item.unitPrice),
      unitPrice: fromPiasters(item.unitPrice),
      couponShare: fromPiasters(item.couponShare || 0),
      qty: item.qty,
      lineTotal: fromPiasters(item.lineTotal),
      returnable: item.returnable,
    })),
    couponCode: obj.couponCode || null,
    discountTotal: fromPiasters(obj.discountTotal || 0),
    deliveryFee: fromPiasters(obj.deliveryFee || 0),
    itemsTotal: fromPiasters(obj.itemsTotal || 0),
    total: fromPiasters(obj.total || 0),
    returnPolicySnapshot: obj.returnPolicySnapshot,
    prepareBy: obj.prepareBy,
    pickupBy: obj.pickupBy || null,
    statusHistory: (obj.statusHistory || []).map((entry) => ({
      status: entry.status,
      at: entry.at,
    })),
    cancelledBy: obj.cancelledBy,
    cancelReason: obj.cancelReason,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function toCustomerOrder(order) {
  const obj = asObject(order);
  if (!obj || typeof obj !== "object") return obj;

  return {
    id: obj._id || obj.id,
    orderNumber: obj.orderNumber,
    paymentMethod: obj.paymentMethod,
    paymentStatus: obj.paymentStatus,
    paidAt: obj.paidAt,
    paymentExpiresAt: obj.paymentExpiresAt,
    contact: obj.contact,
    deliveryAddress: obj.deliveryAddress,
    totals: {
      itemsTotal: fromPiasters(obj.totals?.itemsTotal || 0),
      deliveryTotal: fromPiasters(obj.totals?.deliveryTotal || 0),
      grandTotal: fromPiasters(obj.totals?.grandTotal || 0),
    },
    subOrders: (obj.subOrders || []).map(toCustomerSubOrder),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

module.exports = {
  computeIsOpenNow,
  toPublicShop,
  toPublicProduct,
  toMerchantProduct,
  toCustomerOrder,
  toCustomerSubOrder,
};
