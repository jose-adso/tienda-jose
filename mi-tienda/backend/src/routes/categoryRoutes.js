import { Router } from 'express';
import {
  getCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { categoryValidations } from '../utils/validators.js';

const router = Router();

// Obtener todas las categorías (público)
router.get('/', getCategories);

// Obtener categoría por slug (público)
router.get('/slug/:slug', getCategoryBySlug);

// Crear categoría (admin)
router.post('/', authenticate, authorize('ADMIN'), categoryValidations, createCategory);

// Actualizar categoría (admin)
router.put('/:id', authenticate, authorize('ADMIN'), categoryValidations, updateCategory);

// Eliminar categoría (admin)
router.delete('/:id', authenticate, authorize('ADMIN'), deleteCategory);

export default router;
