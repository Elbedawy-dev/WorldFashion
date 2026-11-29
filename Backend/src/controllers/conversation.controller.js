const { z } = require("zod");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Shop = require("../models/Shop");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const CODES = require("../constants/codes");
const { assertObjectId } = require("../utils/objectId");
const {
  findOrCreateConversation,
  assertParticipant,
  sendMessage,
  markConversationRead,
} = require("../services/chat.service");

const startConversationSchema = z
  .object({
    shopId: z.string().trim().min(1),
    productId: z.string().trim().min(1).optional(),
    subOrderId: z.string().trim().min(1).optional(),
  })
  .strict();

const sendMessageSchema = z
  .object({
    text: z.string().trim().min(1).max(1000),
  })
  .strict();

function serializeConversation(conv) {
  return {
    id: conv._id,
    customer: conv.customer?._id || conv.customer,
    shop: {
      id: conv.shop?._id || conv.shop,
      name: conv.shop?.name,
    },
    context: conv.context,
    lastMessageAt: conv.lastMessageAt,
    createdAt: conv.createdAt,
  };
}

function serializeMessage(msg) {
  return {
    id: msg._id,
    conversation: msg.conversation,
    sender: msg.sender,
    text: msg.text,
    readAt: msg.readAt,
    createdAt: msg.createdAt,
  };
}

const startConversation = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    throw new AppError(403, CODES.FORBIDDEN);
  }

  const { shopId, productId, subOrderId } = req.body;
  assertObjectId(shopId);
  if (productId) assertObjectId(productId);
  if (subOrderId) assertObjectId(subOrderId);

  const shop = await Shop.findById(shopId);
  if (!shop || shop.status !== "approved") {
    throw new AppError(404, CODES.SHOP_NOT_FOUND);
  }

  let contextType = "general";
  if (subOrderId) contextType = "order";
  else if (productId) contextType = "product";

  const conversation = await findOrCreateConversation(req.user.id, shopId, {
    type: contextType,
    productId: productId || null,
    subOrderId: subOrderId || null,
  });

  const statusCode = conversation.createdAt.getTime() === conversation.updatedAt?.getTime() ? 201 : 200;
  res.status(201).json({
    success: true,
    data: { conversation: serializeConversation(conversation) },
  });
});

const listConversations = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  let filter;
  if (req.user.role === "merchant") {
    const shop = await Shop.findOne({ owner: req.user.id });
    if (!shop) throw new AppError(404, CODES.SHOP_NOT_FOUND);
    filter = { shop: shop._id };
  } else {
    filter = { customer: req.user.id };
  }

  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("shop", "name"),
    Conversation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: conversations.map(serializeConversation),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getMessages = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const conversation = await Conversation.findById(req.params.id).populate("shop");
  if (!conversation) throw new AppError(404, CODES.CONVERSATION_NOT_FOUND);

  await assertParticipant(conversation, req.user.id);

  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 30));
  const filter = { conversation: req.params.id };
  if (req.query.before) {
    filter.createdAt = { $lt: new Date(req.query.before) };
  }

  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json({
    success: true,
    data: { messages: messages.map(serializeMessage) },
  });
});

const postMessage = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const { text } = req.body;

  const result = await sendMessage(req.params.id, req.user.id, req.user.role, text);

  if (result.blocked) {
    return res.status(422).json({
      success: false,
      code: CODES.MESSAGE_BLOCKED,
      details: { reasonCode: result.reasonCode },
    });
  }

  // Emit to the other participant via Socket.io if available
  const io = req.app.get("io");
  if (io) {
    const conv = await Conversation.findById(req.params.id).populate("shop");
    const customerId = conv.customer?.toString();
    const shopOwnerId = conv.shop?.owner?.toString();
    const otherId = req.user.id.toString() === customerId ? shopOwnerId : customerId;
    if (otherId) {
      io.to(`user:${otherId}`).emit("message:new", serializeMessage(result.message));
    }
  }

  res.status(201).json({
    success: true,
    data: { message: serializeMessage(result.message) },
  });
});

const markRead = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);

  const conversation = await Conversation.findById(req.params.id).populate("shop");
  if (!conversation) throw new AppError(404, CODES.CONVERSATION_NOT_FOUND);

  await assertParticipant(conversation, req.user.id);
  await markConversationRead(req.params.id, req.user.id);

  const io = req.app.get("io");
  if (io) {
    const customerId = conversation.customer?.toString();
    const shopOwnerId = conversation.shop?.owner?.toString();
    const otherId = req.user.id.toString() === customerId ? shopOwnerId : customerId;
    if (otherId) {
      io.to(`user:${otherId}`).emit("message:read", { conversationId: req.params.id });
    }
  }

  res.json({ success: true, data: { updated: true } });
});

module.exports = {
  startConversationSchema,
  sendMessageSchema,
  startConversation,
  listConversations,
  getMessages,
  postMessage,
  markRead,
};
