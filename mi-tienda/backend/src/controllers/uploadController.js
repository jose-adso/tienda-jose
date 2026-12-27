import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';

// Configuración de multer para almacenamiento local
const storage = multer.diskStorage({
  // Como texto (no función), multer crea la carpeta si no existe
  destination: 'public/uploads/',
  filename: (req, file, cb) => {
    // Nombre aleatorio: no expone el nombre original ni se puede adivinar
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  }
});

// Filtro para solo permitir imágenes
const fileFilter = (req, file, cb) => {
  const extname = /^\.(jpe?g|png|gif|webp)$/i.test(path.extname(file.originalname));
  const mimetype = /^image\/(jpe?g|png|gif|webp)$/.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(Object.assign(new Error('Solo se permiten archivos de imagen (jpeg, jpg, png, gif, webp)'), { status: 400 }));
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