const express = require("express");
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const { validateQuery } = require("../middlewares/validate");
const {
  shopStatsQuerySchema,
  getShopStats,
} = require("../controllers/shop.stats.controller");

const router = express.Router();

router.use(auth, requireOwnShop);

router.get("/", validateQuery(shopStatsQuerySchema), getShopStats);

module.exports = router;
