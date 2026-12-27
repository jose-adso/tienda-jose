import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import jwt from 'jsonwebtoken';
import { PASSWORD, address, startServer } from '../testing/server.js';

let prisma, base, api, newUser, order, category, product, stop, admin;

before(async () => {
  // Con mayúsculas a propósito: el administrador debe poder entrar igual
  ({ prisma, base, api, newUser, order, category, product, stop } = await startServer({
    ADMIN_EMAIL: 'Root@Test.local', CORS_ORIGIN: 'http://tienda.test',
  }));
  const user = await newUser('ADMINISTRADOR');
  admin = user.accessToken;
  // Es quien vende el producto de prueba, así que puede cambiar su envío
  await prisma.product.update({ where: { id: product.id }, data: { sellerId: user.id } });
});

after(() => stop?.());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const upload = async (field, files) => {
  const form = new FormData();
  for (const [name, content] of files) form.append(field, new Blob([content], { type: 'image/png' }), name);
  const res = await fetch(`${base}/upload/${field}`, { method: 'POST', headers: { authorization: `Bearer ${admin}` }, body: form });
  return { status: res.status, ...(await res.json()) };
};

test('general: salud, 404, cabeceras de seguridad y CORS', async () => {
  const health = await api('GET', '/health', { headers: { origin: 'http://tienda.test' } });
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-powered-by'), null);
  assert.ok(health.headers.get('content-security-policy'));
  assert.equal(health.headers.get('access-control-allow-origin'), 'http://tienda.test');
  const foreign = await api('GET', '/health', { headers: { origin: 'http://otra.test' } });
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);
  assert.equal((await api('GET', '/no-existe')).status, 404);
});

test('el superadministrador entra y puede cambiar de rol aunque ADMIN_EMAIL tenga mayúsculas', async () => {
  const { status, data } = await api('POST', '/auth/login', { body: { identifier: 'Root@Test.local', password: PASSWORD } });
  assert.equal(status, 200);
  const down = await api('POST', '/auth/switch-role', { token: data.tokens.accessToken, body: { role: 'CLIENTE' } });
  assert.equal(down.data.user.canSwitchRole, true);
});

test('registro: valida datos, normaliza el email y no acepta rol', async () => {
  const register = (changes) =>
    api('POST', '/auth/register', { body: { email: 'nueva@test.local', password: PASSWORD, name: 'Nueva', address, ...changes } });
  for (const bad of [{ email: 'x' }, { name: 'a' }, { password: 'corta!A' }, { password: 'sinmayuscula!' }, { password: 'SinEspecial1' }, { password: `Aa!${'x'.repeat(70)}` }, { address: undefined }, { address: 'Calle 1' }, { address: { ...address, city: ' ' } }]) {
    assert.equal((await register(bad)).status, 400, JSON.stringify(bad));
  }
  const created = await register({ email: 'NUEVA@test.local', role: 'SUPERADMIN' });
  assert.equal(created.data.user.email, 'nueva@test.local');
  assert.equal(created.data.user.role, 'USUARIO');
  assert.equal(created.data.user.password, undefined);
  assert.equal((await register()).status, 409);
});

test('tokens: rechaza los caducados, falsificados y sin firma', async () => {
  const { id } = await newUser();
  const bad = [
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -1 }),
    jwt.sign({ id }, 'otro-secreto'),
    jwt.sign({ id }, '', { algorithm: 'none' }),
    'basura',
  ];
  for (const token of bad) assert.equal((await api('GET', '/auth/profile', { token })).status, 401);
});

test('perfil: cambia nombre y avatar, pero no email ni rol', async () => {
  const user = await newUser();
  const update = (body) => api('PUT', '/auth/profile', { token: user.accessToken, body });
  assert.equal((await update({ name: 'Otro nombre', email: 'x@x.com', role: 'SUPERADMIN' })).status, 200);
  const { data } = await api('GET', '/auth/profile', { token: user.accessToken });
  assert.deepEqual([data.user.name, data.user.email, data.user.role], ['Otro nombre', user.email, 'USUARIO']);
  assert.equal((await update({ avatar: 'javascript:alert(1)' })).status, 400);
});

