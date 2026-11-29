const { z } = require("zod");
const Favorite = require("../models/Favorite");
const Product = require("../models/Product");
const Offer = require("../models/Offer");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { toPublicProduct } = require("../utils/serializers");

const listFavoritesQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  })
  .strict();

const addFavorite = asyncHandler(async (req, res) => {
  assertObjectId(req.params.productId);

  const product = await Product.findById(req.params.productId).populate({
    path: "shop",
    select: "status",
  });
  if (
    !product ||
    product.status !== "published" ||
    !product.shop ||
    product.shop.status !== "approved"
  ) {
    throw new AppError(404, CODES.PRODUCT_NOT_FOUND);
  }

  try {
    await Favorite.create({
      user: req.user._id,
      product: product._id,
    });
    return res.status(201).json({
      success: true,
      data: {
        isFavorite: true,
        productId: product._id,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.json({
        success: true,
        data: {
          isFavorite: true,
          productId: product._id,
        },
      });
    }
    throw err;
  }
});

const removeFavorite = asyncHandler(async (req, res) => {
  assertObjectId(req.params.productId);

  await Favorite.deleteOne({
    user: req.user._id,
    product: req.params.productId,
  });

  res.json({
    success: true,
    data: {
      isFavorite: false,
      productId: req.params.productId,
    },
  });
});

const listFavorites = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;

  const [facet] = await Favorite.aggregate([
    { $match: { user: req.user._id } },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "products",
        localField: "product",
        foreignField: "_id",
        as: "productDoc",
      },
    },
    { $unwind: "$productDoc" },
    { $match: { "productDoc.status": "published" } },
    {
      $lookup: {
        from: "shops",
        localField: "productDoc.shop",
        foreignField: "_id",
        as: "shopDoc",
      },
    },
    { $unwind: "$shopDoc" },
    { $match: { "shopDoc.status": "approved" } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limit }],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const items = facet?.items || [];
  const total = facet?.total?.[0]?.count || 0;

  const productDocs = items.map((entry) => ({
    ...entry.productDoc,
    shop: entry.shopDoc,
  }));

  const distinctShopIds = [
    ...new Set(
      productDocs
        .map((p) => (p.shop ? p.shop._id || p.shop : null))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  const now = new Date();
  const activeOffers = distinctShopIds.length
    ? await Offer.find({
        shop: { $in: distinctShopIds },
        isActive: true,
        startsAt: { $lte: now },
        endsAt: { $gte: now },
      })
    : [];

  const products = productDocs.map((p) => ({
    ...toPublicProduct(p, activeOffers),
    isFavorite: true,
  }));

  res.json({
    success: true,
    data: {
      products,
      page,
      limit,
      total,
    },
  });
});

module.exports = {
  listFavoritesQuerySchema,
  addFavorite,
  removeFavorite,
  listFavorites,
};
