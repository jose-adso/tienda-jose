import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, startServer } from '../testing/server.js';

let ctx;
before(async () => {
  ctx = await startServer({ NODE_ENV: 'production', ENABLE_ROLE_SWITCH: '' });
});
after(() => ctx?.stop());

const login = (password) => ctx.api('POST', '/auth/login', { body: { identifier: 'root@test.local', password } });

test('producción: ni el superadministrador cambia de rol sin ENABLE_ROLE_SWITCH', async () => {
  const { data } = await login(PASSWORD);
  assert.equal(data.user.canSwitchRole, false);
  assert.equal((await ctx.api('POST', '/auth/switch-role', { token: data.tokens.accessToken, body: { role: 'CLIENTE' } })).status, 403);
});

test('producción: los errores internos no revelan detalles', async () => {
  const original = ctx.prisma.category.findMany;
  ctx.prisma.category.findMany = () => Promise.reject(new Error('detalle secreto'));
  const res = await ctx.api('GET', '/categories');
  ctx.prisma.category.findMany = original;
  assert.equal(res.status, 500);
  assert.equal(res.message, 'Error interno del servidor');
  assert.equal(res.stack, undefined);
});

test('producción: bloquea tras 10 intentos fallidos de inicio de sesión', async () => {
  for (let i = 0; i < 10; i += 1) assert.equal((await login('mala')).status, 401);
  assert.equal((await login(PASSWORD)).status, 429);
});
