import { Router } from 'express';
import { register, login, refreshToken, logout, getProfile, updateProfile, switchRole } from '../controllers/authController.js';
import { googleAuth, googleAuthCallback } from '../controllers/googleAuthController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { registerValidations, loginValidations } from '../utils/validators.js';

const router = Router();

// Registro
router.post('/register', registerValidations, register);

// Login
router.post('/login', loginValidations, login);

// Refresh token
router.post('/refresh-token', refreshToken);

// Logout (requiere autenticación)
router.post('/logout', authenticate, logout);

// Obtener perfil (requiere autenticación)
router.get('/profile', authenticate, getProfile);

// Actualizar perfil (requiere autenticación)
router.put('/profile', authenticate, updateProfile);

// Cambiar rol activo del usuario autenticado (requiere autenticación)
router.post('/switch-role', authenticate, switchRole);

// Google OAuth
router.get('/google', googleAuth);
router.get('/google/callback', googleAuthCallback);

export default router;
