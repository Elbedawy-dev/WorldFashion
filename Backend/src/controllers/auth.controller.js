const { z } = require("zod");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const env = require("../config/env");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashRefreshToken,
  ttlToDate,
} = require("../utils/token");

const egyptianMobile = /^01\d{9}$/;
const ROLES = ["customer", "merchant", "admin", "support"];

const registerSchema = z
  .object({
    name: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().regex(egyptianMobile),
    password: z.string().min(8),
    role: z.enum(ROLES).optional().default("customer"),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1),
  })
  .strict();

const refreshSchema = z
  .object({
    refreshToken: z.string().min(1),
  })
  .strict();

const logoutSchema = z
  .object({
    refreshToken: z.string().min(1),
  })
  .strict();

const updateMeSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    phone: z.string().trim().regex(egyptianMobile).optional(),
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
  })
  .strict();

function toPublicUser(user) {
  return user.toPublicJSON();
}

async function issueTokenPair(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashRefreshToken(refreshToken);

  if (!Array.isArray(user.refreshTokens)) {
    user.refreshTokens = [];
  }

  user.refreshTokens.push({
    tokenHash,
    expiresAt: ttlToDate(env.REFRESH_TTL),
  });
  await user.save();

  return { accessToken, refreshToken };
}

function readRefreshPayload(refreshToken) {
  try {
    return verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new AppError(401, CODES.INVALID_REFRESH_TOKEN);
  }
}

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;

  const assignedRole =
    env.NODE_ENV === "production" ? "customer" : role || "customer";

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: assignedRole,
  });

  const tokens = await issueTokenPair(user);

  res.status(201).json({
    success: true,
    data: {
      user: toPublicUser(user),
      ...tokens,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password +refreshTokens");
  if (!user) {
    throw new AppError(401, CODES.INVALID_CREDENTIALS);
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new AppError(401, CODES.INVALID_CREDENTIALS);
  }

  if (!user.isActive) {
    throw new AppError(403, CODES.ACCOUNT_DISABLED);
  }

  const tokens = await issueTokenPair(user);

  res.json({
    success: true,
    data: {
      user: toPublicUser(user),
      ...tokens,
    },
  });
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const payload = readRefreshPayload(refreshToken);

  const user = await User.findById(payload.sub).select("+refreshTokens");
  if (!user) {
    throw new AppError(401, CODES.INVALID_REFRESH_TOKEN);
  }

  const tokenHash = hashRefreshToken(refreshToken);
  const now = new Date();
  const storedIndex = user.refreshTokens.findIndex(
    (entry) => entry.tokenHash === tokenHash && entry.expiresAt > now
  );

  if (storedIndex === -1) {
    throw new AppError(401, CODES.INVALID_REFRESH_TOKEN);
  }

  user.refreshTokens.splice(storedIndex, 1);
  const tokens = await issueTokenPair(user);

  res.json({
    success: true,
    data: tokens,
  });
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const payload = readRefreshPayload(refreshToken);

  const user = await User.findById(payload.sub).select("+refreshTokens");
  if (user) {
    const tokenHash = hashRefreshToken(refreshToken);
    user.refreshTokens = user.refreshTokens.filter(
      (entry) => entry.tokenHash !== tokenHash
    );
    await user.save();
  }

  res.json({
    success: true,
    data: {},
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: toPublicUser(req.user),
    },
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  if (phone !== undefined && phone !== user.phone) {
    const taken = await User.exists({ phone, _id: { $ne: user._id } });
    if (taken) {
      throw new AppError(409, CODES.PHONE_TAKEN);
    }
    user.phone = phone;
  }

  if (name !== undefined) {
    user.name = name;
  }

  try {
    await user.save();
  } catch (err) {
    if (err.code === 11000 && err.keyValue && "phone" in err.keyValue) {
      throw new AppError(409, CODES.PHONE_TAKEN);
    }
    throw err;
  }

  res.json({
    success: true,
    data: {
      user: toPublicUser(user),
    },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select(
    "+password +refreshTokens"
  );
  if (!user) {
    throw new AppError(401, CODES.UNAUTHORIZED);
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError(400, CODES.WRONG_PASSWORD);
  }

  user.password = newPassword;
  user.refreshTokens = [];
  const tokens = await issueTokenPair(user);

  res.json({
    success: true,
    data: tokens,
  });
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  updateMeSchema,
  changePasswordSchema,
  register,
  login,
  refresh,
  logout,
  me,
  updateMe,
  changePassword,
};
