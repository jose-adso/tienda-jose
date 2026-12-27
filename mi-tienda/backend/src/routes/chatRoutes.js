import { Router } from 'express';
import { getChat, getChats, openChat, sendMessage } from '../controllers/chatController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { messageValidations, openChatValidations, validate } from '../utils/validators.js';

const router = Router();

// Cada conversación la ven solo sus participantes
router.use(authenticate);

router.get('/', getChats);
router.post('/', openChatValidations, validate, openChat);
router.get('/:id', getChat);
router.post('/:id/messages', messageValidations, validate, sendMessage);

export default router;
