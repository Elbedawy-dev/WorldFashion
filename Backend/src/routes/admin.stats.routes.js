const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  adminStatsQuerySchema,
  getAdminStats,
} = require("../controllers/admin.stats.controller");

const router = express.Router();

router.get(
  "/stats",
  auth,
  authorize("admin"),
  validateQuery(adminStatsQuerySchema),
  getAdminStats
);

module.exports = router;

