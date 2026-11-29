const express = require("express");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const auth = require("../middlewares/auth");
const requireOwnShop = require("../middlewares/requireOwnShop");
const {
  createOfferSchema,
  updateOfferSchema,
  listOffersQuerySchema,
  createOffer,
  listMyOffers,
  getMyOffer,
  updateOffer,
  deactivateOffer,
} = require("../controllers/shop.offers.controller");

const router = express.Router();

router.use(auth, requireOwnShop);

router.post("/", validate(createOfferSchema), createOffer);
router.get("/", validateQuery(listOffersQuerySchema), listMyOffers);
router.get("/:id", getMyOffer);
router.patch("/:id/deactivate", deactivateOffer);
router.delete("/:id", deactivateOffer);
router.patch("/:id", validate(updateOfferSchema), updateOffer);

module.exports = router;
