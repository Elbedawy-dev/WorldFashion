const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const { validateQuery } = require("../middlewares/validate");
const {
  listAuditLogsQuerySchema,
  listAuditLogs,
} = require("../controllers/admin.audit.controller");

const router = express.Router();

router.use(auth, authorize("admin"));

router.get("/", validateQuery(listAuditLogsQuerySchema), listAuditLogs);

module.exports = router;
