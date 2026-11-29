const AppError = require("./AppError");
const CODES = require("../constants/codes");
const {
  MAX_DOC_SIZE_MB,
  MAX_IMAGE_SIZE_MB,
} = require("../config/platform");

const MIME = {
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  webp: "image/webp",
};

const DOCUMENT_MIMES = new Set([MIME.jpeg, MIME.png, MIME.pdf]);
const IMAGE_MIMES = new Set([MIME.jpeg, MIME.png, MIME.webp]);

function bytesMatch(buffer, offset, expected) {
  if (buffer.length < offset + expected.length) {
    return false;
  }
  for (let i = 0; i < expected.length; i += 1) {
    if (buffer[offset + i] !== expected[i]) {
      return false;
    }
  }
  return true;
}

function detectMimeFromMagic(buffer) {
  if (!buffer || buffer.length < 4) {
    return null;
  }

  if (bytesMatch(buffer, 0, [0xff, 0xd8, 0xff])) {
    return MIME.jpeg;
  }
  if (bytesMatch(buffer, 0, [0x89, 0x50, 0x4e, 0x47])) {
    return MIME.png;
  }
  if (bytesMatch(buffer, 0, [0x25, 0x50, 0x44, 0x46])) {
    return MIME.pdf;
  }
  if (
    buffer.length >= 12 &&
    bytesMatch(buffer, 0, [0x52, 0x49, 0x46, 0x46]) &&
    bytesMatch(buffer, 8, [0x57, 0x45, 0x42, 0x50])
  ) {
    return MIME.webp;
  }

  return null;
}

function assertFilePresent(file) {
  if (!file || !file.buffer || !file.buffer.length) {
    throw new AppError(400, CODES.FILE_REQUIRED);
  }
}

function assertFileSize(buffer, maxMb) {
  if (buffer.length > maxMb * 1024 * 1024) {
    throw new AppError(400, CODES.FILE_TOO_LARGE);
  }
}

function assertDocumentFile(file) {
  assertFilePresent(file);
  assertFileSize(file.buffer, MAX_DOC_SIZE_MB);
  const mime = detectMimeFromMagic(file.buffer);
  if (!mime || !DOCUMENT_MIMES.has(mime)) {
    throw new AppError(400, CODES.FILE_TYPE_NOT_ALLOWED);
  }
  return mime;
}

function assertDisplayImageFile(file) {
  assertFilePresent(file);
  assertFileSize(file.buffer, MAX_IMAGE_SIZE_MB);
  const mime = detectMimeFromMagic(file.buffer);
  if (!mime || !IMAGE_MIMES.has(mime)) {
    throw new AppError(400, CODES.FILE_TYPE_NOT_ALLOWED);
  }
  return mime;
}

function sanitizeFilename(name) {
  const base = String(name || "file").replace(/\\/g, "/").split("/").pop();
  const cleaned = base.replace(/[^\w.\-() ]+/g, "_").trim();
  return (cleaned || "file").slice(0, 120);
}

module.exports = {
  MIME,
  detectMimeFromMagic,
  assertDocumentFile,
  assertDisplayImageFile,
  sanitizeFilename,
};
