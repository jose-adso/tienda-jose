import { Router } from 'express';
import { register, login, refreshToken, logout, getProfile, updateProfile, changePassword, switchRole } from '../controllers/authController.js';
import { googleAuth, googleAuthCallback } from '../controllers/googleAuthController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate, registerValidations, loginValidations, profileValidations, changePasswordValidations } from '../utils/validators.js';

const router = Router();

// Registro
router.post('/register', registerValidations, validate, register);

// Login
router.post('/login', loginValidations, validate, login);

// Refresh token
router.post('/refresh-token', refreshToken);

// Logout (requiere autenticación)
router.post('/logout', authenticate, logout);

// Obtener perfil (requiere autenticación)
router.get('/profile', authenticate, getProfile);

// Actualizar perfil (requiere autenticación)
router.put('/profile', authenticate, profileValidations, validate, updateProfile);

// Cambiar contraseña (requiere autenticación)
router.post('/change-password', authenticate, changePasswordValidations, validate, changePassword);

// Cambiar rol activo del usuario autenticado (requiere autenticación)
router.post('/switch-role', authenticate, switchRole);

// Google OAuth
router.get('/google', googleAuth);
router.get('/google/callback', googleAuthCallback);

export default router;
