const VerificationDocument = require("../models/VerificationDocument");
const DocumentAccessLog = require("../models/DocumentAccessLog");
const Shop = require("../models/Shop");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { TERMS_VERSION } = require("../config/platform");
const {
  assertDocumentFile,
  sanitizeFilename,
} = require("../utils/fileValidation");
const {
  encrypt,
  upload,
  download,
} = require("../services/privateStorage.service");
const { assertObjectId } = require("../utils/objectId");

const ALLOWED_TYPES = ["commercial_register", "tax_card", "shop_photo"];

function assertDocumentsEditable(shop) {
  if (shop.status !== "pending" && shop.status !== "rejected") {
    throw new AppError(409, CODES.DOCUMENTS_LOCKED);
  }
}

const uploadDocument = asyncHandler(async (req, res) => {
  assertDocumentsEditable(req.shop);

  const consent = req.body.consent;
  if (consent !== "true" && consent !== true) {
    throw new AppError(400, CODES.CONSENT_REQUIRED);
  }

  const type = req.body.type;
  if (!type || !ALLOWED_TYPES.includes(type)) {
    throw new AppError(400, CODES.VALIDATION_ERROR, [
      { field: "type", code: CODES.INVALID_TYPE },
    ]);
  }

  const mime = assertDocumentFile(req.file);

  const { ciphertext, iv, authTag } = encrypt(req.file.buffer);
  const { publicId } = await upload(ciphertext);

  await VerificationDocument.updateMany(
    { shop: req.shop._id, type, isCurrent: true },
    { $set: { isCurrent: false } }
  );

  const clientIp = req.ip || req.connection?.remoteAddress || "unknown";

  const doc = await VerificationDocument.create({
    shop: req.shop._id,
    uploadedBy: req.user._id,
    type,
    storage: {
      publicId,
      iv,
      authTag,
    },
    originalMime: mime,
    originalName: sanitizeFilename(req.file.originalname),
    size: req.file.size || req.file.buffer.length,
    consent: {
      termsVersion: TERMS_VERSION,
      acceptedAt: new Date(),
      ip: clientIp,
    },
    isCurrent: true,
  });

  res.status(201).json({
    success: true,
    data: {
      document: doc.toMetadataJSON(),
    },
  });
});

const getMyDocuments = asyncHandler(async (req, res) => {
  assertDocumentsEditable(req.shop);

  const docs = await VerificationDocument.find({
    shop: req.shop._id,
    isCurrent: true,
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: {
      documents: docs.map((d) => d.toMetadataJSON()),
    },
  });
});

const getShopDocuments = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const shop = await Shop.findById(req.params.id);
  if (!shop) {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  const docs = await VerificationDocument.find({ shop: shop._id }).sort({
    createdAt: -1,
  });

  res.json({
    success: true,
    data: {
      documents: docs.map((d) => d.toMetadataJSON()),
    },
  });
});

const getDocumentFile = asyncHandler(async (req, res) => {
  assertObjectId(req.params.docId);

  const doc = await VerificationDocument.findById(req.params.docId).select(
    "+storage"
  );
  if (!doc) {
    throw new AppError(404, CODES.DOCUMENT_NOT_FOUND);
  }

  const clientIp = req.ip || req.connection?.remoteAddress || "unknown";
  await DocumentAccessLog.create({
    admin: req.user._id,
    document: doc._id,
    shop: doc.shop,
    action: "VIEW",
    ip: clientIp,
    userAgent: req.headers["user-agent"] || "",
  });

  const decryptedBuffer = await download(doc.storage);

  res.setHeader("Content-Type", doc.originalMime);
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${doc.originalName}"`
  );
  res.setHeader("Cache-Control", "no-store");
  res.send(decryptedBuffer);
});

const getDocumentAccessLogs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.shop) {
    assertObjectId(req.query.shop);
    filter.shop = req.query.shop;
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit, 10) || 20)
  );
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    DocumentAccessLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("admin", "name email role")
      .populate("document", "type originalName originalMime"),
    DocumentAccessLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      logs,
      page,
      limit,
      total,
    },
  });
});

module.exports = {
  assertDocumentsEditable,
  uploadDocument,
  getMyDocuments,
  getShopDocuments,
  getDocumentFile,
  getDocumentAccessLogs,
};
