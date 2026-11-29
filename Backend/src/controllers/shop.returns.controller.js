const { z } = require("zod");
const ReturnRequest = require("../models/ReturnRequest");
const asyncHandler = require("../utils/asyncHandler");
const { assertObjectId } = require("../utils/objectId");
const {
  decideReturnRequest,
  receiveAndRefundReturn,
} = require("../services/returns.service");
const { formatReturnRequest } = require("./return.controller");
const { RETURN_STATUSES } = ReturnRequest;

const merchantDecisionSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    rejectionReason: z.string().trim().optional(),
  })
  .strict();

const merchantReceivedSchema = z
  .object({
    restock: z.boolean(),
  })
  .strict();

const listShopReturnsQuerySchema = z
  .object({
    status: z.enum(RETURN_STATUSES).optional(),
  })
  .strict();

const listShopReturns = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { shop: req.shop._id };
  if (status) {
    filter.status = status;
  }

  const returns = await ReturnRequest.find(filter)
    .sort({ createdAt: -1 })
    .populate("customer", "name email phone")
    .populate("subOrder");

  res.json({
    success: true,
    data: { items: returns.map(formatReturnRequest) },
  });
});

const decideShopReturn = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { decision, rejectionReason } = req.body;

  const returnRequest = await decideReturnRequest(req.shop._id, req.params.id, {
    decision,
    rejectionReason,
    actorId: req.user.id,
  });

  res.json({
    success: true,
    data: { returnRequest: formatReturnRequest(returnRequest) },
  });
});

const receivedShopReturn = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { restock } = req.body;

  const returnRequest = await receiveAndRefundReturn(req.shop._id, req.params.id, {
    restock,
    actorId: req.user.id,
  });

  res.json({
    success: true,
    data: { returnRequest: formatReturnRequest(returnRequest) },
  });
});

module.exports = {
  merchantDecisionSchema,
  merchantReceivedSchema,
  listShopReturnsQuerySchema,
  listShopReturns,
  decideShopReturn,
  receivedShopReturn,
};
