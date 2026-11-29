const express = require("express");
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  merchantDecisionSchema,
  merchantReceivedSchema,
  listShopReturnsQuerySchema,
  listShopReturns,
  decideShopReturn,
  receivedShopReturn,
} = require("../controllers/shop.returns.controller");

const router = express.Router();

router.use(auth, requireOwnShop);

router.get("/", validateQuery(listShopReturnsQuerySchema), listShopReturns);
router.patch("/:id/decision", validate(merchantDecisionSchema), decideShopReturn);
router.patch("/:id/received", validate(merchantReceivedSchema), receivedShopReturn);

module.exports = router;
