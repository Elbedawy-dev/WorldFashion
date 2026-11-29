const { z } = require("zod");
const Violation = require("../models/Violation");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { addViolation } = require("../services/violations.service");
const { VIOLATION_TYPES } = Violation;

const listViolationsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const listShopViolations = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [violations, total] = await Promise.all([
    Violation.find({ shop: req.params.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email")
      .populate("subOrder", "status"),
    Violation.countDocuments({ shop: req.params.id }),
  ]);

  res.json({
    success: true,
    data: {
      items: violations,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const createManualViolationSchema = z
  .object({
    type: z.literal("ADMIN_MANUAL"),
    points: z.number().int().min(1).max(10).optional(),
    note: z.string().trim().min(1),
  })
  .strict();

const createManualViolation = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { type, points = 1, note } = req.body;

  const violation = await addViolation(req.params.id, {
    type,
    points,
    note,
    createdBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    data: { violation },
  });
});

module.exports = {
  listViolationsQuerySchema,
  listShopViolations,
  createManualViolationSchema,
  createManualViolation,
};
