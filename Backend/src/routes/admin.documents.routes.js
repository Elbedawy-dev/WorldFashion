const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const {
  getShopDocuments,
  getDocumentFile,
  getDocumentAccessLogs,
} = require("../controllers/verificationDocuments.controller");

const router = express.Router();

router.get(
  "/shops/:id/verification-documents",
  auth,
  authorize("admin"),
  getShopDocuments
);
router.get(
  "/verification-documents/:docId/file",
  auth,
  authorize("admin"),
  getDocumentFile
);
router.get(
  "/document-access-logs",
  auth,
  authorize("admin"),
  getDocumentAccessLogs
);

module.exports = router;
