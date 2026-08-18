import { Router } from 'express';
import {
  getMyOrders,
  getOrderById,
  createOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { orderValidations } from '../utils/validators.js';

const router = Router();

// Rutas para usuarios
router.use(authenticate);

// Obtener mis órdenes
router.get('/my-orders', getMyOrders);

// Obtener una orden por ID (solo mis órdenes)
router.get('/:id', getOrderById);

// Crear orden
router.post('/', orderValidations, createOrder);

// Cancelar orden
router.patch('/:id/cancel', cancelOrder);

// Rutas para administradores
router.get('/all', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), getAllOrders);
router.patch('/:id/status', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), updateOrderStatus);

export default router;
