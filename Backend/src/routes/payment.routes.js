const express = require("express");
const validate = require("../middlewares/validate");
const {
  mockConfirmSchema,
  handleMockConfirm,
  handlePaymobWebhook,
} = require("../controllers/payment.controller");

const router = express.Router();

// Mock confirmation: only in non-production
router.post("/mock/confirm", validate(mockConfirmSchema), handleMockConfirm);

// Paymob webhook: public, signature verified
router.post("/paymob/webhook", handlePaymobWebhook);

module.exports = router;
