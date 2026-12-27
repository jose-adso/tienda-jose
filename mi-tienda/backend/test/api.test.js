import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, address, startServer } from '../testing/server.js';

let prisma, base, api, newUser, order, product, admin, superadmin, stop;
const stock = async () => (await prisma.product.findUnique({ where: { id: product.id } })).stock;

before(async () => {
  ({ prisma, base, api, newUser, order, product, stop } = await startServer());
  admin = await newUser('ADMINISTRADOR');
  // Es quien vende el producto de prueba, así que puede cambiar su envío
  await prisma.product.update({ where: { id: product.id }, data: { sellerId: admin.id } });
  superadmin = (await api('POST', '/auth/login', { body: { identifier: 'root@test.local', password: PASSWORD } })).data;
});

after(() => stop?.());

test('un cliente no puede cambiarse el rol; el superadmin sí, y puede volver', async () => {
  const user = await newUser();
  assert.equal((await api('POST', '/auth/switch-role', { token: user.accessToken, body: { role: 'SUPERADMIN' } })).status, 403);
  const down = await api('POST', '/auth/switch-role', { token: superadmin.tokens.accessToken, body: { role: 'CLIENTE' } });
  assert.equal(down.data.user.role, 'CLIENTE');
  const up = await api('POST', '/auth/switch-role', { token: superadmin.tokens.accessToken, body: { role: 'SUPERADMIN' } });
  assert.equal(up.data.user.role, 'SUPERADMIN');
});

test('un administrador no puede crear, editar ni borrar superadministradores', async () => {
  const user = await newUser();
  const root = superadmin.user.id;
  const token = admin.accessToken;
  assert.equal((await api('PATCH', `/users/${user.id}/role`, { token, body: { role: 'SUPERADMIN' } })).status, 400);
  assert.equal((await api('PATCH', `/users/${root}/role`, { token, body: { role: 'CLIENTE' } })).status, 404);
  assert.equal((await api('PUT', `/users/${root}`, { token, body: { email: 'x@x.com' } })).status, 404);
  assert.equal((await api('DELETE', `/users/${root}`, { token })).status, 404);
  await api('PUT', `/users/${user.id}`, { token, body: { role: 'SUPERADMIN' } });
  assert.equal((await prisma.user.findUnique({ where: { id: user.id } })).role, 'USUARIO');
  assert.equal((await api('PATCH', `/users/${user.id}/role`, { token, body: { role: 'VENDEDOR' } })).status, 200);
});

test('login: sin coincidencias parciales, con mayúsculas y por nombre único', async () => {
  const login = (identifier) => api('POST', '/auth/login', { body: { identifier, password: PASSWORD } });
  assert.equal((await login('root')).status, 401);
  assert.equal((await login('ROOT@test.local')).status, 200);
  const a = await newUser();
  assert.equal((await login(a.name)).status, 200);
  await prisma.user.update({ where: { id: (await newUser()).id }, data: { name: a.name } });
  assert.equal((await login(a.name)).status, 401);
});

test('el refresh token renueva, no autentica, y el logout solo revoca el propio', async () => {
  const a = await newUser();
  const b = await newUser();
  assert.equal((await api('GET', '/auth/profile', { token: a.refreshToken })).status, 401);
  assert.equal((await api('POST', '/auth/refresh-token', { body: { refreshToken: { not: '' } } })).status, 401);
  await api('POST', '/auth/logout', { token: a.accessToken, body: { refreshToken: { not: '' } } });
  await api('POST', '/auth/logout', { token: a.accessToken, body: { refreshToken: b.refreshToken } });
  assert.equal((await api('POST', '/auth/refresh-token', { body: { refreshToken: b.refreshToken } })).status, 200);
  await api('POST', '/auth/logout', { token: b.accessToken, body: { refreshToken: b.refreshToken } });
  assert.equal((await api('POST', '/auth/refresh-token', { body: { refreshToken: b.refreshToken } })).status, 401);
});

test('cambiar contraseña exige la actual y cierra las otras sesiones', async () => {
  const user = await newUser();
  const change = (currentPassword) =>
    api('POST', '/auth/change-password', { token: user.accessToken, body: { currentPassword, newPassword: 'Nueva!4567' } });
  assert.equal((await change('mala')).status, 400);
  assert.equal((await change(PASSWORD)).status, 200);
  assert.equal((await api('POST', '/auth/refresh-token', { body: { refreshToken: user.refreshToken } })).status, 401);
  assert.equal((await api('POST', '/auth/login', { body: { identifier: user.email, password: 'Nueva!4567' } })).status, 200);
});

test('pedido: total calculado en servidor, stock descontado y devuelto una vez', async () => {
  const { accessToken: token } = await newUser();
  const initial = await stock();
  const created = await order(token, [{ productId: product.id, quantity: 1 }, { productId: product.id, quantity: 2 }]);
  assert.equal(created.status, 201);
  const { id, subtotal, tax, shipping, total, items, shippingAddress } = created.data.order;
  assert.deepEqual([subtotal, tax, shipping, total], [180015, 34203, 15000, 229218]);
  assert.equal(items[0].price, 60005);
  assert.deepEqual(items[0].product.images, ['/uploads/a.png']);
  assert.equal(shippingAddress.city, 'Medellín');
  assert.equal(await stock(), initial - 3);

  const other = await newUser();
  assert.equal((await api('GET', `/orders/${id}`, { token: other.accessToken })).status, 404);
  const cancels = await Promise.all([1, 2].map(() => api('PATCH', `/orders/${id}/cancel`, { token })));
  assert.equal(cancels.filter((r) => r.status === 200).length, 1);
  assert.equal(await stock(), initial);
  assert.equal((await api('PATCH', `/orders/${id}/status`, { token: admin.accessToken, body: { status: 'SHIPPED' } })).status, 400);
});

