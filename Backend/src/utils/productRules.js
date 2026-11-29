const AppError = require("./AppError");
const CODES = require("../constants/codes");
const { requiredMeasurements } = require("../config/measurements");

function variantKey(variant) {
  return `${variant.color}::${variant.size}`;
}

function assertUniqueVariants(variants) {
  const seen = new Set();
  for (const variant of variants) {
    const key = variantKey(variant);
    if (seen.has(key)) {
      throw new AppError(409, CODES.DUPLICATE_VARIANT);
    }
    seen.add(key);
  }
}

function assertRequiredMeasurements(productType, variants) {
  const required = requiredMeasurements(productType);
  if (!required.length) {
    return;
  }

  const details = [];
  for (const variant of variants) {
    const measurements = variant.measurements || {};
    const missing = required.filter(
      (key) =>
        measurements[key] === undefined ||
        measurements[key] === null ||
        typeof measurements[key] !== "number" ||
        !(measurements[key] > 0)
    );
    if (missing.length) {
      details.push({
        color: variant.color,
        size: variant.size,
        keys: missing,
      });
    }
  }

  if (details.length) {
    throw new AppError(400, CODES.MEASUREMENTS_REQUIRED, details);
  }
}

function assertProductVariants(productType, variants) {
  assertUniqueVariants(variants);
  assertRequiredMeasurements(productType, variants);
}

function isPublishable(product) {
  const images = product.images || [];
  const variants = product.variants || [];
  return (
    images.length >= 1 &&
    variants.length >= 1 &&
    variants.every((variant) => Number(variant.stock) >= 0)
  );
}

module.exports = {
  variantKey,
  assertUniqueVariants,
  assertRequiredMeasurements,
  assertProductVariants,
  isPublishable,
};
