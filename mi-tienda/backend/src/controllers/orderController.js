import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import { validationResult } from 'express-validator';

// Obtener órdenes del usuario autenticado
export const getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { userId: req.user.id };
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: true,
                },
              },
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    // Calcular totales por estado
    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      where: { userId: req.user.id },
      _count: true,
    });

    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        stats: statusCounts,
      },
    });
  } catch (error) {
    logger.error('Error obteniendo órdenes:', error);
    next(error);
  }
};

// Obtener una orden por ID
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada',
      });
    }

    res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    logger.error('Error obteniendo orden:', error);
    next(error);
  }
};

// Crear orden
export const createOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos inválidos',
        errors: errors.array(),
      });
    }

    const { items, shippingAddress, billingAddress, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'La orden debe contener al menos un producto',
      });
    }

    // Calcular subtotal
    let subtotal = 0;

    // Verificar stock y calcular total
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Producto no encontrado: ${item.productId}`,
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Stock insuficiente para: ${product.name}`,
        });
      }

      subtotal += product.price * item.quantity;
    }

    const tax = subtotal * 0.16; // 16% IVA
    const shipping = subtotal > 1000 ? 0 : 99; // Envío gratis sobre $1000
    const total = subtotal + tax + shipping;

    // Generar número de orden
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Crear orden
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: req.user.id,
        items: {
          create: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: 0, // Se actualizará después
          })),
        },
        subtotal,
        tax,
        shipping,
        total,
        shippingAddress: typeof shippingAddress === 'object' ? shippingAddress : JSON.parse(shippingAddress),
        billingAddress: typeof billingAddress === 'object' ? billingAddress : JSON.parse(billingAddress || shippingAddress),
        paymentMethod,
        status: 'PENDING',
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: true,
                price: true,
              },
            },
          },
        },
      },
    });

    // Actualizar precios de items y stock
    for (const item of order.items) {
      await prisma.orderItem.update({
        where: { id: item.id },
        data: { price: item.product.price },
      });

      // Reducir stock
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });
    }

    logger.info(`Orden creada: ${order.orderNumber} por usuario ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Orden creada exitosamente',
      data: { order },
    });
  } catch (error) {
    logger.error('Error creando orden:', error);
    next(error);
  }
};

// Cancelar orden
export const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: req.user.id,
        status: 'PENDING',
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada o no se puede cancelar',
      });
    }

    // Restaurar stock
    for (const item of order.items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            increment: item.quantity,
          },
        },
      });
    }

    // Actualizar estado de la orden
    await prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    logger.info(`Orden cancelada: ${order.orderNumber}`);

    res.status(200).json({
      success: true,
      message: 'Orden cancelada exitosamente',
    });
  } catch (error) {
    logger.error('Error cancelando orden:', error);
    next(error);
  }
};

// Admin: Obtener todas las órdenes
export const getAllOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, userId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (status) where.status = status;
    if (userId) where.userId = userId;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: true,
                },
              },
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      _count: true,
    });

    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        stats: statusCounts,
      },
    });
  } catch (error) {
    logger.error('Error obteniendo todas las órdenes:', error);
    next(error);
  }
};

// Admin: Actualizar estado de orden
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado de orden inválido',
      });
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    logger.info(`Estado de orden actualizado: ${order.orderNumber} a ${status}`);

    res.status(200).json({
      success: true,
      message: 'Estado de orden actualizado exitosamente',
      data: { order },
    });
  } catch (error) {
    logger.error('Error actualizando estado de orden:', error);
    next(error);
  }
};
