const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const BlockedMessage = require("../models/BlockedMessage");
const Shop = require("../models/Shop");
const { checkMessage } = require("../utils/contentFilter");
const { addViolation } = require("./violations.service");

const MERCHANT_BLOCK_VIOLATION_THRESHOLD = 3;

/**
 * assertParticipant: throws if user is neither the customer nor the shop owner
 */
async function assertParticipant(conversation, userId) {
  const customerId = conversation.customer?._id
    ? conversation.customer._id.toString()
    : conversation.customer?.toString();
  let ownerId;
  if (conversation.shop?.owner) {
    ownerId =
      typeof conversation.shop.owner === "object"
        ? conversation.shop.owner.toString()
        : conversation.shop.owner.toString();
  } else {
    const shop = await Shop.findById(conversation.shop).lean();
    ownerId = shop?.owner?.toString();
  }
  const uid = userId.toString();
  if (uid !== customerId && uid !== ownerId) {
    const AppError = require("../utils/AppError");
    const CODES = require("../constants/codes");
    throw new AppError(404, CODES.CONVERSATION_NOT_FOUND);
  }
}

/**
 * findOrCreateConversation: customer-only. Returns existing or creates new.
 */
async function findOrCreateConversation(customerId, shopId, { type = "general", productId = null, subOrderId = null } = {}) {
  const contextFilter = {
    customer: customerId,
    shop: shopId,
    "context.type": type,
    "context.product": productId || null,
    "context.subOrder": subOrderId || null,
  };

  let conversation = await Conversation.findOne(contextFilter).populate("shop");
  if (!conversation) {
    conversation = await Conversation.create({
      customer: customerId,
      shop: shopId,
      context: { type, product: productId || null, subOrder: subOrderId || null },
    });
    conversation = await Conversation.findById(conversation._id).populate("shop");
  }
  return conversation;
}

/**
 * sendMessage: core logic used by both REST and Socket.io
 * Returns { message } on success, throws AppError or { blocked: true, reasonCode } if filtered.
 */
async function sendMessage(conversationId, senderId, senderRole, text) {
  const AppError = require("../utils/AppError");
  const CODES = require("../constants/codes");

  const conversation = await Conversation.findById(conversationId).populate("shop");
  if (!conversation) {
    throw new AppError(404, CODES.CONVERSATION_NOT_FOUND);
  }

  await assertParticipant(conversation, senderId);

  // Content filter check
  const filterResult = checkMessage(text);
  if (!filterResult.allowed) {
    // Save blocked message
    await BlockedMessage.create({
      conversation: conversationId,
      sender: senderId,
      text,
      reasonCode: filterResult.reasonCode,
    });

    // If the sender is a merchant, check violation threshold
    if (senderRole === "merchant") {
      const windowStart = new Date(Date.now() - 60 * 60 * 1000); // 1 hour window
      const blockedCount = await BlockedMessage.countDocuments({
        conversation: conversationId,
        sender: senderId,
        createdAt: { $gte: windowStart },
      });
      if (blockedCount >= MERCHANT_BLOCK_VIOLATION_THRESHOLD) {
        const shopOwnedByMerchant = await Shop.findOne({ owner: senderId });
        if (shopOwnedByMerchant) {
          await addViolation(shopOwnedByMerchant._id, {
            type: "CHAT_FILTER",
            points: 1,
            note: `${blockedCount} blocked messages in conversation ${conversationId}`,
            createdBy: null,
          }).catch(() => {});
        }
      }
    }

    return { blocked: true, reasonCode: filterResult.reasonCode };
  }

  // Save message
  const message = await Message.create({
    conversation: conversationId,
    sender: senderId,
    text: text.trim(),
  });

  // Update lastMessageAt on conversation
  await Conversation.updateOne(
    { _id: conversationId },
    { $set: { lastMessageAt: new Date() } }
  );

  return { blocked: false, message };
}

/**
 * markConversationRead: sets readAt for all messages in the conversation from the other party
 */
async function markConversationRead(conversationId, userId) {
  await Message.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: userId },
      readAt: null,
    },
    { $set: { readAt: new Date() } }
  );
}

module.exports = {
  findOrCreateConversation,
  assertParticipant,
  sendMessage,
  markConversationRead,
};
