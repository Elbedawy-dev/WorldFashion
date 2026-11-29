const { z } = require("zod");
const ReturnRequest = require("../models/ReturnRequest");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { createReturnRequest } = require("../services/returns.service");
const { fromPiasters } = require("../utils/money");

const returnItemInputSchema = z
  .object({
    itemIndex: z.number().int().min(0).optional(),
    variantId: z.string().trim().optional(),
    qty: z.number().int().min(1),
    reasonCode: z
      .enum(["WRONG_SIZE", "DEFECTIVE", "NOT_AS_DESCRIBED", "CHANGED_MIND", "OTHER"])
      .optional(),
  })
  .refine((data) => data.itemIndex !== undefined || data.variantId !== undefined, {
    message: "itemIndex or variantId is required",
  });

const createReturnSchema = z
  .object({
    subOrderId: z.string().trim().min(1),
    items: z.array(returnItemInputSchema).min(1),
    reasonCode: z.enum([
      "WRONG_SIZE",
      "DEFECTIVE",
      "NOT_AS_DESCRIBED",
      "CHANGED_MIND",
      "OTHER",
    ]),
    details: z.string().trim().max(500).optional(),
  })
  .strict();

function formatReturnRequest(ret) {
  const obj = ret.toObject ? ret.toObject() : ret;
  const shop =
    obj.shop && typeof obj.shop === "object"
      ? {
          id: obj.shop._id || obj.shop.id,
          name: obj.shop.name,
        }
      : obj.shop;

  return {
    id: obj._id || obj.id,
    subOrder: obj.subOrder,
    order: obj.order,
    customer: obj.customer,
    shop,
    items: (obj.items || []).map((it) => ({
      itemIndex: it.itemIndex,
      variantId: it.variantId,
      product: it.product,
      qty: it.qty,
      reasonCode: it.reasonCode,
    })),
    reasonCode: obj.reasonCode,
    details: obj.details,
    status: obj.status,
    rejectionReason: obj.rejectionReason,
    statusHistory: obj.statusHistory,
    refundAmount: fromPiasters(obj.refundAmount || 0),
    refundAmountPiasters: obj.refundAmount || 0,
    restock: obj.restock,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

const createReturn = asyncHandler(async (req, res) => {
  assertObjectId(req.body.subOrderId);
  const returnRequest = await createReturnRequest(req.user.id, req.body);
  res.status(201).json({
    success: true,
    data: { returnRequest: formatReturnRequest(returnRequest) },
  });
});

const listMyReturns = asyncHandler(async (req, res) => {
  const returns = await ReturnRequest.find({ customer: req.user.id })
    .sort({ createdAt: -1 })
    .populate("shop", "name address images");

  res.json({
    success: true,
    data: { items: returns.map(formatReturnRequest) },
  });
});

const getMyReturn = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const returnRequest = await ReturnRequest.findById(req.params.id)
    .populate("shop", "name address images")
    .populate("order", "orderNumber paymentMethod");

  if (!returnRequest || returnRequest.customer.toString() !== req.user.id.toString()) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  res.json({
    success: true,
    data: { returnRequest: formatReturnRequest(returnRequest) },
  });
});

module.exports = {
  createReturnSchema,
  createReturn,
  listMyReturns,
  getMyReturn,
  formatReturnRequest,
};
