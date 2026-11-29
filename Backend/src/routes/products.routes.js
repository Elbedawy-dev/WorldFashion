const express = require("express");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const softAuth = require("../middlewares/softAuth");
const {
  browseProductsQuerySchema,
  listPublicProducts,
  getPublicProduct,
} = require("../controllers/products.controller");
const {
  listReviewsQuerySchema,
  getProductReviews,
} = require("../controllers/review.controller");

const router = express.Router();

router.get("/", validateQuery(browseProductsQuerySchema), listPublicProducts);
router.get("/:id/reviews", validateQuery(listReviewsQuerySchema), getProductReviews);
router.get("/:id", softAuth, getPublicProduct);

module.exports = router;
