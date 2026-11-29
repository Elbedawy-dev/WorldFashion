const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { validateQuery } = validate;
const {
  listFollowingQuerySchema,
  createAddressSchema,
  updateAddressSchema,
  listFollowing,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} = require("../controllers/me.controller");

const router = express.Router();

router.use(auth);

router.get("/following", validateQuery(listFollowingQuerySchema), listFollowing);

router.get("/addresses", listAddresses);
router.post("/addresses", validate(createAddressSchema), createAddress);
router.patch("/addresses/:addressId", validate(updateAddressSchema), updateAddress);
router.delete("/addresses/:addressId", deleteAddress);

module.exports = router;
