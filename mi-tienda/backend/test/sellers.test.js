// Tienda con varios vendedores: cada quien ve y gestiona solo lo suyo
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { address, startServer } from '../testing/server.js';

let ctx;
let ana;
let luis;
let admin;
let root;
let buyer;
let shirt; // de Ana
let mug; // de Luis

const publish = async (seller, slug, price, images = []) =>
  (await ctx.api('POST', '/products', {
    token: seller.accessToken,
    body: { name: slug, slug, description: 'Producto de prueba', price, stock: 10, images, categoryId: ctx.category.id },
  })).data.product;
const buy = async (...products) =>
  (await ctx.order(buyer.accessToken, products.map(({ id }) => ({ productId: id, quantity: 2 })))).data.order;
const setStatus = (user, id, status) => ctx.api('PATCH', `/orders/${id}/status`, { token: user.accessToken, body: { status } });
const seen = async (id) => (await ctx.api('GET', `/orders/${id}`, { token: buyer.accessToken })).data.order;
const sales = async (user, query = '') => (await ctx.api('GET', `/orders/sales?${query}`, { token: user.accessToken })).data;
const stockOf = async ({ id }) => (await ctx.prisma.product.findUnique({ where: { id } })).stock;

before(async () => {
  ctx = await startServer();
  [ana, luis] = [await ctx.newUser('VENDEDOR'), await ctx.newUser('VENDEDOR')];
  admin = await ctx.newUser('ADMINISTRADOR');
  root = await ctx.newUser('SUPERADMIN');
  buyer = await ctx.newUser();
  shirt = await publish(ana, 'camisa', 50000);
  mug = await publish(luis, 'taza', 30000);
});
after(() => ctx?.stop());

test('cada vendedor ve solo sus productos y no puede tocar los demás', async () => {
  const mine = await ctx.api('GET', '/products/mine', { token: ana.accessToken });
  assert.deepEqual(mine.data.products.map(({ slug }) => slug), ['camisa']);
  assert.equal((await ctx.api('PUT', `/products/${mug.id}`, { token: ana.accessToken, body: { price: 1 } })).status, 404);
  assert.equal((await ctx.api('DELETE', `/products/${mug.id}`, { token: ana.accessToken })).status, 404);
  // Ni adjudicarse o regalar un producto
  await ctx.api('PUT', `/products/${shirt.id}`, { token: ana.accessToken, body: { sellerId: luis.id, stock: 10 } });
  assert.equal((await ctx.prisma.product.findUnique({ where: { id: shirt.id } })).sellerId, ana.id);
  // El administrador sí modera los productos de cualquiera, sin quedárselos
  assert.equal((await ctx.api('PUT', `/products/${mug.id}`, { token: admin.accessToken, body: { price: 31000 } })).status, 200);
  assert.equal((await ctx.prisma.product.findUnique({ where: { id: mug.id } })).sellerId, luis.id);
  await ctx.api('PUT', `/products/${mug.id}`, { token: luis.accessToken, body: { price: 30000 } });
});

test('pedido con dos vendedores: cada uno ve y avanza solo su parte', async () => {
  const { id } = await buy(shirt, mug);
  const { orders: [sale] } = await sales(ana);
  assert.deepEqual(sale.items.map(({ product }) => product.slug), ['camisa']);
  assert.equal(sale.total, 100000); // lo suyo, no el total del pedido
  assert.deepEqual(sale.shippingAddress, address);
  const raw = JSON.stringify(sale);
  for (const secret of ['taza', buyer.email, luis.id]) assert.ok(!raw.includes(secret), secret);

  const updated = await setStatus(ana, id, 'OUT_FOR_DELIVERY');
  assert.deepEqual([updated.status, updated.data.order.status], [200, 'OUT_FOR_DELIVERY']);
  let order = await seen(id);
  assert.deepEqual(Object.fromEntries(order.items.map((item) => [item.product.slug, item.status])), { camisa: 'OUT_FOR_DELIVERY', taza: 'PENDING' });
  assert.equal(order.status, 'PENDING'); // manda la parte más atrasada
  assert.equal((await ctx.api('PATCH', `/orders/${id}/cancel`, { token: buyer.accessToken })).status, 404); // ya va en camino

  await setStatus(luis, id, 'SHIPPED');
  assert.equal((await seen(id)).status, 'SHIPPED');
  await Promise.all([setStatus(ana, id, 'DELIVERED'), setStatus(luis, id, 'DELIVERED')]);
  order = await seen(id);
  assert.equal(order.status, 'DELIVERED');
});

