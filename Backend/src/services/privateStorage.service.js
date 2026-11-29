const crypto = require("crypto");
const https = require("https");
const http = require("http");
const { URL } = require("url");
const cloudinary = require("../config/cloudinary");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");

function encryptionKey() {
  return Buffer.from(env.DOCS_ENCRYPTION_KEY, "hex");
}

function encrypt(buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext,
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
  };
}

function decrypt({ ciphertext, iv, authTag }) {
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(iv, "hex")
    );
    decipher.setAuthTag(Buffer.from(authTag, "hex"));
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    throw new AppError(500, CODES.DOCUMENT_CORRUPTED);
  }
}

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

async function upload(ciphertext) {
  const publicId = crypto.randomUUID();
  const result = await uploadStream(ciphertext, {
    resource_type: "raw",
    type: "authenticated",
    folder: "worldfashion/verification",
    public_id: publicId,
  });
  return { publicId: result.public_id };
}

function getBuffer(urlString) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const client = url.protocol === "http:" ? http : https;
    const req = client.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        getBuffer(res.headers.location).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new AppError(500, CODES.INTERNAL_ERROR));
        return;
      }
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}

async function download({ publicId, iv, authTag }) {
  const url = cloudinary.url(publicId, {
    resource_type: "raw",
    type: "authenticated",
    sign_url: true,
    secure: true,
  });
  const ciphertext = await getBuffer(url);
  return decrypt({ ciphertext, iv, authTag });
}

module.exports = {
  encrypt,
  decrypt,
  upload,
  download,
};
