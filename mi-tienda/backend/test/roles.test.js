// Matriz de permisos: cada ruta de la API contra cada rol. Documentada en docs/roles.md
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ROLES, startServer } from '../testing/server.js';

const PREFIX = { chat: '/chats', notification: '/notifications', address: '/addresses', auth: '/auth', product: '/products', category: '/categories', order: '/orders', user: '/users', stats: '/stats', upload: '/upload' };
const SELLERS = ['VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'];
const ADMINS = ['ADMINISTRADOR', 'SUPERADMIN'];

// [método, ruta, quién pasa, estado al pasar]. Con id inexistente o cuerpo vacío, quien
// tiene permiso recibe 400/404 en vez de modificar datos: basta para distinguirlo de 401/403.
const PUBLIC = ['VISITANTE', ...ROLES];
const matrix = [
  ['POST', '/auth/register', PUBLIC, 400],
  ['POST', '/auth/login', PUBLIC, 400],
  ['POST', '/auth/refresh-token', PUBLIC, 401],
  ['GET', '/auth/google', PUBLIC, 302],
  ['GET', '/auth/google/callback', PUBLIC, 302],
  ['POST', '/auth/logout', ROLES, 200],
  ['GET', '/auth/profile', ROLES, 200],
  ['PUT', '/auth/profile', ROLES, 200],
  ['POST', '/auth/change-password', ROLES, 400],
  ['POST', '/auth/switch-role', ['SUPERADMIN'], 400],

  ['GET', '/products', PUBLIC, 200],
  ['GET', '/products/slug/:slug', PUBLIC, 404],
  ['GET', '/products/mine', SELLERS, 200],
  ['GET', '/products/:id', PUBLIC, 404],
  ['POST', '/products', SELLERS, 400],
  ['PUT', '/products/:id', SELLERS, 404],
  ['DELETE', '/products/:id', SELLERS, 404],

  ['GET', '/categories', PUBLIC, 200],
  ['GET', '/categories/slug/:slug', PUBLIC, 404],
  ['POST', '/categories', ADMINS, 400],
  ['PUT', '/categories/:id', ADMINS, 400],
  ['DELETE', '/categories/:id', ADMINS, 404],

  ['GET', '/addresses', ROLES, 200],
  ['POST', '/addresses', ROLES, 400],
  ['PUT', '/addresses/:id', ROLES, 400],
  ['DELETE', '/addresses/:id', ROLES, 404],

  ['GET', '/orders/my-orders', ROLES, 200],
  ['GET', '/orders/sales', SELLERS, 200],
  ['GET', '/orders/all', ADMINS, 200],
  ['GET', '/orders/:id', ROLES, 404],
  ['POST', '/orders', ROLES, 400],
  ['PATCH', '/orders/:id/cancel', ROLES, 404],
  ['PATCH', '/orders/:id/status', SELLERS, 400],

  ['GET', '/users', ADMINS, 200],
  ['GET', '/users/:id', ADMINS, 404],
  ['PUT', '/users/:id', ADMINS, 404],
  ['DELETE', '/users/:id', ADMINS, 404],
  ['PATCH', '/users/:id/role', ADMINS, 400],

  ['GET', '/chats', ROLES, 200],
  ['POST', '/chats', ROLES, 400],
  ['GET', '/chats/:id', ROLES, 404],
  ['POST', '/chats/:id/messages', ROLES, 400],
  ['GET', '/notifications', ROLES, 200],
  ['PATCH', '/notifications/read', ROLES, 200],

  ['GET', '/stats', ADMINS, 200],
  ['GET', '/stats/sellers', ADMINS, 200],
  ['GET', '/stats/sellers/:id', ADMINS, 404],
  ['GET', '/stats/sellers/:id/products', ADMINS, 404],
  ['GET', '/stats/sellers/:id/activity', ADMINS, 404],
  ['POST', '/upload/image', SELLERS, 400],
  ['POST', '/upload/images', SELLERS, 400],
];

