import prisma from '../config/db.js';
import { formatProduct } from '../utils/query.js';

const DAY = 24 * 60 * 60 * 1000;
export const LOW_STOCK = 5;

// en-CA produce AAAA-MM-DD; la zona evita que una venta nocturna cuente al día siguiente
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: process.env.STORE_TIME_ZONE || 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const toDay = (date) => dayFormat.format(date);

// `count` días consecutivos que terminan `offset` días antes de hoy, del más antiguo al más reciente
const listDays = (now, count, offset = 0) => {
  const today = Date.parse(toDay(now)); // medianoche UTC del día local: sumar días no sufre cambios de horario
  return Array.from({ length: count }, (_, i) =>
    new Date(today - (offset + count - 1 - i) * DAY).toISOString().slice(0, 10));
};

const round = (amount) => Math.round(amount * 100) / 100;

const summarize = (orders, customers, days) => {
  const range = new Set(days);
  const inRange = orders.filter((order) => range.has(order.day));
  const sales = round(inRange.reduce((sum, order) => sum + order.total, 0));
  return {
    sales,
    orders: inRange.length,
    averageOrder: inRange.length ? round(sales / inRange.length) : 0,
    newCustomers: customers.filter((day) => range.has(day)).length,
  };
};

const rankProducts = (orders) => {
  const products = new Map();
  for (const { productId, quantity, price, product } of orders.flatMap((order) => order.items)) {
    const entry = products.get(productId) ?? { id: productId, name: product.name, slug: product.slug, units: 0, sales: 0 };
    entry.units += quantity;
    entry.sales = round(entry.sales + price * quantity);
    products.set(productId, entry);
  }
  return [...products.values()].sort((a, b) => b.sales - a.sales).slice(0, 5);
};

// Resumen de los últimos `days` días frente a los `days` anteriores. Los pedidos cancelados no son ventas.
// shortcut: agrega en memoria, pasar a SQL si hay decenas de miles de pedidos por periodo
export const getStats = async (days, now = new Date()) => {
  const since = new Date(now.getTime() - (days * 2 + 1) * DAY);

  const [orderRows, customerRows, statusRows, lowStock, lowStockCount] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { not: 'CANCELLED' } },
      select: {
        createdAt: true,
        total: true,
        items: { select: { productId: true, quantity: true, price: true, product: { select: { name: true, slug: true } } } },
      },
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: since }, role: { in: ['CLIENTE', 'USUARIO'] } },
      select: { createdAt: true },
    }),
    prisma.order.groupBy({ by: ['status'], _count: true }),
    prisma.product.findMany({
      where: { stock: { lte: LOW_STOCK } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      take: 6,
      select: { id: true, name: true, slug: true, stock: true, images: true },
    }),
    prisma.product.count({ where: { stock: { lte: LOW_STOCK } } }),
  ]);

  const orders = orderRows.map((order) => ({ ...order, day: toDay(order.createdAt) }));
  const customers = customerRows.map(({ createdAt }) => toDay(createdAt));
  const currentDays = listDays(now, days);

  const daily = new Map(currentDays.map((date) => [date, { date, sales: 0, orders: 0 }]));
  for (const order of orders) {
    const entry = daily.get(order.day);
    if (!entry) continue;
    entry.sales = round(entry.sales + order.total);
    entry.orders += 1;
  }

  return {
    days,
    current: summarize(orders, customers, currentDays),
    previous: summarize(orders, customers, listDays(now, days, days)),
    daily: [...daily.values()],
    ordersByStatus: Object.fromEntries(statusRows.map(({ status, _count }) => [status, _count])),
    topProducts: rankProducts(orders.filter((order) => daily.has(order.day))),
    lowStock: { count: lowStockCount, products: lowStock.map(formatProduct) },
  };
};
