const express = require("express");
const { validateQuery } = require("../middlewares/validate");
const {
  listCategoriesQuerySchema,
  listCategories,
} = require("../controllers/categories.controller");

const router = express.Router();

router.get("/", validateQuery(listCategoriesQuerySchema), listCategories);

module.exports = router;