test('administradores: ven todo, pero no cambian el envío de lo que no venden', async () => {
  const { id } = await buy(shirt, mug);
  for (const user of [admin, root]) {
    assert.equal((await setStatus(user, id, 'SHIPPED')).status, 403);
    assert.equal((await setStatus(user, id, 'CANCELLED')).status, 403);
    const { data } = await ctx.api('GET', '/orders/all?status=PENDING', { token: user.accessToken });
    const found = data.orders.find((order) => order.id === id);
    assert.deepEqual(found.items.map(({ product }) => product.seller.name).sort(), [ana.name, luis.name].sort());
    assert.deepEqual((await sales(user)).orders, []);
  }
  assert.equal((await seen(id)).status, 'PENDING');
  assert.equal((await setStatus(ana, 'no-existe', 'SHIPPED')).status, 404);
  assert.equal((await setStatus(ana, id, 'PERDIDO')).status, 400);
});

test('los productos de la tienda, sin vendedor, los atiende solo el superadministrador', async () => {
  const { id } = await buy(ctx.product);
  assert.equal((await setStatus(ana, id, 'SHIPPED')).status, 403);
  assert.equal((await setStatus(admin, id, 'SHIPPED')).status, 403);
  assert.equal((await setStatus(root, id, 'SHIPPED')).status, 200);
  assert.deepEqual((await sales(root, 'status=SHIPPED')).orders.map((order) => order.id), [id]);
});

test('cancelar una parte: devuelve su stock una vez y el cliente no la paga', async () => {
  const [shirts, mugs] = [await stockOf(shirt), await stockOf(mug)];
  const { id, shipping } = await buy(shirt, mug);
  const results = await Promise.all([1, 2].map(() => setStatus(luis, id, 'CANCELLED')));
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 400]);
  assert.deepEqual([await stockOf(shirt), await stockOf(mug)], [shirts - 2, mugs]);
  const order = await seen(id);
  assert.deepEqual([order.status, order.subtotal, order.tax, order.total], ['PENDING', 100000, 19000, 119000 + shipping]);
  assert.equal((await setStatus(luis, id, 'SHIPPED')).status, 400); // no revive

  // El cliente cancela el resto: solo vuelve el stock que faltaba
  assert.equal((await ctx.api('PATCH', `/orders/${id}/cancel`, { token: buyer.accessToken })).status, 200);
  assert.deepEqual([await stockOf(shirt), await stockOf(mug)], [shirts, mugs]);
  assert.equal((await seen(id)).status, 'CANCELLED');
});

test('unidades e ingresos por producto, contadores y búsqueda, sin lo cancelado ni lo ajeno', async () => {
  const [product] = (await ctx.api('GET', '/products/mine', { token: luis.accessToken })).data.products;
  assert.deepEqual([product.unitsSold, product.revenue], [4, 120000]); // dos pedidos vivos de 2 tazas
  const { stats, pagination } = await sales(luis);
  assert.deepEqual(Object.fromEntries(stats.map(({ status, _count }) => [status, _count])), {
    PENDING: 1, PROCESSING: 0, SHIPPED: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 1, CANCELLED: 1,
  });
  assert.equal(pagination.total, 3);
  assert.equal((await sales(luis, 'search=taza')).pagination.total, 3);
  assert.equal((await sales(luis, 'search=camisa')).pagination.total, 0);
});

test('borrar un producto no borra una imagen que usa otro vendedor', async () => {
  const image = '/uploads/prueba-compartida.png';
  mkdirSync('public/uploads', { recursive: true });
  writeFileSync(`public${image}`, 'x');
  const [first, second] = [await publish(ana, 'foto-1', 1000, [image]), await publish(luis, 'foto-2', 1000, [image])];
  await ctx.api('DELETE', `/products/${second.id}`, { token: luis.accessToken });
  assert.ok(existsSync(`public${image}`));
  await ctx.api('DELETE', `/products/${first.id}`, { token: ana.accessToken });
  assert.ok(!existsSync(`public${image}`));
});
