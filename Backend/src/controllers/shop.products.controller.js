const { z } = require("zod");
const Product = require("../models/Product");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { mapZodIssue } = require("../middlewares/validate");
const { logAudit } = require("../utils/audit");
const { assertObjectId } = require("../utils/objectId");
const { toMerchantProduct } = require("../utils/serializers");
const {
  assertProductVariants,
  isPublishable,
  variantKey,
} = require("../utils/productRules");
const {
  productTypeEnum,
  AUDIENCES,
  FIT_NOTES,
  PRODUCT_STATUSES,
} = require("../config/measurements");
const { categorySlugEnum } = require("../config/categories");
const { LOW_STOCK_THRESHOLD } = require("../config/platform");
const { assertDisplayImageFile } = require("../utils/fileValidation");
const { uploadProductImage } = require("../services/shopImages.service");

const variantSchema = z
  .object({
    color: z.string().trim().min(1),
    size: z.string().trim().min(1),
    stock: z.number().int().min(0),
    price: z.number().positive(),
    costPrice: z.number().min(0),
    measurements: z
      .record(z.string().min(1), z.number().positive())
      .optional()
      .default({}),
    sku: z.string().trim().min(1).optional(),
  })
  .strict();

const createProductSchema = z
  .object({
    name: z
      .object({
        ar: z.string().trim().min(1),
        en: z.string().trim().min(1).optional(),
      })
      .strict(),
    description: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    productType: z.enum(productTypeEnum()),
    category: z.enum(categorySlugEnum()),
    audience: z.enum(AUDIENCES),
    images: z.array(z.string().trim().min(1)).max(8).optional(),
    variants: z.array(variantSchema).min(1),
    fitNote: z.enum(FIT_NOTES).optional(),
    modelInfo: z
      .object({
        height: z.number(),
        size: z.string().trim().min(1),
      })
      .strict()
      .optional(),
    returnable: z.boolean().optional(),
  })
  .strict();

