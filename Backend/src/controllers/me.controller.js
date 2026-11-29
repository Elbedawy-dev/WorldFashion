const { z } = require("zod");
const ShopFollow = require("../models/ShopFollow");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { MAX_USER_ADDRESSES } = require("../config/platform");
const { assertObjectId } = require("../utils/objectId");
const { toPublicShop } = require("../utils/serializers");

const EGYPTIAN_MOBILE = /^01\d{9}$/;

const listFollowingQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  })
  .strict();

const createAddressSchema = z
  .object({
    label: z.string().trim().min(1).max(50),
    city: z.string().trim().min(1).max(100),
    area: z.string().trim().max(100).optional().default(""),
    street: z.string().trim().min(1).max(200),
    notes: z.string().trim().max(300).optional().default(""),
    phone: z.string().trim().regex(EGYPTIAN_MOBILE).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

const updateAddressSchema = z
  .object({
    label: z.string().trim().min(1).max(50).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    area: z.string().trim().max(100).optional(),
    street: z.string().trim().min(1).max(200).optional(),
    notes: z.string().trim().max(300).optional(),
    phone: z.string().trim().regex(EGYPTIAN_MOBILE).nullable().optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

function formatAddress(addr) {
  return {
    id: addr._id,
    label: addr.label,
    city: addr.city,
    area: addr.area || "",
    street: addr.street,
    notes: addr.notes || "",
    phone: addr.phone || null,
    isDefault: Boolean(addr.isDefault),
  };
}

function enforceSingleDefault(addresses, preferredId = null) {
  if (!addresses || addresses.length === 0) {
    return;
  }

  let defaultIdx = -1;
  if (preferredId) {
    defaultIdx = addresses.findIndex(
      (a) => a._id && a._id.toString() === preferredId.toString()
    );
  }
  if (defaultIdx === -1) {
    defaultIdx = addresses.findIndex((a) => Boolean(a.isDefault));
  }
  if (defaultIdx === -1) {
    defaultIdx = 0;
  }

  for (let i = 0; i < addresses.length; i += 1) {
    addresses[i].isDefault = i === defaultIdx;
  }
}

const listFollowing = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;

  const [facet] = await ShopFollow.aggregate([
    { $match: { user: req.user._id } },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "shops",
        localField: "shop",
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

  res.json({
    success: true,
    data: {
      shops: items.map((entry) =>
        toPublicShop(entry.shopDoc, { isFollowing: true })
      ),
      page,
      limit,
      total,
    },
  });
});

const listAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const addresses = (user?.addresses || []).map(formatAddress);

  res.json({
    success: true,
    data: {
      addresses,
    },
  });
});

const createAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!Array.isArray(user.addresses)) {
    user.addresses = [];
  }

  if (user.addresses.length >= MAX_USER_ADDRESSES) {
    throw new AppError(409, CODES.ADDRESS_LIMIT_REACHED);
  }

  const shouldBeDefault =
    user.addresses.length === 0 || req.body.isDefault === true;

  user.addresses.push({
    label: req.body.label,
    city: req.body.city,
    area: req.body.area || "",
    street: req.body.street,
    notes: req.body.notes || "",
    phone: req.body.phone,
    isDefault: shouldBeDefault,
  });

  const created = user.addresses[user.addresses.length - 1];
  enforceSingleDefault(user.addresses, shouldBeDefault ? created._id : null);

  await user.save();

  res.status(201).json({
    success: true,
    data: {
      address: formatAddress(created),
      addresses: user.addresses.map(formatAddress),
    },
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  assertObjectId(req.params.addressId);

  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new AppError(404, CODES.ADDRESS_NOT_FOUND);
  }

  if (req.body.label !== undefined) address.label = req.body.label;
  if (req.body.city !== undefined) address.city = req.body.city;
  if (req.body.area !== undefined) address.area = req.body.area;
  if (req.body.street !== undefined) address.street = req.body.street;
  if (req.body.notes !== undefined) address.notes = req.body.notes;
  if (req.body.phone !== undefined) {
    address.phone = req.body.phone === null ? undefined : req.body.phone;
  }

  let preferredDefaultId = null;
  if (req.body.isDefault === true) {
    preferredDefaultId = address._id;
  } else if (req.body.isDefault === false && address.isDefault) {
    address.isDefault = false;
    const fallback = user.addresses.find(
      (a) => a._id.toString() !== address._id.toString()
    );
    preferredDefaultId = fallback ? fallback._id : address._id;
  }

  enforceSingleDefault(user.addresses, preferredDefaultId);
  await user.save();

  res.json({
    success: true,
    data: {
      address: formatAddress(address),
      addresses: user.addresses.map(formatAddress),
    },
  });
});

const deleteAddress = asyncHandler(async (req, res) => {
  assertObjectId(req.params.addressId);

  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new AppError(404, CODES.ADDRESS_NOT_FOUND);
  }

  address.deleteOne();
  enforceSingleDefault(user.addresses);
  await user.save();

  res.json({
    success: true,
    data: {
      addresses: user.addresses.map(formatAddress),
    },
  });
});

module.exports = {
  listFollowingQuerySchema,
  createAddressSchema,
  updateAddressSchema,
  listFollowing,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
