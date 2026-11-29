const crypto = require("crypto");
const sharp = require("sharp");
const cloudinary = require("../config/cloudinary");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

function uploadStream(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) {
        return reject(err);
      }
      resolve(result);
    });
    stream.end(buffer);
  });
}

async function processDisplayImage(buffer) {
  try {
    return await sharp(buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new AppError(400, CODES.FILE_TYPE_NOT_ALLOWED);
  }
}

async function uploadShopImage(buffer) {
  const processed = await processDisplayImage(buffer);
  const publicId = crypto.randomUUID();
  const result = await uploadStream(processed, {
    resource_type: "image",
    folder: "worldfashion/shops",
    public_id: publicId,
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

async function uploadProductImage(buffer) {
  const processed = await processDisplayImage(buffer);
  const publicId = crypto.randomUUID();
  const result = await uploadStream(processed, {
    resource_type: "image",
    folder: "worldfashion/products",
    public_id: publicId,
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

async function destroyShopImage(publicId) {
  if (!publicId) {
    return;
  }
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}

module.exports = {
  processDisplayImage,
  uploadShopImage,
  uploadProductImage,
  destroyShopImage,
};
