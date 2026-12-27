import { getStats } from '../services/statsService.js';

// Admin: métricas del panel
export const getDashboardStats = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: await getStats(Number(req.query.days ?? 30)),
    });
  } catch (error) {
    next(error);
  }
};
