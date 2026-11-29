const express = require("express");
const auth = require("../middlewares/auth");
const {
  listNotifications,
  markAllAsRead,
  markAsRead,
} = require("../controllers/notification.controller");

const router = express.Router();

router.use(auth);

router.get("/", listNotifications);
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);

module.exports = router;
