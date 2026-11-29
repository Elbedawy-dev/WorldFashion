const jwt = require("jsonwebtoken");
const env = require("../config/env");
const {
  sendMessage,
  markConversationRead,
  assertParticipant,
} = require("../services/chat.service");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Shop = require("../models/Shop");

function initSocket(io) {
  // Authenticate handshake via JWT in auth.token
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("UNAUTHORIZED"));
      const payload = jwt.verify(token, env.JWT_SECRET);
      socket.user = { id: payload.sub || payload.id, role: payload.role };
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id.toString();

    // Each user joins their own named room
    socket.join(`user:${userId}`);

    // ── message:send ────────────────────────────────────────────────────────
    socket.on("message:send", async ({ conversationId, text } = {}, ack) => {
      if (typeof ack !== "function") ack = () => {};

      if (!conversationId || !text) {
        return ack({ ok: false, code: "VALIDATION_ERROR" });
      }

      try {
        const result = await sendMessage(conversationId, socket.user.id, socket.user.role, text);

        if (result.blocked) {
          return ack({ ok: false, code: "MESSAGE_BLOCKED", reasonCode: result.reasonCode });
        }

        const serialized = {
          id: result.message._id,
          conversation: result.message.conversation,
          sender: result.message.sender,
          text: result.message.text,
          readAt: result.message.readAt,
          createdAt: result.message.createdAt,
        };

        // Emit to the other participant
        const conv = await Conversation.findById(conversationId).populate("shop");
        if (conv) {
          const customerId = conv.customer?.toString();
          const shopOwnerId = conv.shop?.owner?.toString();
          const otherId = userId === customerId ? shopOwnerId : customerId;
          if (otherId) {
            io.to(`user:${otherId}`).emit("message:new", serialized);
          }
        }

        ack({ ok: true, message: serialized });
      } catch (err) {
        ack({ ok: false, code: err.code || "INTERNAL_ERROR" });
      }
    });

    // ── message:read ────────────────────────────────────────────────────────
    socket.on("message:read", async ({ conversationId } = {}, ack) => {
      if (typeof ack !== "function") ack = () => {};

      if (!conversationId) return ack({ ok: false });

      try {
        const conv = await Conversation.findById(conversationId).populate("shop");
        if (!conv) return ack({ ok: false, code: "CONVERSATION_NOT_FOUND" });
        await assertParticipant(conv, socket.user.id);
        await markConversationRead(conversationId, socket.user.id);

        const customerId = conv.customer?.toString();
        const shopOwnerId = conv.shop?.owner?.toString();
        const otherId = userId === customerId ? shopOwnerId : customerId;
        if (otherId) {
          io.to(`user:${otherId}`).emit("message:read", { conversationId });
        }
        ack({ ok: true });
      } catch (err) {
        ack({ ok: false, code: err.code || "INTERNAL_ERROR" });
      }
    });

    socket.on("disconnect", () => {});
  });
}

module.exports = { initSocket };