let ctx;
const tokens = {};

before(async () => {
  ctx = await startServer({ GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' });
  for (const role of ROLES) tokens[role] = (await ctx.newUser(role)).accessToken;
});

after(() => ctx?.stop());

test('la matriz cubre todas las rutas de la API', async () => {
  const declared = [];
  for (const file of readdirSync(new URL('../src/routes/', import.meta.url))) {
    const prefix = PREFIX[file.replace('Routes.js', '')];
    assert.ok(prefix, `Añade ${file} a PREFIX`);
    const { default: router } = await import(`../src/routes/${file}`);
    for (const { route } of router.stack.filter((layer) => layer.route)) {
      for (const method of Object.keys(route.methods)) {
        declared.push(`${method.toUpperCase()} ${prefix}${route.path === '/' ? '' : route.path}`);
      }
    }
  }
  assert.deepEqual(matrix.map(([method, path]) => `${method} ${path}`).sort(), declared.sort());
});

test('docs/api.md documenta todas las rutas', () => {
  const docs = readFileSync(new URL('../../../docs/api.md', import.meta.url), 'utf8');
  assert.deepEqual(matrix.filter(([method, path]) => !docs.includes(`\`${method} /api${path}\``)), []);
});

for (const role of PUBLIC) {
  test(`permisos: ${role}`, async (t) => {
    for (const [method, path, allowed, status] of matrix) {
      await t.test(`${method} ${path}`, async () => {
        const expected = allowed.includes(role) ? status : role === 'VISITANTE' ? 401 : 403;
        const url = path.replace(/:\w+/, 'no-existe');
        const body = method === 'GET' ? undefined : {};
        assert.equal((await ctx.api(method, url, { token: tokens[role], body })).status, expected);
      });
    }
  });
}

test('todos los roles con cuenta pueden comprar y solo ven sus propios pedidos', async () => {
  const placed = {};
  for (const role of ROLES) {
    const { status, data } = await ctx.order(tokens[role]);
    assert.equal(status, 201, role);
    placed[role] = data.order.id;
  }
  for (const role of ROLES) {
    const mine = await ctx.api('GET', '/orders/my-orders', { token: tokens[role] });
    assert.deepEqual(mine.data.orders.map((order) => order.id), [placed[role]], role);
    for (const other of ROLES.filter((name) => name !== role)) {
      assert.equal((await ctx.api('GET', `/orders/${placed[other]}`, { token: tokens[role] })).status, 404);
      assert.equal((await ctx.api('PATCH', `/orders/${placed[other]}/cancel`, { token: tokens[role] })).status, 404);
    }
  }
});

test('un cambio de rol se aplica al instante, también a los tokens ya emitidos', async () => {
  const user = await ctx.newUser('ADMINISTRADOR');
  const token = user.accessToken;
  assert.equal((await ctx.api('GET', '/stats', { token })).status, 200);
  await ctx.api('PATCH', `/users/${user.id}/role`, { token: tokens.SUPERADMIN, body: { role: 'CLIENTE' } });
  assert.equal((await ctx.api('GET', '/stats', { token })).status, 403);
  await ctx.api('DELETE', `/users/${user.id}`, { token: tokens.SUPERADMIN });
  assert.equal((await ctx.api('GET', '/auth/profile', { token })).status, 401);
});

test('asignar roles: el superadministrador, cualquiera; el administrador, todos menos SUPERADMIN', async () => {
  const user = await ctx.newUser();
  const assign = (actor, role) => ctx.api('PATCH', `/users/${user.id}/role`, { token: tokens[actor], body: { role } });
  for (const role of ROLES) assert.equal((await assign('ADMINISTRADOR', role)).status, role === 'SUPERADMIN' ? 400 : 200, role);
  for (const role of ROLES) assert.equal((await assign('SUPERADMIN', role)).status, 200, role);
  assert.equal((await assign('SUPERADMIN', 'DUEÑO')).status, 400);
});
