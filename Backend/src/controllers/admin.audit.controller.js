const { z } = require("zod");
const AuditLog = require("../models/AuditLog");
const asyncHandler = require("../utils/asyncHandler");
const { assertObjectId } = require("../utils/objectId");

const emptyToUndefined = (val) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const listAuditLogsQuerySchema = z
  .object({
    targetType: z.preprocess(
      emptyToUndefined,
      z.string().trim().min(1).optional()
    ),
    targetId: z.preprocess(
      emptyToUndefined,
      z.string().trim().min(1).optional()
    ),
    action: z.preprocess(
      emptyToUndefined,
      z.string().trim().min(1).optional()
    ),
    page: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().positive().default(1)
    ),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().positive().max(100).default(20)
    ),
  })
  .strict();

const listAuditLogs = asyncHandler(async (req, res) => {
  const { targetType, targetId, action, page, limit } = req.query;
  const filter = {};

  if (targetType) {
    filter.targetType = targetType;
  }
  if (targetId) {
    assertObjectId(targetId);
    filter.targetId = targetId;
  }
  if (action) {
    filter.action = action;
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("actor", "name email role"),
    AuditLog.countDocuments(filter),
  ]);

  const items = logs.map((log) => ({
    id: log._id,
    actor:
      log.actor && typeof log.actor === "object" && log.actor._id
        ? {
            id: log.actor._id,
            name: log.actor.name,
            email: log.actor.email,
            role: log.actor.role,
          }
        : log.actor,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    reason: log.reason || null,
    meta: log.meta || null,
    createdAt: log.createdAt,
  }));

  res.json({
    success: true,
    data: {
      logs: items,
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

module.exports = {
  listAuditLogsQuerySchema,
  listAuditLogs,
};
