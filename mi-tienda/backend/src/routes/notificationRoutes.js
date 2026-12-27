import { Router } from 'express';
import { getNotifications, readNotifications } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/read', readNotifications);

export default router;
