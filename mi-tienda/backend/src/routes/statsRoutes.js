import { Router } from 'express';
import { getDashboardStats } from '../controllers/statsController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { statsValidations, validate } from '../utils/validators.js';

const router = Router();

// Métricas del panel (admin): ?days=7|30|90
router.get('/', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), statsValidations, validate, getDashboardStats);

export default router;
