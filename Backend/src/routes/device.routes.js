const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  registerDeviceSchema,
  registerDevice,
  deleteDevice,
} = require("../controllers/device.controller");

const router = express.Router();

router.use(auth);

router.post("/", validate(registerDeviceSchema), registerDevice);
router.delete("/:token", deleteDevice);

module.exports = router;

