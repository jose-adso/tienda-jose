import prisma from '../config/db.js';
import { recordActivity } from './activityService.js';
import { notify, sellerIds } from './notificationService.js';
import { contains, formatOrder, paginationMeta } from '../utils/query.js';

export const TAX_RATE = 0.19;
// Orden del trámite de envío, y al final el estado sin retorno
const FLOW = ['PENDING', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
export const ORDER_STATUSES = [...FLOW, 'CANCELLED'];

export const httpError = (status, message) => Object.assign(new Error(message), { status });

// Productos que vende cada quien. Los que no tienen vendedor son de la tienda: los atiende el SUPERADMIN
export const ownedBy = ({ id, role }) =>
  role === 'SUPERADMIN' ? { OR: [{ sellerId: id }, { sellerId: null }] } : { sellerId: id };

export const isSoldBy = (user, product) =>
  product.sellerId === user.id || (user.role === 'SUPERADMIN' && !product.sellerId);

const SELLER_EVENTS = {
  SALE: { notice: 'Nueva venta: prepara el envío', activity: 'Vendió' },
  CANCELLED: { notice: 'El cliente canceló un pedido', activity: 'Le cancelaron' },
};

// Avisa a cada vendedor del pedido, una vez a cada uno, y lo anota en sus novedades
export const notifySellers = async (orderId, type) => {
  const { notice, activity } = SELLER_EVENTS[type];
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { product: { select: { name: true, sellerId: true } } } } },
  });
  const sellers = new Set(order.items.map(({ product }) => product.sellerId));
  const userIds = await Promise.all([...sellers].map(sellerIds));
  await notify([...new Set(userIds.flat())], { audience: 'seller', text: notice, link: `/admin/sales?search=${order.orderNumber}` });
  for (const sellerId of sellers) {
    const mine = order.items.filter(({ product }) => product.sellerId === sellerId);
    await recordActivity(sellerId, type, `${activity} ${mine.map(({ quantity, product }) => `${quantity} × ${product.name}`).join(', ')}`);
  }
};

const isLive = (item) => item.status !== 'CANCELLED';
const sumItems = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);

// El pedido va tan avanzado como su parte más atrasada, sin contar lo cancelado
export const overallStatus = (items) =>
  FLOW.find((status) => items.some((item) => item.status === status)) ?? 'CANCELLED';

// Único punto que cambia estados: `select` elige los productos afectados o lanza un error
const changeItems = (orderId, status, select) =>
  prisma.$transaction(async (tx) => {
    // Escribir primero bloquea el pedido: dos cambios a la vez se hacen uno tras otro
    const { count } = await tx.order.updateMany({ where: { id: orderId }, data: { updatedAt: new Date() } });
    if (count === 0) throw httpError(404, 'Orden no encontrada');

    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: { select: { sellerId: true } } } } },
    });
    const changed = new Set(select(order).map((item) => item.id));

    if (status === 'CANCELLED') {
      for (const { id, productId, quantity } of order.items) {
        if (changed.has(id)) await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity } } });
      }
    }
    await tx.orderItem.updateMany({ where: { id: { in: [...changed] } }, data: { status } });

    const items = order.items.map((item) => (changed.has(item.id) ? { ...item, status } : item));
    const live = items.filter(isLive);
    const data = { status: overallStatus(items) };
    // Si se cancela solo una parte, el cliente no debe pagarla. El envío ya acordado no cambia
    if (status === 'CANCELLED' && live.length > 0) {
      data.subtotal = sumItems(live);
      data.tax = Math.round(data.subtotal * TAX_RATE);
      data.total = data.subtotal + data.tax + order.shipping;
    }
    return tx.order.update({ where: { id: orderId }, data });
  });

