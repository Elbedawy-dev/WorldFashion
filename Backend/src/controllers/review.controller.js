const { z } = require("zod");
const Review = require("../models/Review");
const SubOrder = require("../models/SubOrder");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");

const createReviewSchema = z
  .object({
    subOrderId: z.string().trim().min(1),
    productId: z.string().trim().min(1),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  })
  .strict();

const listReviewsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

function formatReviewerName(name) {
  if (!name || typeof name !== "string") return "Anonymous";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Anonymous";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1].charAt(0).toUpperCase()}.`;
}

function formatPublicReview(review) {
  const obj = review.toObject ? review.toObject() : review;
  return {
    id: obj._id || obj.id,
    rating: obj.rating,
    comment: obj.comment,
    createdAt: obj.createdAt,
    user: {
      name: formatReviewerName(obj.user?.name),
    },
    ...(obj.product && typeof obj.product === "object"
      ? {
          product: {
            id: obj.product._id || obj.product.id,
            name: obj.product.name,
            images: obj.product.images || [],
          },
        }
      : {}),
  };
}

const createReview = asyncHandler(async (req, res) => {
  const { subOrderId, productId, rating, comment } = req.body;
  assertObjectId(subOrderId);
  assertObjectId(productId);

  const subOrder = await SubOrder.findById(subOrderId);
  if (!subOrder) {
    throw new AppError(400, CODES.REVIEW_NOT_ALLOWED);
  }

  // Must belong to the authenticated user
  if (subOrder.customer.toString() !== req.user.id.toString()) {
    throw new AppError(400, CODES.REVIEW_NOT_ALLOWED);
  }

  // Allowed ONLY if the sub-order is "completed"
  if (subOrder.status !== "completed") {
    throw new AppError(400, CODES.REVIEW_NOT_ALLOWED);
  }

  // Allowed ONLY if the sub-order contains that product
  const hasProduct = (subOrder.items || []).some(
    (item) => item.product.toString() === productId.toString()
  );
  if (!hasProduct) {
    throw new AppError(400, CODES.REVIEW_NOT_ALLOWED);
  }

  // Check if review already exists
  const existing = await Review.findOne({
    user: req.user.id,
    subOrder: subOrderId,
    product: productId,
  });
  if (existing) {
    throw new AppError(400, CODES.REVIEW_ALREADY_EXISTS);
  }

  let review;
  try {
    review = await Review.create({
      user: req.user.id,
      shop: subOrder.shop,
      product: productId,
      subOrder: subOrderId,
      rating,
      comment: comment || "",
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(400, CODES.REVIEW_ALREADY_EXISTS);
    }
    throw err;
  }

  // Atomic update of ratingAvg and ratingCount on Product
  await Product.updateOne(
    { _id: productId },
    [
      {
        $set: {
          ratingAvg: {
            $round: [
              {
                $divide: [
                  {
                    $add: [
                      {
                        $multiply: [
                          { $ifNull: ["$ratingAvg", 0] },
                          { $ifNull: ["$ratingCount", 0] },
                        ],
                      },
                      rating,
                    ],
                  },
                  { $add: [{ $ifNull: ["$ratingCount", 0] }, 1] },
                ],
              },
              2,
            ],
          },
          ratingCount: { $add: [{ $ifNull: ["$ratingCount", 0] }, 1] },
        },
      },
    ]
  );

  // Atomic update of ratingAvg and ratingCount on Shop
  await Shop.updateOne(
    { _id: subOrder.shop },
    [
      {
        $set: {
          ratingAvg: {
            $round: [
              {
                $divide: [
                  {
                    $add: [
                      {
                        $multiply: [
                          { $ifNull: ["$ratingAvg", 0] },
                          { $ifNull: ["$ratingCount", 0] },
                        ],
                      },
                      rating,
                    ],
                  },
                  { $add: [{ $ifNull: ["$ratingCount", 0] }, 1] },
                ],
              },
              2,
            ],
          },
          ratingCount: { $add: [{ $ifNull: ["$ratingCount", 0] }, 1] },
        },
      },
    ]
  );

  res.status(201).json({
    success: true,
    data: {
      review: {
        id: review._id,
        user: review.user,
        shop: review.shop,
        product: review.product,
        subOrder: review.subOrder,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
      },
    },
  });
});

const getProductReviews = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;

  const filter = { product: req.params.id };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "name"),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: reviews.map(formatPublicReview),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getShopReviews = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;

  const filter = { shop: req.params.id };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "name")
      .populate("product", "name images"),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: reviews.map(formatPublicReview),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

module.exports = {
  createReviewSchema,
  listReviewsQuerySchema,
  createReview,
  getProductReviews,
  getShopReviews,
  formatReviewerName,
};
