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
router.post('/', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), categoryValidations, createCategory);

// Actualizar categoría (admin)
router.put('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), categoryValidations, updateCategory);

// Eliminar categoría (admin)
router.delete('/:id', authenticate, authorize('ADMINISTRADOR', 'SUPERADMIN'), deleteCategory);

export default router;
