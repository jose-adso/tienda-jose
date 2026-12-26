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
import { orderValidations, validate } from '../utils/validators.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Obtener mis órdenes
router.get('/my-orders', getMyOrders);

// Todas las órdenes (admin). Debe ir antes de /:id
router.get('/all', authorize('ADMINISTRADOR', 'SUPERADMIN'), getAllOrders);

// Obtener una orden por ID (solo mis órdenes)
router.get('/:id', getOrderById);

// Crear orden
router.post('/', orderValidations, validate, createOrder);

// Cancelar orden
router.patch('/:id/cancel', cancelOrder);

// Actualizar estado (admin)
router.patch('/:id/status', authorize('ADMINISTRADOR', 'SUPERADMIN'), updateOrderStatus);

export default router;
