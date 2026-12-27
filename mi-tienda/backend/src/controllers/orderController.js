import crypto from 'crypto';
import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import { contains, formatOrder, getPagination, paginationMeta } from '../utils/query.js';

const orderInclude = {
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
};

const httpError = (status, message) => Object.assign(new Error(message), { status });
// Pesos colombianos (COP), siempre sin centavos. frontend/src/utils/pricing.js repite estas reglas
const TAX_RATE = 0.19;
const SHIPPING_COST = 15000;
const FREE_SHIPPING_OVER = 200000;

// Cambia el estado y devuelve el stock una sola vez, aunque lleguen dos cancelaciones a la vez
const cancelAndRestock = (order) =>
  prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: 'CANCELLED' },
    });
    if (count === 0) throw httpError(409, 'El pedido cambió de estado, vuelve a intentarlo');

    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
  });

// Obtener órdenes del usuario autenticado
export const getMyOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const pagination = getPagination(req.query, 10);

    const where = { userId: req.user.id };
    if (status) {
      where.status = String(status);
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
        include: orderInclude,
      }),
      prisma.order.count({ where }),
    ]);

    // Calcular totales por estado
    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      where: { userId: req.user.id },
      _count: true,
    });

    res.status(200).json({
      success: true,
      data: {
        orders: orders.map(formatOrder),
        pagination: paginationMeta(pagination, total),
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
      include: orderInclude,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada',
      });
    }

    res.status(200).json({
      success: true,
      data: { order: formatOrder(order) },
    });
  } catch (error) {
    logger.error('Error obteniendo orden:', error);
    next(error);
  }
};

// Crear orden
export const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress, billingAddress, paymentMethod } = req.body;

    // Unir líneas repetidas del mismo producto
    const quantities = new Map();
    for (const { productId, quantity } of items) {
      quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    }

    // Todo o nada: precios de la base de datos y descuento de stock en la misma transacción
    const order = await prisma.$transaction(async (tx) => {
      const orderItems = [];

      for (const [productId, quantity] of quantities) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) throw httpError(404, 'Uno de los productos ya no está disponible');

        const { count } = await tx.product.updateMany({
          where: { id: productId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (count === 0) throw httpError(409, `Stock insuficiente para: ${product.name}`);

        orderItems.push({ productId, quantity, price: product.price });
      }

      const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const tax = Math.round(subtotal * TAX_RATE);
      const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_COST;

      return tx.order.create({
        data: {
          orderNumber: `ORD-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          userId: req.user.id,
          items: { create: orderItems },
          subtotal,
          tax,
          shipping,
          total: subtotal + tax + shipping,
          shippingAddress: JSON.stringify(shippingAddress),
          billingAddress: JSON.stringify(billingAddress || shippingAddress),
          paymentMethod,
        },
        include: orderInclude,
      });
    });

    logger.info(`Orden creada: ${order.orderNumber} por usuario ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Orden creada exitosamente',
      data: { order: formatOrder(order) },
    });
  } catch (error) {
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

    await cancelAndRestock(order);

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
    const { status, userId, search } = req.query;
    const pagination = getPagination(req.query, 20);

    const where = {};
    if (status) where.status = String(status);
    if (userId) where.userId = String(userId);
    if (search) {
      where.OR = [
        { orderNumber: contains(search) },
        { user: { name: contains(search) } },
        { user: { email: contains(search) } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          ...orderInclude,
        },
      }),
      prisma.order.count({ where }),
    ]);

    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      _count: true,
    });

    res.status(200).json({
      success: true,
      data: {
        orders: orders.map(formatOrder),
        pagination: paginationMeta(pagination, total),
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

    const current = await prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!current) throw httpError(404, 'Orden no encontrada');
    // Al cancelar se devolvió el stock, así que el pedido ya no se puede reactivar
    if (current.status === 'CANCELLED' && status !== 'CANCELLED') {
      throw httpError(400, 'Un pedido cancelado no se puede reactivar');
    }
    if (status === 'CANCELLED' && current.status !== 'CANCELLED') await cancelAndRestock(current);

    // Solo si nadie lo cambió entretanto: un pedido recién cancelado no debe revivir
    const { count } = await prisma.order.updateMany({
      where: { id, status: status === 'CANCELLED' ? 'CANCELLED' : current.status },
      data: { status },
    });
    if (count === 0) throw httpError(409, 'El pedido cambió de estado, vuelve a intentarlo');

    const order = await prisma.order.findUnique({
      where: { id },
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
      data: { order: formatOrder(order) },
    });
  } catch (error) {
    logger.error('Error actualizando estado de orden:', error);
    next(error);
  }
};
