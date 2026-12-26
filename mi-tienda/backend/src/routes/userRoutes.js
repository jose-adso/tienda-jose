import { Router } from 'express';
import {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateUserRole,
} from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { userUpdateValidations, validate } from '../utils/validators.js';

const router = Router();

router.use(authenticate);

// Obtener todos los usuarios
router.get('/', authorize('ADMINISTRADOR', 'SUPERADMIN'), getUsers);

// Obtener usuario por ID
router.get('/:id', authorize('ADMINISTRADOR', 'SUPERADMIN'), getUserById);

// Actualizar usuario
router.put('/:id', authorize('ADMINISTRADOR', 'SUPERADMIN'), userUpdateValidations, validate, updateUser);

// Eliminar usuario
router.delete('/:id', authorize('ADMINISTRADOR', 'SUPERADMIN'), deleteUser);

// Actualizar rol de usuario
router.patch('/:id/role', authorize('ADMINISTRADOR', 'SUPERADMIN'), updateUserRole);

export default router;
