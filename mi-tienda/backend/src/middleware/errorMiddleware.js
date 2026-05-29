import { logger } from '../utils/logger.js';

// Middleware de manejo de errores
export const errorHandler = (err, req, res, next) => {
  logger.error(`Error ${err.status || 500}: ${err.message}`, {
    stack: err.stack,
    path: req.path,
    method: req.method,
    body: req.body,
    query: req.query,
  });

  // Errores de validación de Prisma
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'Campo';
    return res.status(409).json({
      success: false,
      message: `Ya existe un registro con este ${field}`,
      error: 'UNIQUE_CONSTRAINT_FAILED',
    });
  }

  // Error de campo no encontrado en Prisma
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Recurso no encontrado',
      error: 'RECORD_NOT_FOUND',
    });
  }

  // Error de validación de Joi/express-validator
  if (err._message) {
    return res.status(400).json({
      success: false,
      message: err._message,
      details: err.details,
    });
  }

  // Error de validación (express-validator)
  if (err.array) {
    return res.status(400).json({
      success: false,
      message: 'Error de validación',
      errors: err.array(),
    });
  }

  // Error conocido con status
  if (err.status) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
  }

  // Error interno del servidor
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Error interno del servidor' : err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

// Middleware para manejar errores asíncronos
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// 404 Handler
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
};
