const env = require("../config/env");
const connectDb = require("../config/db");
const User = require("../models/User");

async function seedAdmin() {
  const required = [
    "ADMIN_EMAIL",
    "ADMIN_PHONE",
    "ADMIN_PASSWORD",
    "ADMIN_NAME",
  ];
  const missing = required.filter((key) => {
    const value = env[key];
    return value === undefined || String(value).trim() === "";
  });

  if (missing.length > 0) {
    console.error(`Missing required env vars: ${missing.join(", ")}`);
    process.exit(1);
  }

  await connectDb();

  const existing = await User.findOne({
    email: env.ADMIN_EMAIL.trim().toLowerCase(),
  });

  if (existing) {
    process.exit(0);
  }

  await User.create({
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL,
    phone: env.ADMIN_PHONE,
    password: env.ADMIN_PASSWORD,
    role: "admin",
  });

  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
