const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  createReviewSchema,
  createReview,
} = require("../controllers/review.controller");

const router = express.Router();

router.post("/", auth, validate(createReviewSchema), createReview);

module.exports = router;
