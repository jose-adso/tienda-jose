import { body, validationResult } from 'express-validator';
import { logger } from './logger.js';

// Middleware para manejar errores de validación
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg);
    logger.warn('Validation errors:', errorMessages);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages,
    });
  }
  next();
};

// Validaciones para registro
export const registerValidations = [
  body('email')
    .isEmail().normalizeEmail()
    .withMessage('Email inválido'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .withMessage('La contraseña debe contener al menos una letra mayúscula y un carácter especial'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
];

// Validaciones para login
export const loginValidations = [
  body(['identifier', 'email'])
    .custom((value, { req }) => {
      const identifier = req.body.identifier || req.body.email;
      if (!identifier || !String(identifier).trim()) {
        throw new Error('El usuario o email es requerido');
      }
      return true;
    }),
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida'),
];

// Validaciones para crear productos
export const productValidations = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('El nombre debe tener entre 2 y 200 caracteres'),
  body('slug')
    .trim()
    .isSlug()
    .withMessage('Slug inválido'),
  body('description')
    .trim()
    .isLength({ min: 10 })
    .withMessage('La descripción debe tener al menos 10 caracteres'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('El precio debe ser un número positivo'),
  body('categoryId')
    .notEmpty()
    .withMessage('La categoría es requerida'),
];

// Validaciones para actualizar productos (slug es opcional)
export const productUpdateValidations = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('El nombre debe tener entre 2 y 200 caracteres'),
  body('slug')
    .optional()
    .trim()
    .isSlug()
    .withMessage('Slug inválido'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10 })
    .withMessage('La descripción debe tener al menos 10 caracteres'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('El precio debe ser un número positivo'),
  body('categoryId')
    .optional()
    .notEmpty()
    .withMessage('La categoría es requerida'),
];

// Validaciones para categorías
export const categoryValidations = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('slug')
    .trim()
    .isSlug()
    .withMessage('Slug inválido'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La descripción no puede exceder 500 caracteres'),
];

// Validaciones para órdenes
export const orderValidations = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('La orden debe contener al menos un producto'),
  body('shippingAddress')
    .isObject()
    .withMessage('La dirección de envío es requerida'),
  body('paymentMethod')
    .notEmpty()
    .withMessage('El método de pago es requerido'),
];
