import { Router } from 'express';
import {
  getCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { categoryValidations, validate } from '../utils/validators.js';

const router = Router();

// Obtener todas las categorías (público)
router.get('/', getCategories);

// Obtener categoría por slug (público)
router.get('/slug/:slug', getCategoryBySlug);

// Crear categoría (admin)
router.post('/', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), categoryValidations, validate, createCategory);

// Actualizar categoría (admin)
router.put('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), categoryValidations, validate, updateCategory);

// Eliminar categoría (admin)
router.delete('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), deleteCategory);

export default router;
