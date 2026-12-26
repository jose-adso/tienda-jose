import { body, validationResult } from 'express-validator';

// Middleware para manejar errores de validación
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg);
    return res.status(400).json({
      success: false,
      message: errorMessages[0],
      errors: errorMessages,
    });
  }
  next();
};

// bcrypt ignora lo que pase de 72 bytes, de ahí el máximo
const strongPassword = (field) =>
  body(field)
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('La contraseña debe tener entre 8 y 72 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .withMessage('La contraseña debe contener una mayúscula, una minúscula y un carácter especial');

// Validaciones para registro
export const registerValidations = [
  body('email')
    .isString()
    .isEmail()
    .withMessage('Email inválido')
    .toLowerCase(),
  strongPassword('password'),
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
    .isString()
    .notEmpty()
    .withMessage('La contraseña es requerida'),
];

// Validaciones para el perfil propio
export const profileValidations = [
  body('name')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('avatar')
    .optional({ values: 'null' })
    .isURL({ protocols: ['https'] })
    .withMessage('El avatar debe ser una URL https'),
];

export const changePasswordValidations = [
  body('currentPassword')
    .isString()
    .notEmpty()
    .withMessage('Escribe tu contraseña actual'),
  strongPassword('newPassword'),
];

// Validaciones para editar usuarios (admin)
export const userUpdateValidations = [
  ...profileValidations,
  body('email')
    .optional()
    .isString()
    .isEmail()
    .withMessage('Email inválido')
    .toLowerCase(),
];

// Campos comunes de producto que son opcionales tanto al crear como al editar
const productOptionalFields = [
  body('comparePrice')
    .optional({ values: 'null' })
    .isFloat({ min: 0 })
    .withMessage('El precio comparativo debe ser un número positivo')
    .toFloat(),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('El stock debe ser un entero no negativo')
    .toInt(),
  body('sku')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('SKU inválido'),
  body('images')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Máximo 10 imágenes por producto'),
  body('images.*')
    .isString()
    .matches(/^(\/uploads\/|https:\/\/)/)
    .withMessage('Imagen inválida'),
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
    .withMessage('El precio debe ser un número positivo')
    .toFloat(),
  body('categoryId')
    .isString()
    .notEmpty()
    .withMessage('La categoría es requerida'),
  ...productOptionalFields,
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
    .withMessage('El precio debe ser un número positivo')
    .toFloat(),
  body('categoryId')
    .optional()
    .isString()
    .notEmpty()
    .withMessage('La categoría es requerida'),
  ...productOptionalFields,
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
const addressFields = ['firstName', 'lastName', 'address', 'city', 'state', 'zipCode', 'country', 'phone'];

export const PAYMENT_METHODS = ['cash_on_delivery', 'bank_transfer'];

export const orderValidations = [
  body('items')
    .isArray({ min: 1, max: 100 })
    .withMessage('La orden debe contener al menos un producto'),
  body('items.*.productId')
    .isString()
    .notEmpty()
    .withMessage('Producto inválido'),
  // Sin este mínimo, una cantidad negativa restaba dinero del total
  body('items.*.quantity')
    .isInt({ min: 1, max: 999 })
    .withMessage('La cantidad debe ser un entero mayor que cero')
    .toInt(),
  body('shippingAddress')
    .isObject()
    .withMessage('La dirección de envío es requerida')
    .customSanitizer((address) =>
      Object.fromEntries(addressFields.map((field) => [field, String(address?.[field] ?? '').trim()]))),
  ...addressFields.map((field) =>
    body(`shippingAddress.${field}`)
      .isLength({ min: 1, max: 200 })
      .withMessage('Completa todos los datos de envío')),
  body('billingAddress')
    .optional()
    .isObject()
    .withMessage('Dirección de facturación inválida')
    .customSanitizer((address) =>
      Object.fromEntries(addressFields.map((field) => [field, String(address?.[field] ?? '').trim().slice(0, 200)]))),
  body('paymentMethod')
    .isIn(PAYMENT_METHODS)
    .withMessage('Método de pago inválido'),
];
