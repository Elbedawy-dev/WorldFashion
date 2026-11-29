const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

process.env.NODE_ENV = process.env.NODE_ENV || "development";

const REQUIRED = [
  "NODE_ENV",
  "PORT",
  "MONGO_URI",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "CLIENT_ORIGIN",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "DOCS_ENCRYPTION_KEY",
];

const missing = REQUIRED.filter((key) => {
  const value = process.env[key];
  return value === undefined || String(value).trim() === "";
});

if (missing.length > 0) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}

if (!/^[0-9a-fA-F]{64}$/.test(process.env.DOCS_ENCRYPTION_KEY)) {
  console.error(
    "DOCS_ENCRYPTION_KEY must be exactly 64 hexadecimal characters"
  );
  process.exit(1);
}

const paymentProvider = process.env.PAYMENT_PROVIDER || (process.env.NODE_ENV === "production" ? "paymob" : "mock");
if (process.env.NODE_ENV === "production" && paymentProvider === "mock") {
  console.error("Mock payment provider is not allowed in production");
  process.exit(1);
}

const otpProvider = (process.env.OTP_PROVIDER || "console").trim().toLowerCase();
const requirePhoneOtp =
  String(process.env.REQUIRE_PHONE_OTP || "false").trim().toLowerCase() === "true";

if (
  process.env.NODE_ENV === "production" &&
  requirePhoneOtp &&
  otpProvider === "console"
) {
  console.error(
    "Console OTP provider is not allowed in production when REQUIRE_PHONE_OTP=true"
  );
  process.exit(1);
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV,
  PORT: Number(process.env.PORT),
  MONGO_URI: process.env.MONGO_URI,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  ACCESS_TTL: process.env.ACCESS_TTL || "15m",
  REFRESH_TTL: process.env.REFRESH_TTL || "30d",
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  DOCS_ENCRYPTION_KEY: process.env.DOCS_ENCRYPTION_KEY,
  ADMIN_NAME: process.env.ADMIN_NAME,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PHONE: process.env.ADMIN_PHONE,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  PAYMENT_PROVIDER: paymentProvider,
  PAYMOB_API_KEY: process.env.PAYMOB_API_KEY || "",
  PAYMOB_SECRET_KEY: process.env.PAYMOB_SECRET_KEY || "",
  PAYMOB_PUBLIC_KEY: process.env.PAYMOB_PUBLIC_KEY || "",
  PAYMOB_INTEGRATION_ID: process.env.PAYMOB_INTEGRATION_ID || "",
  PAYMOB_HMAC_SECRET: process.env.PAYMOB_HMAC_SECRET || "",
  PAYMOB_BASE_URL: (process.env.PAYMOB_BASE_URL || "https://accept.paymob.com").replace(/\/$/, ""),
  PAYMOB_IFRAME_ID: process.env.PAYMOB_IFRAME_ID || "",
  OTP_PROVIDER: otpProvider,
  REQUIRE_PHONE_OTP: requirePhoneOtp,
};
