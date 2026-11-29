const assert = require("assert");
const mongoose = require("mongoose");
const CODES = require("../src/constants/codes");
const ReturnRequest = require("../src/models/ReturnRequest");
const Review = require("../src/models/Review");
const Report = require("../src/models/Report");
const Product = require("../src/models/Product");
const Shop = require("../src/models/Shop");
const { toPublicProduct, toPublicShop } = require("../src/utils/serializers");
const { formatReviewerName } = require("../src/controllers/review.controller");

console.log("Starting Returns & Reviews Self-Check...");

// 1. Verify Error Codes
assert(CODES.RETURN_NOT_ELIGIBLE === "RETURN_NOT_ELIGIBLE", "Missing RETURN_NOT_ELIGIBLE");
assert(CODES.RETURN_NOT_FOUND === "RETURN_NOT_FOUND", "Missing RETURN_NOT_FOUND");
assert(CODES.REVIEW_NOT_ALLOWED === "REVIEW_NOT_ALLOWED", "Missing REVIEW_NOT_ALLOWED");
assert(CODES.REVIEW_ALREADY_EXISTS === "REVIEW_ALREADY_EXISTS", "Missing REVIEW_ALREADY_EXISTS");
assert(CODES.REVIEW_NOT_FOUND === "REVIEW_NOT_FOUND", "Missing REVIEW_NOT_FOUND");
console.log("✅ Error codes verified");

// 2. Report targetType enum includes "return"
assert(Report.REPORT_TARGET_TYPES.includes("return"), "REPORT_TARGET_TYPES must include 'return'");
console.log("✅ Report targetType includes 'return'");

// 3. ReturnRequest Model validations
assert.deepStrictEqual(
  ReturnRequest.RETURN_REASON_CODES,
  ["WRONG_SIZE", "DEFECTIVE", "NOT_AS_DESCRIBED", "CHANGED_MIND", "OTHER"],
  "Return reason codes mismatch"
);
assert.deepStrictEqual(
  ReturnRequest.RETURN_STATUSES,
  ["requested", "approved", "rejected", "received", "refunded"],
  "Return statuses mismatch"
);

const fakeObjId = new mongoose.Types.ObjectId();
const fakeReturnDoc = new ReturnRequest({
  subOrder: fakeObjId,
  order: fakeObjId,
  customer: fakeObjId,
  shop: fakeObjId,
  items: [
    {
      itemIndex: 0,
      variantId: fakeObjId,
      product: fakeObjId,
      qty: 2,
      reasonCode: "WRONG_SIZE",
    },
  ],
  reasonCode: "WRONG_SIZE",
  details: "Size didn't fit",
  status: "requested",
  refundAmount: 5000,
  restock: false,
});

const returnValError = fakeReturnDoc.validateSync();
assert(!returnValError, `ReturnRequest validation failed: ${returnValError?.message}`);
console.log("✅ ReturnRequest schema validation passed");

// 4. Review Model validations
const fakeReviewDoc = new Review({
  user: fakeObjId,
  shop: fakeObjId,
  product: fakeObjId,
  subOrder: fakeObjId,
  rating: 5,
  comment: "Great quality!",
});

const reviewValError = fakeReviewDoc.validateSync();
assert(!reviewValError, `Review validation failed: ${reviewValError?.message}`);

const invalidReviewDoc = new Review({
  user: fakeObjId,
  shop: fakeObjId,
  product: fakeObjId,
  subOrder: fakeObjId,
  rating: 6, // invalid > 5
});
assert(invalidReviewDoc.validateSync(), "Review rating > 5 should fail validation");
console.log("✅ Review schema validation passed");

// 5. Reviewer name formatting (first name + initial only)
assert.strictEqual(formatReviewerName("Ahmed Ali"), "Ahmed A.");
assert.strictEqual(formatReviewerName("Moaaz"), "Moaaz");
assert.strictEqual(formatReviewerName("John Ronald Reuel Tolkien"), "John R.");
assert.strictEqual(formatReviewerName(""), "Anonymous");
assert.strictEqual(formatReviewerName(null), "Anonymous");
console.log("✅ Reviewer name formatting verified (first name + initial only)");

// 6. Serializers check (ratingAvg & ratingCount)
const sampleProd = {
  _id: fakeObjId,
  shop: fakeObjId,
  name: { ar: "قميص", en: "Shirt" },
  variants: [],
  ratingAvg: 4.5,
  ratingCount: 12,
};
const serializedProd = toPublicProduct(sampleProd);
assert.strictEqual(serializedProd.ratingAvg, 4.5);
assert.strictEqual(serializedProd.ratingCount, 12);

const sampleShop = {
  _id: fakeObjId,
  name: { ar: "متجر الأزياء" },
  address: { city: "Cairo" },
  ratingAvg: 4.8,
  ratingCount: 25,
};
const serializedShop = toPublicShop(sampleShop);
assert.strictEqual(serializedShop.ratingAvg, 4.8);
assert.strictEqual(serializedShop.ratingCount, 25);
console.log("✅ Public serializers include ratingAvg and ratingCount");

console.log("All returns and reviews self-checks passed successfully! 🎉");