const updateProductSchema = z
  .object({
    name: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    description: z
      .object({
        ar: z.string().trim().min(1).optional(),
        en: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    productType: z.enum(productTypeEnum()).optional(),
    category: z.enum(categorySlugEnum()).optional(),
    audience: z.enum(AUDIENCES).optional(),
    images: z.array(z.string().trim().min(1)).max(8).optional(),
    variants: z.array(variantSchema).min(1).optional(),
    fitNote: z.enum(FIT_NOTES).optional(),
    modelInfo: z
      .object({
        height: z.number().optional(),
        size: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    returnable: z.boolean().optional(),
  })
  .strict();

const mergedProductSchema = createProductSchema
  .extend({
    category: z.enum(categorySlugEnum()).optional(),
  })
  .strict();

const listProductsQuerySchema = z
  .object({
    status: z.enum(PRODUCT_STATUSES).optional(),
    category: z.enum(categorySlugEnum()).optional(),
    lowStock: z
      .enum(["true", "false"])
      .transform((val) => val === "true")
      .optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const updateProductStatusSchema = z
  .object({
    status: z.enum(["published", "draft", "archived"]),
  })
  .strict();

function parseCreatePayload(data) {
  const result = mergedProductSchema.safeParse(data);
  if (!result.success) {
    throw new AppError(
      400,
      CODES.VALIDATION_ERROR,
      result.error.issues.map(mapZodIssue)
    );
  }
  assertProductVariants(result.data.productType, result.data.variants);
  return result.data;
}

function plainVariant(variant) {
  const next = {
    color: variant.color,
    size: variant.size,
    stock: variant.stock,
    price: variant.price,
    costPrice: variant.costPrice,
    measurements: variant.measurements || {},
  };
  if (variant.sku) {
    next.sku = variant.sku;
  }
  return next;
}

function toCreateShape(product) {
  const payload = {
    name: product.name,
    productType: product.productType,
    audience: product.audience,
    images: product.images || [],
    variants: (product.variants || []).map(plainVariant),
  };

  if (product.category) {
    payload.category = product.category;
  }

  if (product.description && (product.description.ar || product.description.en)) {
    payload.description = {
      ...(product.description.ar ? { ar: product.description.ar } : {}),
      ...(product.description.en ? { en: product.description.en } : {}),
    };
  }
  if (product.fitNote) {
    payload.fitNote = product.fitNote;
  }
  if (
    product.modelInfo &&
    (product.modelInfo.height !== undefined || product.modelInfo.size)
  ) {
    payload.modelInfo = {
      height: product.modelInfo.height,
      size: product.modelInfo.size,
    };
  }
  if (typeof product.returnable === "boolean") {
    payload.returnable = product.returnable;
  }

  return payload;
}

function mergeProduct(existing, patch) {
  const current = existing.toObject();
  return {
    name: patch.name ? { ...current.name, ...patch.name } : current.name,
    description: patch.description
      ? { ...(current.description || {}), ...patch.description }
      : current.description,
    productType: patch.productType ?? current.productType,
    category: patch.category ?? current.category,
    audience: patch.audience ?? current.audience,
    images: patch.images ?? current.images,
    variants: patch.variants ?? current.variants,
    fitNote: patch.fitNote !== undefined ? patch.fitNote : current.fitNote,
    modelInfo: patch.modelInfo
      ? { ...(current.modelInfo || {}), ...patch.modelInfo }
      : current.modelInfo,
    returnable:
      patch.returnable !== undefined ? patch.returnable : current.returnable,
  };
}

async function findOwnProduct(req) {
  assertObjectId(req.params.id);
  const product = await Product.findOne({
    _id: req.params.id,
    shop: req.shop._id,
  });
  if (!product) {
    throw new AppError(404, CODES.PRODUCT_NOT_FOUND);
  }
  return product;
}

function costPriceChanges(previousVariants, nextVariants) {
  const previous = new Map(
    previousVariants.map((variant) => [variantKey(variant), variant.costPrice])
  );
  const changes = [];
  for (const variant of nextVariants) {
    const from = previous.get(variantKey(variant));
    if (from !== undefined && Number(from) !== Number(variant.costPrice)) {
      changes.push({
        color: variant.color,
        size: variant.size,
        from,
        to: variant.costPrice,
      });
    }
  }
  return changes;
}

const createProduct = asyncHandler(async (req, res) => {
  assertProductVariants(req.body.productType, req.body.variants);

  const product = await Product.create({
    shop: req.shop._id,
    status: "draft",
    name: req.body.name,
    description: req.body.description,
    productType: req.body.productType,
    category: req.body.category,
    audience: req.body.audience,
    images: req.body.images || [],
    variants: req.body.variants,
    fitNote: req.body.fitNote,
    modelInfo: req.body.modelInfo,
    returnable: req.body.returnable,
  });

  res.status(201).json({
    success: true,
    data: {
      product: toMerchantProduct(product),
    },
  });
});

const listMyProducts = asyncHandler(async (req, res) => {
  const { status, category, lowStock, page, limit } = req.query;
  const filter = { shop: req.shop._id };
  if (status) {
    filter.status = status;
  }
  if (category) {
    filter.category = category;
  }
  if (lowStock === true) {
    filter["variants.stock"] = { $lte: LOW_STOCK_THRESHOLD };
  }

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      products: products.map(toMerchantProduct),
      page,
      limit,
      total,
    },
  });
});

const getMyProduct = asyncHandler(async (req, res) => {
  const product = await findOwnProduct(req);
  res.json({
    success: true,
    data: {
      product: toMerchantProduct(product),
    },
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await findOwnProduct(req);
  const previousVariants = product.variants.map((variant) => ({
    color: variant.color,
    size: variant.size,
    costPrice: variant.costPrice,
  }));

  const merged = mergeProduct(product, req.body);
  const parsed = parseCreatePayload(toCreateShape(merged));

  product.name = parsed.name;
  product.description = parsed.description;
  product.productType = parsed.productType;
  if (parsed.category !== undefined) {
    product.category = parsed.category;
  }
  product.audience = parsed.audience;
  product.images = parsed.images || [];
  product.variants = parsed.variants;
  product.fitNote = parsed.fitNote;
  product.modelInfo = parsed.modelInfo;
  product.returnable =
    parsed.returnable !== undefined ? parsed.returnable : product.returnable;

  await product.save();

  const changes = costPriceChanges(previousVariants, parsed.variants);
  for (const change of changes) {
    await logAudit({
      actor: req.user.id,
      action: "PRODUCT_COST_CHANGED",
      targetType: "Product",
      targetId: product._id,
      meta: change,
    });
  }

  res.json({
    success: true,
    data: {
      product: toMerchantProduct(product),
    },
  });
});

const updateProductStatus = asyncHandler(async (req, res) => {
  const product = await findOwnProduct(req);
  const { status } = req.body;

  if (status === "published") {
    if (req.shop.status !== "approved") {
      throw new AppError(409, CODES.SHOP_NOT_APPROVED);
    }
    if (!isPublishable(product)) {
      throw new AppError(400, CODES.PRODUCT_INCOMPLETE);
    }
  }

  product.status = status;
  await product.save();

  res.json({
    success: true,
    data: {
      product: toMerchantProduct(product),
    },
  });
});

const uploadProductImageHandler = asyncHandler(async (req, res) => {
  if (req.shop.status !== "approved") {
    throw new AppError(409, CODES.SHOP_NOT_APPROVED);
  }
  assertDisplayImageFile(req.file);

  const { url } = await uploadProductImage(req.file.buffer);

  res.status(201).json({
    success: true,
    data: {
      url,
    },
  });
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
  updateProductStatusSchema,
  createProduct,
  listMyProducts,
  getMyProduct,
  updateProduct,
  updateProductStatus,
  uploadProductImageHandler,
};
