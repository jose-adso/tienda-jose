import { Router } from 'express';
import {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateUserRole,
} from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// Todas las rutas requieren autenticación y rol de admin
router.use(authenticate, authorize('ADMIN'));

// Obtener todos los usuarios
router.get('/', getUsers);

// Obtener usuario por ID
router.get('/:id', getUserById);

// Actualizar usuario
router.put('/:id', updateUser);

// Eliminar usuario
router.delete('/:id', deleteUser);

// Actualizar rol de usuario
router.patch('/:id/role', updateUserRole);

export default router;
