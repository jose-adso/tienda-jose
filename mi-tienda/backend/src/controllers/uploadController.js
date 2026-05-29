import multer from 'multer';
import path from 'path';
import { logger } from '../utils/logger.js';

// Configuración de multer para almacenamiento local
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/');
  },
  filename: (req, file, cb) => {
    // Generar nombre único para evitar conflictos
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    cb(null, `${basename}-${uniqueSuffix}${extension}`);
  }
});

// Filtro para solo permitir imágenes
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Solo se permiten archivos de imagen (jpeg, jpg, png, gif, webp)'));
  }
};

// Configuración de multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB límite
  }
});

// Middleware para subir una imagen
export const uploadImage = upload.single('image');

// Controlador para subir imagen
export const uploadImageController = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No se encontró ningún archivo'
      });
    }

    // Devolver la URL de la imagen subida
    const imageUrl = `/uploads/${req.file.filename}`;

    res.status(200).json({
      success: true,
      message: 'Imagen subida exitosamente',
      data: {
        imageUrl: imageUrl,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });

    logger.info(`Imagen subida: ${req.file.filename}`);
  } catch (error) {
    logger.error('Error al subir imagen:', error);
    res.status(500).json({
      success: false,
      message: 'Error al subir la imagen'
    });
  }
};

// Controlador para subir múltiples imágenes
export const uploadImages = upload.array('images', 5); // Máximo 5 imágenes

export const uploadImagesController = (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No se encontraron archivos'
      });
    }

    // Devolver las URLs de las imágenes subidas
    const imageUrls = req.files.map(file => `/uploads/${file.filename}`);

    res.status(200).json({
      success: true,
      message: `${req.files.length} imagen(es) subida(s) exitosamente`,
      data: {
        imageUrls: imageUrls,
        files: req.files.map(file => ({
          filename: file.filename,
          size: file.size,
          mimetype: file.mimetype
        }))
      }
    });

    logger.info(`${req.files.length} imágenes subidas`);
  } catch (error) {
    logger.error('Error al subir imágenes:', error);
    res.status(500).json({
      success: false,
      message: 'Error al subir las imágenes'
    });
  }
};