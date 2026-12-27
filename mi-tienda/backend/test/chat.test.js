// Chat, avisos y rol activo del superadministrador
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, startServer } from '../testing/server.js';

let ctx, buyer, other, seller, rival, admin, root;

const call = (user, method, url, body) => ctx.api(method, url, { token: user.accessToken, body });
const open = async (user, body) => (await call(user, 'POST', '/chats', body)).data.chat.id;
const send = (user, id, body, side = 'customer') => call(user, 'POST', `/chats/${id}/messages?side=${side}`, { body });
const read = (user, id, side = 'customer') => call(user, 'GET', `/chats/${id}?side=${side}`);
const inbox = async (user, side = 'staff') => (await call(user, 'GET', `/chats?side=${side}`)).data?.chats ?? [];
const alerts = async (user) => (await call(user, 'GET', '/notifications')).data;
const be = (role) => call(root, 'POST', '/auth/switch-role', { role });

before(async () => {
  ctx = await startServer();
  [buyer, other, seller, rival, admin] = [
    await ctx.newUser(), await ctx.newUser(), await ctx.newUser('VENDEDOR'), await ctx.newUser('VENDEDOR'), await ctx.newUser('ADMINISTRADOR'),
  ];
  const { data } = await ctx.api('POST', '/auth/login', { body: { identifier: 'root@test.local', password: PASSWORD } });
  root = { ...data.user, ...data.tokens };
  await ctx.prisma.product.update({ where: { id: ctx.product.id }, data: { sellerId: seller.id } });
});
after(() => ctx?.stop());

test('chat de un producto: solo el cliente y quien lo vende', async () => {
  const body = { productId: ctx.product.id };
  // Dos clics a la vez abren la misma conversación
  const ids = await Promise.all([open(buyer, body), open(buyer, body), open(buyer, body)]);
  assert.equal(new Set(ids).size, 1);
  const [id] = ids;
  assert.deepEqual(await inbox(seller), []); // vacía no molesta a nadie

  assert.equal((await send(buyer, id, '  ¿Tienes talla 40?  ')).data.message.body, '¿Tienes talla 40?');
  const [chat] = await inbox(seller);
  assert.deepEqual([chat.id, chat.title, chat.product.id, chat.unread], [id, buyer.name, ctx.product.id, true]);

  const { data } = await read(seller, id, 'staff');
  assert.deepEqual(data.messages.map(({ body: text, mine }) => [text, mine]), [['¿Tienes talla 40?', false]]);
  assert.equal((await inbox(seller))[0].unread, false);
  assert.equal((await send(seller, id, 'Sí', 'staff')).status, 201);
  assert.equal((await inbox(buyer, 'customer'))[0].unread, true);
  assert.equal((await inbox(buyer, 'customer'))[0].title, seller.name);

  for (const outsider of [other, rival, admin, root]) {
    for (const side of ['customer', 'staff']) {
      const expected = outsider === other && side === 'staff' ? 403 : 404;
      assert.equal((await read(outsider, id, side)).status, expected);
      assert.equal((await send(outsider, id, 'hola', side)).status, expected);
    }
    assert.deepEqual(await inbox(outsider), []);
  }
  // Nadie escribe en nombre de la otra parte
  assert.equal((await send(buyer, id, 'x', 'staff')).status, 403);
  assert.equal((await send(seller, id, 'x')).status, 404);
});

test('chat: rechaza mensajes vacíos o largos, productos inexistentes y el producto propio', async () => {
  const id = await open(buyer, { productId: ctx.product.id });
  for (const bad of ['', '   ', 'x'.repeat(1001), undefined, { a: 1 }]) assert.equal((await send(buyer, id, bad)).status, 400);
  assert.equal((await call(buyer, 'POST', '/chats', { productId: 'no-existe' })).status, 404);
  assert.equal((await call(buyer, 'POST', '/chats', { productId: { not: '' } })).status, 400);
  assert.equal((await call(seller, 'POST', '/chats', { productId: ctx.product.id })).status, 400);
  assert.equal((await call(admin, 'POST', '/chats', { support: true })).status, 400);
});

test('chat de ayuda: lo atienden los administradores, sin revelar quién responde', async () => {
  const id = await open(other, { support: true });
  await send(other, id, 'Necesito ayuda');
  assert.ok(!(await inbox(seller)).some((chat) => chat.id === id));
  for (const staff of [admin, root]) {
    assert.ok((await inbox(staff)).some((chat) => chat.id === id));
    assert.equal((await alerts(staff)).unread, 1);
  }
  await send(root, id, 'Claro', 'staff');
  const { data } = await read(other, id);
  assert.equal(data.chat.title, 'Administración');
  assert.ok(!JSON.stringify(data).includes(root.id) && !JSON.stringify(data).includes('SUPERADMIN'));
});

