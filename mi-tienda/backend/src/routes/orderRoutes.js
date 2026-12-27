import { Router } from 'express';
import {
  getMyOrders,
  getOrderById,
  createOrder,
  cancelOrder,
  getAllOrders,
  getMySales,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { orderValidations, validate } from '../utils/validators.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Obtener mis órdenes
router.get('/my-orders', getMyOrders);

// Mis ventas (quien sube productos). Debe ir antes de /:id
router.get('/sales', authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), getMySales);

// Todas las órdenes, solo consulta (admin). Debe ir antes de /:id
router.get('/all', authorize('ADMINISTRADOR', 'SUPERADMIN'), getAllOrders);

// Obtener una orden por ID (solo mis órdenes)
router.get('/:id', getOrderById);

// Crear orden
router.post('/', orderValidations, validate, createOrder);

// Cancelar orden
router.patch('/:id/cancel', cancelOrder);

// Actualizar el envío de los productos propios
router.patch('/:id/status', authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), updateOrderStatus);

export default router;
