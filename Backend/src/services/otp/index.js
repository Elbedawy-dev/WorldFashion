const crypto = require("crypto");
const env = require("../../config/env");
const AppError = require("../../utils/AppError");
const CODES = require("../../constants/codes");
const { OtpProvider, assertOtpProvider } = require("./provider.interface");
const consoleProvider = require("./console.provider");

const providers = {
  console: consoleProvider,
};

function registerOtpProvider(name, provider) {
  const key = String(name || "").trim().toLowerCase();
  if (!key) {
    throw new Error("OTP provider name is required");
  }
  providers[key] = assertOtpProvider(provider);
}

function getOtpProvider(name = env.OTP_PROVIDER) {
  const key = String(name || "console").trim().toLowerCase();
  const provider = providers[key];
  if (!provider) {
    throw new AppError(500, CODES.OTP_PROVIDER_UNSUPPORTED);
  }
  return assertOtpProvider(provider);
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtpCode(code) {
  return crypto
    .createHmac("sha256", env.JWT_ACCESS_SECRET)
    .update(String(code))
    .digest("hex");
}

function verifyOtpCode(code, expectedHash) {
  if (typeof code !== "string" || typeof expectedHash !== "string") {
    return false;
  }
  const actualBuf = Buffer.from(hashOtpCode(code), "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

module.exports = {
  OtpProvider,
  assertOtpProvider,
  registerOtpProvider,
  getOtpProvider,
  generateOtpCode,
  hashOtpCode,
  verifyOtpCode,
};
