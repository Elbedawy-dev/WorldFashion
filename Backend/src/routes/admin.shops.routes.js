const express = require("express");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const {
  listShopsQuerySchema,
  updateShopStatusSchema,
  recordDebtPaymentSchema,
  recordPayoutSchema,
  updateCommissionSchema,
  updateCreditLimitSchema,
  listShops,
  getShop,
  getShopDebts,
  updateShopStatus,
  recordDebtPayment,
  recordPayout,
  updateCommission,
  updateCreditLimit,
} = require("../controllers/admin.shops.controller");

const router = express.Router();

router.use(auth);

// Admin only: shop debts sorted descending with percent of credit limit
router.get("/debts", authorize("admin"), getShopDebts);

// Admin & Support: list shops and read shop detail
router.get(
  "/",
  authorize("admin", "support"),
  validateQuery(listShopsQuerySchema),
  listShops
);
router.get("/:id", authorize("admin", "support"), getShop);

// Admin only actions
router.patch(
  "/:id/status",
  authorize("admin"),
  validate(updateShopStatusSchema),
  updateShopStatus
);
router.post(
  "/:id/ledger/payments",
  authorize("admin"),
  validate(recordDebtPaymentSchema),
  recordDebtPayment
);
router.post(
  "/:id/payouts",
  authorize("admin"),
  validate(recordPayoutSchema),
  recordPayout
);
router.patch(
  "/:id/commission",
  authorize("admin"),
  validate(updateCommissionSchema),
  updateCommission
);
router.patch(
  "/:id/credit-limit",
  authorize("admin"),
  validate(updateCreditLimitSchema),
  updateCreditLimit
);

module.exports = router;