test('pedido: rechaza cantidades negativas, exceso de stock y datos incompletos', async () => {
  const { accessToken: token } = await newUser();
  const initial = await stock();
  const one = [{ productId: product.id, quantity: 1 }];
  assert.equal((await order(token, [{ productId: product.id, quantity: -5 }])).status, 400);
  assert.equal((await order(token, [{ productId: product.id, quantity: 999 }])).status, 409);
  // Si falla un producto no debe quedar descontado el stock del anterior
  assert.equal((await order(token, [...one, { productId: 'no-existe', quantity: 1 }])).status, 404);
  assert.equal((await order(token, one, { shippingAddress: { ...address, city: '' } })).status, 400);
  assert.equal((await order(token, one, { paymentMethod: 'gratis' })).status, 400);
  assert.equal(await stock(), initial);
});

test('productos: búsqueda, orden, paginación y edición con lista blanca', async () => {
  assert.equal((await api('GET', '/products?search=NIKE')).data.products.length, 1);
  assert.equal((await api('GET', '/products?page=abc&limit=99999&minPrice=x')).data.pagination.limit, 100);
  const token = admin.accessToken;
  const edited = await api('PUT', `/products/${product.id}`, { token, body: { stock: 20, createdAt: '2000-01-01T00:00:00Z' } });
  assert.equal(edited.data.product.stock, 20);
  assert.notEqual(edited.data.product.createdAt.slice(0, 4), '2000');
  assert.equal((await api('PUT', `/products/${product.id}`, { token, body: { price: -1 } })).status, 400);
});

test('admin: lista pedidos y no puede borrar un producto ya vendido', async () => {
  const { accessToken } = await newUser();
  await order(accessToken, [{ productId: product.id, quantity: 1 }]);
  const list = await api('GET', '/orders/all', { token: admin.accessToken });
  assert.ok(list.data.orders.length > 0 && list.data.orders[0].user.email);
  assert.equal((await api('GET', '/orders/all', { token: accessToken })).status, 403);
  assert.equal((await api('DELETE', `/products/${product.id}`, { token: admin.accessToken })).status, 409);
});

test('subidas: solo quien puede vender y solo imágenes', async () => {
  const upload = (token, name, type) => {
    const form = new FormData();
    form.append('images', new Blob(['x'], { type }), name);
    return fetch(`${base}/upload/images`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: form });
  };
  assert.equal((await upload((await newUser()).accessToken, 'a.png', 'image/png')).status, 403);
  assert.equal((await upload(admin.accessToken, 'a.html', 'image/png')).status, 400);
});

test('métricas: solo admin, comparan periodos por día local y excluyen cancelados', async () => {
  const { accessToken, id: userId } = await newUser();
  assert.equal((await api('GET', '/stats', { token: accessToken })).status, 403);
  assert.equal((await api('GET', '/stats?days=5', { token: admin.accessToken })).status, 400);
  assert.equal((await api('GET', '/stats', { token: admin.accessToken })).data.daily.length, 30);

  const { getStats } = await import('../src/services/statsService.js');
  const create = (createdAt, total, status = 'DELIVERED') =>
    prisma.order.create({
      data: {
        orderNumber: `S-${createdAt}-${status}`, userId, status, total, subtotal: total, tax: 0, shipping: 0,
        shippingAddress: '{}', billingAddress: '{}', paymentMethod: 'cash_on_delivery', createdAt: new Date(createdAt),
        items: { create: [{ productId: product.id, quantity: 2, price: total / 2 }] },
      },
    });
  // Fecha pasada para no mezclarse con los pedidos de las otras pruebas
  await create('2020-06-10T18:00:00Z', 200);
  await create('2020-06-11T03:00:00Z', 100); // 22:00 del día 10 en Bogotá
  await create('2020-06-10T19:00:00Z', 999, 'CANCELLED');
  await create('2020-06-02T18:00:00Z', 50); // periodo anterior

  const stats = await getStats(7, new Date('2020-06-10T23:00:00Z'));
  assert.deepEqual(stats.current, { sales: 300, orders: 2, averageOrder: 150, newCustomers: 0 });
  assert.equal(stats.previous.sales, 50);
  assert.equal(stats.daily[0].date, '2020-06-04');
  assert.deepEqual(stats.daily.at(-1), { date: '2020-06-10', sales: 300, orders: 2 });
  assert.equal(stats.topProducts[0].units, 4);
});

test('admin: busca pedidos por cliente', async () => {
  const user = await newUser();
  await order(user.accessToken, [{ productId: product.id, quantity: 1 }]);
  const { data } = await api('GET', `/orders/all?search=${encodeURIComponent(user.email.toUpperCase())}`, { token: admin.accessToken });
  assert.deepEqual(data.orders.map((item) => item.user.email), [user.email]);
});