test('direcciones: la del registro es la predeterminada, y siempre hay exactamente una', async () => {
  const { accessToken: token } = await newUser();
  const list = async () => (await api('GET', '/addresses', { token })).data.addresses;
  const [home] = await list();
  assert.deepEqual([home.name, home.address, home.isDefault], ['Persona ' + home.name.split(' ')[1], address.address, true]);

  const work = (await api('POST', '/addresses', { token, body: { ...address, address: 'Oficina 2' } })).data.address;
  assert.equal(work.isDefault, false);
  await api('PUT', `/addresses/${work.id}`, { token, body: { ...address, address: 'Oficina 3', isDefault: true } });
  assert.deepEqual((await list()).map((item) => [item.address, item.isDefault]), [['Oficina 3', true], [address.address, false]]);
  // Desmarcar la predeterminada no puede dejar al usuario sin ninguna
  await api('PUT', `/addresses/${work.id}`, { token, body: { ...address, isDefault: false } });
  assert.equal((await list()).filter((item) => item.isDefault).length, 1);

  assert.equal((await api('DELETE', `/addresses/${work.id}`, { token })).status, 200);
  assert.deepEqual((await list()).map((item) => [item.id, item.isDefault]), [[home.id, true]]);
  await api('DELETE', `/addresses/${home.id}`, { token });
  assert.equal((await api('POST', '/addresses', { token, body: address })).data.address.isDefault, true);
  assert.equal((await api('POST', '/addresses', { token, body: { ...address, department: '' } })).status, 400);
  assert.equal((await api('POST', '/addresses', { token, body: { ...address, isDefault: 'si' } })).status, 400);
});

test('direcciones: son privadas, y editarlas no cambia pedidos ya hechos', async () => {
  const user = await newUser();
  const [mine] = (await api('GET', '/addresses', { token: user.accessToken })).data.addresses;
  for (const token of [(await newUser()).accessToken, admin]) {
    assert.equal((await api('PUT', `/addresses/${mine.id}`, { token, body: address })).status, 404);
    assert.equal((await api('DELETE', `/addresses/${mine.id}`, { token })).status, 404);
  }
  const { id } = (await order(user.accessToken, undefined, { shippingAddress: mine })).data.order;
  await api('PUT', `/addresses/${mine.id}`, { token: user.accessToken, body: { ...address, city: 'Envigado' } });
  const placed = (await api('GET', `/orders/${id}`, { token: user.accessToken })).data.order;
  assert.deepEqual(placed.shippingAddress, { ...address, name: mine.name });
  await api('PATCH', `/orders/${id}/cancel`, { token: user.accessToken });
});

test('Google sin configurar vuelve al login con un aviso', async () => {
  const { status, headers } = await api('GET', '/auth/google');
  if (process.env.GOOGLE_CLIENT_ID) return;
  assert.equal(status, 302);
  assert.match(headers.get('location'), /\/login\?error=google_not_configured$/);
});

test('categorías: crear, leer, editar, duplicados y borrado protegido', async () => {
  const body = { name: 'Bolsas', slug: 'bolsas', description: 'De piel' };
  const created = await api('POST', '/categories', { token: admin, body });
  assert.equal(created.status, 201);
  assert.equal((await api('POST', '/categories', { token: admin, body })).status, 409);
  const { id } = created.data.category;
  assert.equal((await api('PUT', `/categories/${id}`, { token: admin, body: { ...body, slug: 'calzado' } })).status, 409);
  assert.equal((await api('PUT', `/categories/${id}`, { token: admin, body: { ...body, name: 'Mochilas' } })).data.category.name, 'Mochilas');
  assert.equal((await api('GET', '/categories/slug/bolsas')).data.category.name, 'Mochilas');
  assert.equal((await api('DELETE', `/categories/${category.id}`, { token: admin })).status, 400); // tiene productos
  assert.equal((await api('DELETE', `/categories/${id}`, { token: admin })).status, 200);
});

test('productos: ciclo completo con imagen, y al borrar desaparece el archivo', async () => {
  const uploaded = await upload('images', [['a.png', PNG], ['b.PNG', PNG]]);
  const images = uploaded.data.imageUrls;
  assert.equal(images.length, 2);
  const files = images.map((url) => `public${url}`);
  assert.ok(files.every((file) => existsSync(file)));

  const body = { name: 'Bota', slug: 'bota', description: 'Bota de piel negra', price: 90000, comparePrice: 100000, sku: 'B-1', stock: 3, images, categoryId: category.id };
  const created = await api('POST', '/products', { token: admin, body });
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.product.images, images);
  const { id } = created.data.product;

  assert.equal((await api('POST', '/products', { token: admin, body })).status, 409);
  assert.equal((await api('POST', '/products', { token: admin, body: { ...body, slug: 'bota-2' } })).status, 409); // SKU repetido
  assert.equal((await api('POST', '/products', { token: admin, body: { ...body, slug: 'bota-3', sku: 'B-3', categoryId: 'no' } })).status, 404);
  for (const bad of [{ price: -1 }, { price: 900.5 }, { stock: 1.5 }, { slug: 'Con Espacios' }, { images: ['javascript:alert(1)'] }, { description: 'corta' }]) {
    assert.equal((await api('POST', '/products', { token: admin, body: { ...body, slug: 'otra', sku: 'B-9', ...bad } })).status, 400, JSON.stringify(bad));
  }

  const bySlug = await api('GET', '/products/slug/bota');
  assert.deepEqual(bySlug.data.related.map((item) => item.slug), ['nike-air']);
  assert.equal((await api('GET', `/products/${id}`)).data.product.name, 'Bota');
  const names = async (query) => (await api('GET', `/products?${query}`)).data.products.map((item) => item.slug);
  assert.deepEqual(await names('sortBy=price&order=asc'), ['nike-air', 'bota']);
  assert.deepEqual(await names('sortBy=name&order=asc'), ['bota', 'nike-air']);
  assert.deepEqual(await names('minPrice=70000'), ['bota']);
  assert.deepEqual(await names('maxPrice=70000'), ['nike-air']);
  assert.deepEqual(await names('category=no-existe'), []);
  assert.equal((await api('GET', '/products?limit=1')).data.pagination.totalPages, 2);

  assert.equal((await api('DELETE', `/products/${id}`, { token: admin })).status, 200);
  assert.ok(files.every((file) => !existsSync(file)));
});

