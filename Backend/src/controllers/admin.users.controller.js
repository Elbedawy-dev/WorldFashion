const { z } = require("zod");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const { logAudit } = require("../utils/audit");

const egyptianMobile = /^01\d{9}$/;

const createAdminUserSchema = z
  .object({
    name: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().regex(egyptianMobile),
    password: z.string().min(8),
    role: z.enum(["support", "admin"]),
  })
  .strict();

const listUsersQuerySchema = z
  .object({
    role: z.enum(["customer", "merchant", "admin", "support"]).optional(),
    q: z.string().trim().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();

const updateUserActiveSchema = z
  .object({
    isActive: z.boolean(),
    reason: z.string().trim().min(1).optional(),
  })
  .strict();

function serializeUserForRole(user, role) {
  if (role === "support") {
    return {
      id: user._id || user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
  return typeof user.toPublicJSON === "function" ? user.toPublicJSON() : user;
}

const createAdminUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;

  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new AppError(409, CODES.EMAIL_TAKEN);
  }

  const existingPhone = await User.findOne({ phone });
  if (existingPhone) {
    throw new AppError(409, CODES.PHONE_TAKEN);
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
  });

  await logAudit({
    actor: req.user.id,
    action: "USER_CREATED",
    targetType: "User",
    targetId: user._id,
    meta: { email: user.email, role: user.role },
  });

  res.status(201).json({
    success: true,
    data: {
      user: user.toPublicJSON(),
    },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { role, q, page, limit } = req.query;

  const filter = {};
  if (role) {
    filter.role = role;
  }
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const serialized = users.map((u) => serializeUserForRole(u, req.user?.role));

  res.json({
    success: true,
    data: {
      users: serialized,
      items: serialized,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  res.json({
    success: true,
    data: {
      user: serializeUserForRole(user, req.user?.role),
    },
  });
});

const updateUserActive = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const { isActive, reason } = req.body;

  const currentUserId = String(req.user._id || req.user.id);
  if (String(req.params.id) === currentUserId && !isActive) {
    throw new AppError(400, CODES.CANNOT_DEACTIVATE_SELF, [
      { message: "Admins cannot deactivate their own account" },
    ]);
  }

  const user = await User.findById(req.params.id).select("+refreshTokens");
  if (!user) {
    throw new AppError(404, CODES.NOT_FOUND);
  }

  user.isActive = isActive;
  if (!isActive) {
    user.refreshTokens = [];
  }
  await user.save();

  await logAudit({
    actor: req.user.id,
    action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
    targetType: "User",
    targetId: user._id,
    reason: reason || null,
    meta: {
      isActive,
      reason: reason || null,
    },
  });

  res.json({
    success: true,
    data: {
      user: user.toPublicJSON(),
    },
  });
});

module.exports = {
  createAdminUserSchema,
  listUsersQuerySchema,
  updateUserActiveSchema,
  createAdminUser,
  listUsers,
  getUserById,
  updateUserActive,
};

