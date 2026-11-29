const { z } = require("zod");
const Report = require("../models/Report");
const Conversation = require("../models/Conversation");
const Shop = require("../models/Shop");
const Violation = require("../models/Violation");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { logAudit } = require("../utils/audit");
const { addViolation } = require("../services/violations.service");
const { REPORT_TARGET_TYPES } = Report;
const { fromPiasters } = require("../utils/money");

// ── User: Create Report ──────────────────────────────────────────────────────

const createReportSchema = z
  .object({
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: z.string().trim().min(1),
    reasonCode: z.string().trim().min(1),
    details: z.string().trim().max(500).optional(),
  })
  .strict();

const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reasonCode, details } = req.body;
  assertObjectId(targetId);

  const report = await Report.create({
    reporter: req.user.id,
    targetType,
    targetId,
    reasonCode,
    details: details || "",
  });

  res.status(201).json({
    success: true,
    data: {
      report: {
        id: report._id,
        targetType: report.targetType,
        targetId: report.targetId,
        reasonCode: report.reasonCode,
        status: report.status,
        createdAt: report.createdAt,
      },
    },
  });
});

// ── Admin/Support: List & Resolve Reports ────────────────────────────────────

const listAdminReportsQuerySchema = z
  .object({
    status: z.enum(["open", "resolved"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const listAdminReports = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("reporter", "name email")
      .populate("resolvedBy", "name email"),
    Report.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items: reports, page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

const resolveReportSchema = z
  .object({
    resolution: z.string().trim().min(1),
    createViolation: z.boolean().optional(),
  })
  .strict();

const resolveReport = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const { resolution, createViolation } = req.body;

  if (createViolation && req.user.role !== "admin") {
    throw new AppError(403, CODES.FORBIDDEN);
  }

  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError(404, CODES.NOT_FOUND);
  if (report.status === "resolved") {
    return res.json({ success: true, data: { report } });
  }

  report.status = "resolved";
  report.resolution = resolution;
  report.resolvedBy = req.user.id;
  report.resolvedAt = new Date();
  await report.save();

  await logAudit({
    actor: req.user.id,
    action: "REPORT_RESOLVED",
    targetType: "Report",
    targetId: report._id,
    meta: { resolution, targetType: report.targetType, targetId: report.targetId },
  });

  // Admin-only: optionally create a manual violation against the shop
  if (createViolation && req.user.role === "admin") {
    let shopId = null;
    if (report.targetType === "shop") {
      shopId = report.targetId;
    } else if (report.targetType === "conversation") {
      const conv = await Conversation.findById(report.targetId);
      if (conv) shopId = conv.shop;
    } else if (report.targetType === "message") {
      const msg = await (require("../models/Message")).findById(report.targetId);
      if (msg) {
        const conv = await Conversation.findById(msg.conversation);
        if (conv) shopId = conv.shop;
      }
    } else if (report.targetType === "return") {
      const ret = await (require("../models/ReturnRequest")).findById(report.targetId);
      if (ret) shopId = ret.shop;
    }

    if (shopId) {
      await addViolation(shopId, {
        type: "ADMIN_MANUAL",
        points: 1,
        note: `From report ${report._id}: ${resolution}`,
        createdBy: req.user.id,
      }).catch(() => {});
    }
  }

  res.json({ success: true, data: { report } });
});

// ── Admin/Support: View conversation tied to a report ────────────────────────

const getReportConversation = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const report = await Report.findById(req.params.id);
  if (!report || report.targetType !== "conversation") {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  if (report.status !== "open") {
    throw new AppError(403, CODES.FORBIDDEN);
  }

  const conversation = await Conversation.findById(report.targetId)
    .populate("customer", "name email")
    .populate("shop", "name");

  if (!conversation) throw new AppError(404, CODES.CONVERSATION_NOT_FOUND);

  await logAudit({
    actor: req.user.id,
    action: "REPORT_CONVERSATION_VIEWED",
    targetType: "Report",
    targetId: report._id,
    meta: { conversationId: conversation._id },
  });

  const Message = require("../models/Message");
  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(200);

  res.json({
    success: true,
    data: { conversation, messages },
  });
});

module.exports = {
  createReportSchema,
  createReport,
  listAdminReportsQuerySchema,
  listAdminReports,
  resolveReportSchema,
  resolveReport,
  getReportConversation,
};
