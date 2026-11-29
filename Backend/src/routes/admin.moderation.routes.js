const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  listAdminReportsQuerySchema,
  listAdminReports,
  resolveReportSchema,
  resolveReport,
  getReportConversation,
} = require("../controllers/report.controller");
const {
  listViolationsQuerySchema,
  listShopViolations,
  createManualViolationSchema,
  createManualViolation,
} = require("../controllers/admin.violations.controller");

const router = express.Router();

router.use(auth);

// Admin & Support: list/read reports and resolve them
router.get(
  "/reports",
  authorize("admin", "support"),
  validateQuery(listAdminReportsQuerySchema),
  listAdminReports
);
router.patch(
  "/reports/:id/resolve",
  authorize("admin", "support"),
  validate(resolveReportSchema),
  resolveReport
);
router.get(
  "/reports/:id/conversation",
  authorize("admin", "support"),
  getReportConversation
);

// Admin only: shop violations
router.get(
  "/shops/:id/violations",
  authorize("admin"),
  validateQuery(listViolationsQuerySchema),
  listShopViolations
);
router.post(
  "/shops/:id/violations",
  authorize("admin"),
  validate(createManualViolationSchema),
  createManualViolation
);

module.exports = router;
