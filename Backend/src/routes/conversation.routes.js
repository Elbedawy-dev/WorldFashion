const express = require("express");
const rateLimit = require("express-rate-limit");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const AppError = require("../utils/AppError");
const CODES = require("../constants/codes");
const {
  startConversationSchema,
  sendMessageSchema,
  startConversation,
  listConversations,
  getMessages,
  postMessage,
  markRead,
} = require("../controllers/conversation.controller");

const router = express.Router();

const sendLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id || req.user.id) : req.ip),
  handler: (req, res, next) => next(new AppError(429, CODES.TOO_MANY_REQUESTS)),
});

router.use(auth);

router.post("/", validate(startConversationSchema), startConversation);
router.get("/", listConversations);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendLimiter, validate(sendMessageSchema), postMessage);
router.patch("/:id/read", markRead);

module.exports = router;