// El cliente cancela mientras ningún vendedor haya empezado
export const cancelOwnOrder = async (orderId, userId) => {
  const order = await changeItems(orderId, 'CANCELLED', (order) => {
    const live = order.items.filter(isLive);
    if (order.userId !== userId || live.length === 0 || live.some((item) => item.status !== 'PENDING')) {
      throw httpError(404, 'Orden no encontrada o no se puede cancelar');
    }
    return live;
  });
  await notifySellers(orderId, 'CANCELLED');
  return order;
};

const STATUS_TEXT = {
  PENDING: 'pendiente',
  PROCESSING: 'en preparación',
  SHIPPED: 'enviado',
  OUT_FOR_DELIVERY: 'en reparto',
  DELIVERED: 'entregado',
  CANCELLED: 'cancelado por quien lo vende',
};

// Quien vende cambia el estado de sus productos, nunca el de los demás
export const setSaleStatus = async (orderId, user, status) => {
  const isMine = ({ product }) => isSoldBy(user, product);
  const { userId } = await changeItems(orderId, status, (order) => {
    const mine = order.items.filter(isMine);
    if (mine.length === 0) throw httpError(403, 'Solo quien vende el producto puede cambiar su envío');
    // Al cancelar se devolvió el stock, así que ya no se puede reactivar
    const live = mine.filter(isLive);
    if (live.length === 0) throw httpError(400, 'Un pedido cancelado no se puede reactivar');
    return live;
  });
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: saleSelect(user) });
  const [{ product }, ...others] = order.items;
  const what = `${product.name}${others.length > 0 ? ` y ${others.length} más` : ''}: ${STATUS_TEXT[status]}`;
  await recordActivity(user.id, 'SHIPPING', `Cambió el envío de ${what}`);
  await notify([userId], {
    audience: 'customer',
    text: what,
    link: `/orders/${orderId}`,
  });
  return toSale(order);
};

// Lo que ve quien vende: sus productos y a dónde enviarlos. Ni otros vendedores, ni el total, ni el email
const saleSelect = (user) => ({
  id: true,
  orderNumber: true,
  createdAt: true,
  shippingAddress: true,
  paymentMethod: true,
  items: {
    where: { product: ownedBy(user) },
    select: {
      id: true, quantity: true, price: true, status: true,
      product: { select: { id: true, name: true, slug: true, images: true } },
    },
  },
});

const toSale = (order) => {
  const sale = { ...formatOrder(order), billingAddress: undefined };
  const live = sale.items.filter(isLive);
  return { ...sale, status: overallStatus(sale.items), total: sumItems(live.length > 0 ? live : sale.items) };
};

export const getSales = async (user, { status, search }, pagination) => {
  const product = ownedBy(user);
  const where = {
    items: { some: { product, ...(status && { status: String(status) }) } },
    ...(search && {
      OR: [
        { orderNumber: contains(search) },
        { user: { name: contains(search) } },
        { items: { some: { product: { AND: [product, { name: contains(search) }] } } } },
      ],
    }),
  };
  const [orders, total, statuses] = await Promise.all([
    prisma.order.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { createdAt: 'desc' }, select: saleSelect(user) }),
    prisma.order.count({ where }),
    prisma.orderItem.findMany({ where: { product }, distinct: ['orderId', 'status'], select: { status: true } }),
  ]);
  return {
    orders: orders.map(toSale),
    pagination: paginationMeta(pagination, total),
    stats: ORDER_STATUSES.map((key) => ({ status: key, _count: statuses.filter((item) => item.status === key).length })),
  };
};

// Unidades e ingresos por producto, sin contar lo cancelado
export const getSoldTotals = async (productIds) => {
  const items = await prisma.orderItem.findMany({
    where: { productId: { in: productIds }, status: { not: 'CANCELLED' } },
    select: { productId: true, quantity: true, price: true },
  });
  return (productId) => {
    const own = items.filter((item) => item.productId === productId);
    return { unitsSold: own.reduce((sum, item) => sum + item.quantity, 0), revenue: sumItems(own) };
  };
};
