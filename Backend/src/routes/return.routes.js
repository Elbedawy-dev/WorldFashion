const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  createReturnSchema,
  createReturn,
  listMyReturns,
  getMyReturn,
} = require("../controllers/return.controller");

const router = express.Router();

router.use(auth);

router.post("/", validate(createReturnSchema), createReturn);
router.get("/", listMyReturns);
router.get("/:id", getMyReturn);

module.exports = router;
