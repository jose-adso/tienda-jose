import { Router } from 'express';
import {
  getProducts,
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

// Obtener producto por ID (público)
router.get('/:id', getProductById);

// Crear producto (admin)
router.post('/', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), productValidations, validate, createProduct);

// Actualizar producto (admin)
router.put('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), productUpdateValidations, validate, updateProduct);

// Eliminar producto (admin)
router.delete('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), deleteProduct);

export default router;
