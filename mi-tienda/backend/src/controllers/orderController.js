import crypto from 'crypto';
import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import {
  ORDER_STATUSES, TAX_RATE, cancelOwnOrder, getSales, httpError, notifySellers, setSaleStatus,
} from '../services/orderService.js';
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

// Pesos colombianos (COP), siempre sin centavos. frontend/src/utils/pricing.js repite estas reglas
const SHIPPING_COST = 15000;
const FREE_SHIPPING_OVER = 200000;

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

    await notifySellers(order.id, 'SALE').catch((error) => logger.error('Aviso de venta:', error));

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
    const order = await cancelOwnOrder(req.params.id, req.user.id);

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
          items: {
            include: {
              product: { select: { id: true, name: true, slug: true, images: true, seller: { select: { name: true, role: true } } } },
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      _count: true,
    });

    // El SUPERADMIN no se muestra: lo que vende aparece como de la tienda
    for (const { product } of orders.flatMap((order) => order.items)) {
      product.seller = product.seller && product.seller.role !== 'SUPERADMIN' ? { name: product.seller.name } : null;
    }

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

// Ventas de quien consulta: solo los productos que subió
export const getMySales = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await getSales(req.user, req.query, getPagination(req.query, 20)) });
  } catch (error) {
    next(error);
  }
};

// Cambiar el envío de los productos propios de un pedido
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) throw httpError(400, 'Estado de orden inválido');

    const order = await setSaleStatus(req.params.id, req.user, status);
    logger.info(`Envío actualizado: ${order.orderNumber} a ${status} por ${req.user.id}`);

    res.status(200).json({ success: true, message: 'Estado de envío actualizado', data: { order } });
  } catch (error) {
    next(error);
  }
};
