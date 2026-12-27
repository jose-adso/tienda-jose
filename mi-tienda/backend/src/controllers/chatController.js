import * as chats from '../services/chatService.js';

// Como cliente (por defecto) o como quien atiende
const sideOf = (req) => (req.query.side === 'staff' ? 'staff' : 'customer');

export const getChats = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: { chats: await chats.listChats(req.user, sideOf(req)) } });
  } catch (error) {
    next(error);
  }
};

export const openChat = async (req, res, next) => {
  try {
    const productId = req.body.support ? undefined : req.body.productId;
    res.status(200).json({ success: true, data: { chat: await chats.openChat(req.user, productId) } });
  } catch (error) {
    next(error);
  }
};

export const getChat = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await chats.readChat(req.user, req.params.id, sideOf(req)) });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const message = await chats.sendMessage(req.user, req.params.id, sideOf(req), req.body.body);
    res.status(201).json({ success: true, data: { message } });
  } catch (error) {
    next(error);
  }
};