test('avisos: varios mensajes seguidos son uno, y se borran al leer la conversación', async () => {
  await call(seller, 'PATCH', '/notifications/read');
  const id = await open(buyer, { productId: ctx.product.id });
  for (const text of ['uno', 'dos', 'tres']) await send(buyer, id, text);
  const { unread, notifications } = await alerts(seller);
  assert.equal(unread, 1);
  assert.equal(notifications[0].link, `/admin/messages?chat=${id}`);
  await read(seller, id, 'staff');
  assert.equal((await alerts(seller)).unread, 0);
});

test('avisos de pedido: venta y cancelación a quien vende, y cada estado al cliente', async () => {
  await call(buyer, 'PATCH', '/notifications/read');
  const { data } = await ctx.order(buyer.accessToken);
  assert.match((await alerts(seller)).notifications[0].text, /Nueva venta/);
  assert.equal((await alerts(rival)).unread, 0);
  await call(seller, 'PATCH', `/orders/${data.order.id}/status`, { status: 'SHIPPED' });
  const { notifications, unread } = await alerts(buyer);
  assert.deepEqual([unread, notifications[0].text, notifications[0].link], [1, 'Nike Air: enviado', `/orders/${data.order.id}`]);

  const second = (await ctx.order(buyer.accessToken)).data.order;
  await call(buyer, 'PATCH', `/orders/${second.id}/cancel`);
  assert.match((await alerts(seller)).notifications[0].text, /canceló/);
});

test('rol activo: el superadministrador tiene los permisos del rol elegido y siempre puede volver', async () => {
  const stats = async () => (await call(root, 'GET', '/stats')).status;
  const sales = async () => (await call(root, 'GET', '/orders/sales')).status;
  const expected = { CLIENTE: [403, 403], VENDEDOR: [403, 200], ADMINISTRADOR: [200, 200], SUPERADMIN: [200, 200] };
  for (const [role, codes] of Object.entries(expected)) {
    const { data } = await be(role);
    assert.deepEqual([data.user.role, data.user.canSwitchRole, data.user.activeRole], [role, true, undefined]);
    assert.deepEqual([await stats(), await sales()], codes, role);
    assert.equal((await call(root, 'GET', '/auth/profile')).data.user.role, role);
  }
  // Volver a entrar conserva el rol elegido y la opción de cambiarlo
  await be('CLIENTE');
  const { data } = await ctx.api('POST', '/auth/login', { body: { identifier: 'root@test.local', password: PASSWORD } });
  assert.deepEqual([data.user.role, data.user.canSwitchRole], ['CLIENTE', true]);
  await be('SUPERADMIN');
});

test('nadie más ve al superadministrador, use el rol que use', async () => {
  for (const role of ['SUPERADMIN', 'CLIENTE']) {
    await be(role);
    const list = await call(admin, 'GET', '/users?limit=100');
    assert.ok(!list.data.users.some((user) => user.id === root.id || user.role === 'SUPERADMIN'));
    assert.equal(list.data.pagination.total, 5);
    assert.equal((await call(admin, 'GET', `/users/${root.id}`)).status, 404);
    assert.equal((await call(admin, 'DELETE', `/users/${root.id}`)).status, 404);
    assert.equal((await call(admin, 'PATCH', `/users/${root.id}/role`, { role: 'CLIENTE' })).status, 404);
  }
  await be('SUPERADMIN');
  assert.equal((await call(root, 'GET', '/users?limit=100')).data.pagination.total, 6);
  for (const user of [buyer, seller, admin]) {
    assert.equal((await call(user, 'GET', '/auth/profile')).data.user.canSwitchRole, undefined);
    assert.equal((await call(user, 'POST', '/auth/switch-role', { role: 'ADMINISTRADOR' })).status, 403);
  }
  // Sus productos figuran como de la tienda
  await ctx.prisma.product.update({ where: { id: ctx.product.id }, data: { sellerId: root.id } });
  const { data } = await call(admin, 'GET', '/orders/all');
  assert.equal(data.orders[0].items[0].product.seller, null);
  assert.ok((await inbox(buyer, 'customer')).every((chat) => chat.title === 'Tienda'));
});

test('el superadministrador puede preguntar como cliente y responderse como tienda', async () => {
  await ctx.prisma.product.update({ where: { id: ctx.product.id }, data: { sellerId: null } });
  await be('CLIENTE');
  const id = await open(root, { productId: ctx.product.id });
  await send(root, id, '¿Hay más?');
  assert.ok(!(await alerts(root)).notifications.some(({ link }) => link.includes(id))); // como cliente no ve avisos de venta
  await be('SUPERADMIN');
  assert.ok((await alerts(root)).notifications.some(({ link }) => link === `/admin/messages?chat=${id}`));
  assert.equal((await read(root, id, 'staff')).data.messages[0].mine, false);
  assert.equal((await send(root, id, 'Sí', 'staff')).status, 201);
  assert.equal((await inbox(root, 'customer'))[0].unread, true);
});
