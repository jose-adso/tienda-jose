import { Router } from 'express';
import {
  getProducts,
  getMyProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { validate, productValidations, productUpdateValidations } from '../utils/validators.js';

const router = Router();

// Obtener todos los productos (público)
router.get('/', getProducts);

// Obtener producto por slug (público)
router.get('/slug/:slug', getProductBySlug);

// Mis productos, con lo vendido. Debe ir antes de /:id
router.get('/mine', authenticate, authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), getMyProducts);

// Obtener producto por ID (público)
router.get('/:id', getProductById);

// Crear producto
router.post('/', authenticate, authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), productValidations, validate, createProduct);

// Actualizar producto (VENDEDOR: solo los suyos)
router.put('/:id', authenticate, authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), productUpdateValidations, validate, updateProduct);

// Eliminar producto (VENDEDOR: solo los suyos)
router.delete('/:id', authenticate, authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'), deleteProduct);

export default router;
