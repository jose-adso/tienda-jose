import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'tienda-test-'));
Object.assign(process.env, {
  DATABASE_URL: `file:${path.join(dir, 'test.db').replace(/\\/g, '/')}`,
  JWT_SECRET: 'secreto-solo-para-pruebas-0123456789abcdef',
  NODE_ENV: 'test',
  ADMIN_EMAIL: 'root@test.local',
});

const PASSWORD = 'Prueba!123';
const address = {
  firstName: 'Ana', lastName: 'Ruiz', address: 'Calle 1', city: 'CDMX',
  state: 'CDMX', zipCode: '01000', country: 'México', phone: '5555555555',
};
let prisma, server, base, product, admin, superadmin;

const api = async (method, url, { body, token } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
};

let counter = 0;
const newUser = async (role) => {
  const email = `user${++counter}@test.local`;
  const { data } = await api('POST', '/auth/register', { body: { email, password: PASSWORD, name: `Persona ${counter}` } });
  if (role) await prisma.user.update({ where: { id: data.user.id }, data: { role } });
  return { ...data.user, ...data.tokens };
};
const order = (token, items, extra) =>
  api('POST', '/orders', { token, body: { items, shippingAddress: address, paymentMethod: 'cash_on_delivery', ...extra } });
const stock = async () => (await prisma.product.findUnique({ where: { id: product.id } })).stock;

before(async () => {
  execSync('npx prisma db push --skip-generate', { stdio: 'ignore' });
  prisma = (await import('../src/config/db.js')).default;
  const { default: app } = await import('../src/app.js');
  await (await import('../src/utils/rbac.js')).ensureDefaultRBAC({ adminEmail: 'root@test.local', adminPassword: PASSWORD });
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
  const category = await prisma.category.create({ data: { name: 'Calzado', slug: 'calzado' } });
  product = await prisma.product.create({
    data: { name: 'Nike Air', slug: 'nike-air', description: 'Tenis de prueba', price: 100.1, stock: 10, images: '["/uploads/a.png"]', categoryId: category.id },
  });
  admin = await newUser('ADMINISTRADOR');
  superadmin = (await api('POST', '/auth/login', { body: { identifier: 'root@test.local', password: PASSWORD } })).data;
});

after(async () => {
  server?.close();
  await prisma?.$disconnect();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

test('un cliente no puede cambiarse el rol; el superadmin sí, y puede volver', async () => {
  const user = await newUser();
  assert.equal((await api('POST', '/auth/switch-role', { token: user.accessToken, body: { role: 'SUPERADMIN' } })).status, 403);
  const down = await api('POST', '/auth/switch-role', { token: superadmin.tokens.accessToken, body: { role: 'CLIENTE' } });
  assert.equal(down.data.user.role, 'CLIENTE');
  const up = await api('POST', '/auth/switch-role', { token: down.data.tokens.accessToken, body: { role: 'SUPERADMIN' } });
  assert.equal(up.data.user.role, 'SUPERADMIN');
});

test('un administrador no puede crear, editar ni borrar superadministradores', async () => {
  const user = await newUser();
  const root = superadmin.user.id;
  const token = admin.accessToken;
  assert.equal((await api('PATCH', `/users/${user.id}/role`, { token, body: { role: 'SUPERADMIN' } })).status, 403);
  assert.equal((await api('PATCH', `/users/${root}/role`, { token, body: { role: 'CLIENTE' } })).status, 403);
  assert.equal((await api('PUT', `/users/${root}`, { token, body: { email: 'x@x.com' } })).status, 403);
  assert.equal((await api('DELETE', `/users/${root}`, { token })).status, 403);
  await api('PUT', `/users/${user.id}`, { token, body: { role: 'SUPERADMIN' } });
  assert.equal((await prisma.user.findUnique({ where: { id: user.id } })).role, 'CLIENTE');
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
  assert.deepEqual([subtotal, tax, shipping, total], [300.3, 48.05, 99, 447.35]);
  assert.equal(items[0].price, 100.1);
  assert.deepEqual(items[0].product.images, ['/uploads/a.png']);
  assert.equal(shippingAddress.city, 'CDMX');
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
  assert.equal((await order(token, one, { shippingAddress: { ...address, phone: '' } })).status, 400);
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

test('subidas: solo administradores y solo imágenes', async () => {
  const upload = (token, name, type) => {
    const form = new FormData();
    form.append('images', new Blob(['x'], { type }), name);
    return fetch(`${base}/upload/images`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: form });
  };
  assert.equal((await upload((await newUser()).accessToken, 'a.png', 'image/png')).status, 403);
  assert.equal((await upload(admin.accessToken, 'a.html', 'image/png')).status, 400);
});
