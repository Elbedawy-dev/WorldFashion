const { z } = require("zod");
const asyncHandler = require("../utils/asyncHandler");
const { CATEGORIES } = require("../config/categories");
const { AUDIENCES } = require("../config/measurements");

const listCategoriesQuerySchema = z
  .object({
    audience: z.enum(AUDIENCES).optional(),
  })
  .strict();

const listCategories = asyncHandler(async (req, res) => {
  const { audience } = req.query;
  const categories = audience
    ? CATEGORIES.filter((cat) => cat.audiences.includes(audience))
    : CATEGORIES;

  res.json({
    success: true,
    data: {
      categories,
    },
  });
});

module.exports = {
  listCategoriesQuerySchema,
  listCategories,
};