test('subidas: límite de 5 MB y de 5 archivos', async () => {
  assert.equal((await upload('images', [['g.png', Buffer.alloc(5 * 1024 * 1024 + 1)]])).status, 400);
  assert.equal((await upload('images', Array.from({ length: 6 }, (_, i) => [`${i}.png`, PNG]))).status, 400);
  assert.equal((await upload('images', [])).status, 400);
});

test('pedidos: el administrador filtra y cambia estados; las direcciones llegan como objeto', async () => {
  const user = await newUser();
  const { id } = (await order(user.accessToken)).data.order;
  const setStatus = (status) => api('PATCH', `/orders/${id}/status`, { token: admin, body: { status } });
  assert.equal((await setStatus('PERDIDO')).status, 400);
  const processing = await setStatus('PROCESSING');
  assert.deepEqual(processing.data.order.shippingAddress, address);

  const all = (query) => api('GET', `/orders/all?${query}`, { token: admin });
  assert.deepEqual((await all(`status=PROCESSING&userId=${user.id}`)).data.orders.map((item) => item.id), [id]);
  assert.deepEqual((await all(`status=SHIPPED&userId=${user.id}`)).data.orders, []);
  assert.equal((await api('PATCH', `/orders/${id}/cancel`, { token: user.accessToken })).status, 404); // ya no está pendiente
  assert.equal((await setStatus('DELIVERED')).status, 200);

  const detail = await api('GET', `/users/${user.id}`, { token: admin });
  assert.deepEqual(detail.data.user.orders[0].shippingAddress, address);
  assert.equal(detail.data.user.password, undefined);
});

test('pedidos: cancelar y cambiar de estado a la vez no revive el pedido', async () => {
  const user = await newUser();
  for (let i = 0; i < 5; i += 1) {
    const { id } = (await order(user.accessToken)).data.order;
    await Promise.all([
      api('PATCH', `/orders/${id}/status`, { token: admin, body: { status: 'PROCESSING' } }),
      api('PATCH', `/orders/${id}/cancel`, { token: user.accessToken }),
    ]);
  }
  // Cada pedido vivo retiene una unidad: si un cancelado revive, la cuenta no cuadra
  const live = await prisma.orderItem.count({ where: { productId: product.id, order: { status: { not: 'CANCELLED' } } } });
  const { stock } = await prisma.product.findUnique({ where: { id: product.id } });
  assert.equal(stock + live, 10);
});

test('usuarios: buscar, editar y borrar, con sus protecciones', async () => {
  const user = await newUser();
  const other = await newUser();
  const found = await api('GET', `/users?search=${user.email}`, { token: admin });
  assert.deepEqual(found.data.users.map((item) => item.id), [user.id]);
  assert.equal((await api('PUT', `/users/${user.id}`, { token: admin, body: { email: other.email } })).status, 409);
  assert.equal((await api('PUT', `/users/${user.id}`, { token: admin, body: { name: 'Editado' } })).data.user.name, 'Editado');
  const me = (await api('GET', '/auth/profile', { token: admin })).data.user.id;
  assert.equal((await api('DELETE', `/users/${me}`, { token: admin })).status, 400);
  assert.equal((await api('DELETE', `/users/${user.id}`, { token: admin })).status, 200);
  assert.equal((await api('GET', `/users/${user.id}`, { token: admin })).status, 404);
});

test('no se puede quitar el rol al último administrador', async () => {
  const root = await prisma.user.findFirst({ where: { email: 'root@test.local' } });
  await prisma.user.update({ where: { id: root.id }, data: { role: 'SUPERADMIN', activeRole: null } });
  const { data } = await api('POST', '/auth/login', { body: { identifier: 'root@test.local', password: PASSWORD } });
  await prisma.user.updateMany({ where: { role: 'ADMINISTRADOR' }, data: { role: 'CLIENTE' } });
  assert.equal((await api('PATCH', `/users/${root.id}/role`, { token: data.tokens.accessToken, body: { role: 'CLIENTE' } })).status, 400);
});
