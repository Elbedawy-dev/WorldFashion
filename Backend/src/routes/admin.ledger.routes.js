const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  listLedgerQuerySchema,
  getAdminLedger,
} = require("../controllers/admin.ledger.controller");

const router = express.Router();

router.use(auth, authorize("admin"));

router.get("/", validateQuery(listLedgerQuerySchema), getAdminLedger);

module.exports = router;
