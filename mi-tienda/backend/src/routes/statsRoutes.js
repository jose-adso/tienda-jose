import { Router } from 'express';
import { getActivityOfSeller, getDashboardStats, getProductsOfSeller, getSeller, getSellers } from '../controllers/statsController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { statsValidations, validate } from '../utils/validators.js';

const router = Router();

// Métricas del panel (admin): ?days=7|30|90
router.get('/', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), statsValidations, validate, getDashboardStats);

// Ventas y publicaciones por vendedor (admin)
router.get('/sellers', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), getSellers);
router.get('/sellers/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), getSeller);
router.get('/sellers/:id/activity', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), getActivityOfSeller);
router.get('/sellers/:id/products', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), getProductsOfSeller);

export default router;
