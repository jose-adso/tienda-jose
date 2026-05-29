import { Router } from 'express';
import { uploadImage, uploadImageController, uploadImages, uploadImagesController } from '../controllers/uploadController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Subir una imagen (productos, categorías, etc.)
router.post('/image', uploadImage, uploadImageController);

// Subir múltiples imágenes
router.post('/images', uploadImages, uploadImagesController);

export default router;