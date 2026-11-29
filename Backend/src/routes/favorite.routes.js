const express = require("express");
const auth = require("../middlewares/auth");
const { validateQuery } = require("../middlewares/validate");
const {
  listFavoritesQuerySchema,
  addFavorite,
  removeFavorite,
  listFavorites,
} = require("../controllers/favorite.controller");

const router = express.Router();

router.use(auth);

router.get("/", validateQuery(listFavoritesQuerySchema), listFavorites);
router.post("/:productId", addFavorite);
router.delete("/:productId", removeFavorite);

module.exports = router;
