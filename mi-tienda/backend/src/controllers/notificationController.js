import { listNotifications, markRead } from '../services/notificationService.js';

export const getNotifications = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await listNotifications(req.user) });
  } catch (error) {
    next(error);
  }
};

export const readNotifications = async (req, res, next) => {
  try {
    await markRead(req.user);
    res.status(200).json({ success: true, message: 'Notificaciones leídas' });
  } catch (error) {
    next(error);
  }
};
