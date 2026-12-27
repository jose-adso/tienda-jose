import prisma from '../config/db.js';
import { formatProduct, getPagination, paginationMeta } from '../utils/query.js';
import { getSoldTotals, httpError } from './orderService.js';
import { listDays, toDay } from './statsService.js';

// Los productos sin vendedor y los del SUPERADMIN, que no se muestra a nadie, son de la tienda
const STORE = { id: 'store', name: 'Tienda' };
const storeProducts = { OR: [{ sellerId: null }, { seller: { role: 'SUPERADMIN' } }] };
const visibleSeller = { role: { not: 'SUPERADMIN' } };

// Página de productos, los más recientes primero, con unidades vendidas e ingresos
export const listProductsWithSales = async (where, query) => {
  const pagination = getPagination(query, 12);
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true, slug: true } } },
    }),
    prisma.product.count({ where }),
  ]);
  const soldTotals = await getSoldTotals(products.map((product) => product.id));
  return {
    products: products.map((product) => ({ ...formatProduct(product), ...soldTotals(product.id) })),
    pagination: paginationMeta(pagination, total),
  };
};

// Primer día de los últimos `count` meses, terminando en el actual
const listMonths = (now, count) => {
  const [year, month] = toDay(now).split('-').map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - count + i, 1)).toISOString().slice(0, 10));
};
const monthOf = (day) => `${day.slice(0, 7)}-01`;
// Lunes de la semana de un día AAAA-MM-DD
const weekOf = (day) => {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
};
// Ventas agrupadas en periodos: `keyOf` dice a cuál pertenece cada día
const toSeries = (starts, keyOf, sales) => {
  const series = new Map(starts.map((start) => [start, { start, sales: 0, units: 0 }]));
  for (const { day, quantity, price } of sales) {
    const entry = series.get(keyOf(day));
    if (!entry) continue;
    entry.sales += price * quantity;
    entry.units += quantity;
  }
  return [...series.values()];
};

// Lo publicado y vendido por cada vendedor, sin IVA ni envío. Lo cancelado solo cuenta en `byStatus`
// shortcut: suma en memoria, pasar a SQL si hay decenas de miles de ventas
export const getSellerTotals = async (now = new Date()) => {
  const [users, storeCount, items] = await Promise.all([
    prisma.user.findMany({
      where: { ...visibleSeller, OR: [{ role: 'VENDEDOR' }, { products: { some: {} } }] },
      select: { id: true, name: true, _count: { select: { products: true } } },
    }),
    prisma.product.count({ where: storeProducts }),
    prisma.orderItem.findMany({
      select: {
        quantity: true, price: true, status: true,
        order: { select: { createdAt: true } },
        product: { select: { id: true, name: true, slug: true, sellerId: true } },
      },
    }),
  ]);
  const months = listMonths(now, 6);
  const start = (seller) => ({ ...seller, unitsSold: 0, revenue: 0, byStatus: {}, sales: [], sold: new Map() });
  const store = start({ ...STORE, products: storeCount });
  const sellers = new Map(users.map(({ id, name, _count }) => [id, start({ id, name, products: _count.products })]));

  for (const { quantity, price, status, order, product } of items) {
    const entry = sellers.get(product.sellerId) ?? store;
    entry.byStatus[status] = (entry.byStatus[status] ?? 0) + 1;
    if (status === 'CANCELLED') continue;
    const sales = price * quantity;
    entry.unitsSold += quantity;
    entry.revenue += sales;
    entry.sales.push({ day: toDay(order.createdAt), quantity, price });
    const sold = entry.sold.get(product.id) ?? { id: product.id, name: product.name, slug: product.slug, units: 0, sales: 0 };
    entry.sold.set(product.id, { ...sold, units: sold.units + quantity, sales: sold.sales + sales });
  }

  return [...sellers.values(), ...(store.products > 0 ? [store] : [])]
    .map(({ sold, sales, ...seller }) => ({ ...seller, monthly: toSeries(months, monthOf, sales), topProducts: [...sold.values()].sort((a, b) => b.sales - a.sales).slice(0, 5) }))
    .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
};

// Qué productos y novedades son de un vendedor, o de la tienda
const findSeller = async (id) => {
  if (id === STORE.id) return { products: storeProducts, activity: { OR: [{ userId: null }, { user: { role: 'SUPERADMIN' } }] } };
  if (!(await prisma.user.findFirst({ where: { id, ...visibleSeller } }))) throw httpError(404, 'Vendedor no encontrado');
  return { products: { sellerId: id }, activity: { userId: id } };
};

const publishedDays = async (where) =>
  (await prisma.product.findMany({ where, select: { id: true, createdAt: true } })).map(({ id, createdAt }) => ({ id, day: toDay(createdAt) }));

// Hoy, últimos 7 y 30 días frente a los anteriores, y ventas por día, semana y mes
export const getSellerDetail = async (id, now = new Date()) => {
  const { products } = await findSeller(id);
  const [items, published] = await Promise.all([
    prisma.orderItem.findMany({
      where: { product: products, status: { not: 'CANCELLED' } },
      select: { quantity: true, price: true, order: { select: { createdAt: true } } },
    }),
    publishedDays(products),
  ]);
  const sales = items.map(({ quantity, price, order }) => ({ day: toDay(order.createdAt), quantity, price }));
  const totals = (days) => {
    const [total] = toSeries([''], (day) => (days.includes(day) ? '' : null), sales);
    return { sales: total.sales, units: total.units };
  };
  const today = toDay(now);
  const weeks = listDays(now, 12 * 7).map(weekOf);
  return {
    periods: [1, 7, 30].map((days) => {
      const range = listDays(now, days);
      return { days, ...totals(range), previousSales: totals(listDays(now, days, days)).sales, published: published.filter(({ day }) => range.includes(day)).length };
    }),
    series: {
      day: toSeries(listDays(now, 30), (day) => day, sales),
      week: toSeries([...new Set([...weeks, weekOf(today)])].slice(-12), weekOf, sales),
      month: toSeries(listMonths(now, 12), monthOf, sales),
    },
  };
};

// `days`: solo lo publicado en los últimos días, contando hoy
export const getSellerProducts = async (id, query, now = new Date()) => {
  const { products } = await findSeller(id);
  const days = Number(query.days);
  if (![1, 7, 30].includes(days)) return listProductsWithSales(products, query);
  const range = listDays(now, days);
  const ids = (await publishedDays(products)).filter(({ day }) => range.includes(day)).map((product) => product.id);
  return listProductsWithSales({ id: { in: ids } }, query);
};

export const getSellerActivity = async (id, query) => {
  const { activity: where } = await findSeller(id);
  const pagination = getPagination(query, 10);
  const [activities, total] = await Promise.all([
    prisma.activity.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { createdAt: 'desc' }, select: { id: true, type: true, text: true, createdAt: true } }),
    prisma.activity.count({ where }),
  ]);
  return { activities, pagination: paginationMeta(pagination, total) };
};
