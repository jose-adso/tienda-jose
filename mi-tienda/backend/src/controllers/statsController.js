import { getSellerActivity, getSellerDetail, getSellerProducts, getSellerTotals } from '../services/sellerService.js';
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

// Admin: lo publicado y vendido por cada vendedor
export const getSellers = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: { sellers: await getSellerTotals() } });
  } catch (error) {
    next(error);
  }
};

export const getProductsOfSeller = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await getSellerProducts(req.params.id, req.query) });
  } catch (error) {
    next(error);
  }
};

export const getSeller = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await getSellerDetail(req.params.id) });
  } catch (error) {
    next(error);
  }
};

export const getActivityOfSeller = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await getSellerActivity(req.params.id, req.query) });
  } catch (error) {
    next(error);
  }
};
