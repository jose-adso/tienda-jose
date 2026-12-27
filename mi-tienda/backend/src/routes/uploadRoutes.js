import { Router } from 'express';
import { uploadImage, uploadImageController, uploadImages, uploadImagesController } from '../controllers/uploadController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = Router();

// Solo quien puede publicar productos: las imágenes quedan publicadas en /uploads
router.use(authenticate, authorize('VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'));

// Subir una imagen (productos, categorías, etc.)
router.post('/image', uploadImage, uploadImageController);

// Subir múltiples imágenes
router.post('/images', uploadImages, uploadImagesController);

export default router;
