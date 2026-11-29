const express = require("express");
const { getMeasurements } = require("../controllers/meta.controller");

const router = express.Router();

router.get("/measurements", getMeasurements);

module.exports = router;
