const { z } = require("zod");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const Offer = require("../models/Offer");
const Favorite = require("../models/Favorite");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { toPublicProduct } = require("../utils/serializers");
const {
  productTypeEnum,
  AUDIENCES,
} = require("../config/measurements");
const { categorySlugEnum } = require("../config/categories");

const SORTS = ["newest", "price_asc", "price_desc", "rating"];

const browseProductsQuerySchema = z
  .object({
    q: z.string().trim().min(1).optional(),
    shop: z.string().trim().min(1).optional(),
    category: z.enum(categorySlugEnum()).optional(),
    productType: z.enum(productTypeEnum()).optional(),
    audience: z.enum(AUDIENCES).optional(),
    size: z.string().trim().min(1).optional(),
    color: z.string().trim().min(1).optional(),
    minPrice: z.coerce.number().positive().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    onSale: z
      .enum(["true", "false"])
      .transform((val) => val === "true")
      .optional(),
    sort: z.enum(SORTS).default("newest"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  })
  .strict();

const shopPopulate = { path: "shop", select: "name slug address.city status" };

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function variantFilter({ size, color, minPrice, maxPrice }) {
  const match = {};
  if (size) match.size = size;
  if (color) match.color = color;
  if (minPrice !== undefined || maxPrice !== undefined) {
    match.price = {};
    if (minPrice !== undefined) match.price.$gte = minPrice;
    if (maxPrice !== undefined) match.price.$lte = maxPrice;
  }
  return Object.keys(match).length ? { $elemMatch: match } : null;
}

async function approvedShopIds(shopId) {
  const filter = { status: "approved" };
  if (shopId) {
    assertObjectId(shopId);
    filter._id = shopId;
  }
  const shops = await Shop.find(filter).select("_id");
  return shops.map((shop) => shop._id);
}

function buildMatch(query, shopIds) {
  const match = {
    status: "published",
    shop: { $in: shopIds },
  };
  if (query.category) match.category = query.category;
  if (query.productType) match.productType = query.productType;
  if (query.audience) match.audience = query.audience;

  if (query.q) {
    const tokens = query.q.trim().split(/\s+/).filter(Boolean).slice(0, 5);
    if (tokens.length > 0) {
      match.$and = tokens.map((token) => {
        const rx = new RegExp(escapeRegex(token), "i");
        return {
          $or: [
            { "name.ar": rx },
            { "name.en": rx },
            { "description.ar": rx },
            { "description.en": rx },
          ],
        };
      });
    }
  }

  const variants = variantFilter(query);
  if (variants) {
    match.variants = variants;
  }

  return match;
}

const listPublicProducts = asyncHandler(async (req, res) => {
  const { page, limit, sort, minPrice, maxPrice, onSale } = req.query;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "minPrice", code: CODES.INVALID_FORMAT },
    ]);
  }

  const shopIds = await approvedShopIds(req.query.shop);
  if (!shopIds.length) {
    return res.json({
      success: true,
      data: { products: [], page, limit, total: 0 },
    });
  }

  const match = buildMatch(req.query, shopIds);
  const now = new Date();
  let preloadedOffers = null;

  if (onSale === true) {
    const activeShopOffers = await Offer.find({
      shop: { $in: shopIds },
      isActive: true,
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    });
    preloadedOffers = activeShopOffers;

    const allScopeShopIds = [];
    const productIdsByShop = new Map();

    for (const offer of activeShopOffers) {
      if (offer.scope === "all") {
        allScopeShopIds.push(offer.shop);
      } else if (
        offer.scope === "products" &&
        Array.isArray(offer.products) &&
        offer.products.length > 0
      ) {
        const key = offer.shop.toString();
        if (!productIdsByShop.has(key)) {
          productIdsByShop.set(key, { shopId: offer.shop, ids: [] });
        }
        productIdsByShop.get(key).ids.push(...offer.products);
      }
    }

    const saleOr = [];
    if (allScopeShopIds.length > 0) {
      saleOr.push({ shop: { $in: allScopeShopIds } });
    }
    for (const entry of productIdsByShop.values()) {
      saleOr.push({ shop: entry.shopId, _id: { $in: entry.ids } });
    }

    if (saleOr.length === 0) {
      return res.json({
        success: true,
        data: { products: [], page, limit, total: 0 },
      });
    }

    if (!match.$and) {
      match.$and = [];
    }
    match.$and.push({ $or: saleOr });
  }

  const skip = (page - 1) * limit;

  if (sort === "newest" || sort === "rating") {
    const sortSpec =
      sort === "rating"
        ? { ratingAvg: -1, ratingCount: -1, createdAt: -1 }
        : { createdAt: -1 };

    const [products, total] = await Promise.all([
      Product.find(match)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .populate(shopPopulate),
      Product.countDocuments(match),
    ]);

    const distinctShopIds = [
      ...new Set(
        products
          .map((p) => (p.shop ? p.shop._id || p.shop : null))
          .filter(Boolean)
          .map((id) => id.toString())
      ),
    ];
    const activeOffers =
      preloadedOffers !== null
        ? preloadedOffers
        : await Offer.find({
            shop: { $in: distinctShopIds },
            isActive: true,
            startsAt: { $lte: now },
            endsAt: { $gte: now },
          });

    return res.json({
      success: true,
      data: {
        products: products.map((p) => toPublicProduct(p, activeOffers)),
        page,
        limit,
        total,
      },
    });
  }

  const sortPrice = sort === "price_asc" ? 1 : -1;
  const [facet] = await Product.aggregate([
    { $match: match },
    { $addFields: { sortPrice: { $min: "$variants.price" } } },
    { $sort: { sortPrice, createdAt: -1 } },
    {
      $facet: {
        products: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: "shops",
              localField: "shop",
              foreignField: "_id",
              as: "shop",
            },
          },
          { $unwind: "$shop" },
        ],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const products = facet.products || [];
  const total = facet.total[0] ? facet.total[0].count : 0;

  const distinctShopIds = [
    ...new Set(
      products
        .map((p) => (p.shop ? p.shop._id || p.shop : null))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];
  const activeOffers =
    preloadedOffers !== null
      ? preloadedOffers
      : await Offer.find({
          shop: { $in: distinctShopIds },
          isActive: true,
          startsAt: { $lte: now },
          endsAt: { $gte: now },
        });

  res.json({
    success: true,
    data: {
      products: products.map((p) => toPublicProduct(p, activeOffers)),
      page,
      limit,
      total,
    },
  });
});

const getPublicProduct = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const product = await Product.findById(req.params.id).populate(shopPopulate);
  if (
    !product ||
    product.status !== "published" ||
    !product.shop ||
    product.shop.status !== "approved"
  ) {
    throw new AppError(404, CODES.PRODUCT_NOT_FOUND);
  }

  const now = new Date();
  const activeOffers = await Offer.find({
    shop: product.shop._id || product.shop,
    isActive: true,
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  });

  const serialized = toPublicProduct(product, activeOffers);
  if (req.user) {
    const favorite = await Favorite.exists({
      user: req.user._id,
      product: product._id,
    });
    serialized.isFavorite = Boolean(favorite);
  }

  res.json({
    success: true,
    data: {
      product: serialized,
    },
  });
});

module.exports = {
  browseProductsQuerySchema,
  listPublicProducts,
  getPublicProduct,
};
