// Flujo completo de Google contra un Google simulado
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import passport from 'passport';
import { startServer } from '../testing/server.js';

let ctx;
let google;
let profile;

before(async () => {
  google = createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(req.url.startsWith('/token') ? { access_token: 'x', token_type: 'Bearer' } : profile));
  }).listen(0);
  ctx = await startServer({
    GOOGLE_CLIENT_ID: 'cliente',
    GOOGLE_CLIENT_SECRET: 'secreto',
    GOOGLE_REDIRECT_URL: 'http://localhost:3000/api/auth/google/callback',
    FRONTEND_URL: 'http://tienda.test',
  });
  const strategy = passport._strategy('google');
  strategy._oauth2._accessTokenUrl = `http://localhost:${google.address().port}/token`;
  strategy._userProfileURL = `http://localhost:${google.address().port}/profile`;
});
after(async () => {
  google.close();
  await ctx.stop();
});

// Devuelve la dirección de la tienda a la que Google acaba enviando
const signIn = async (nextProfile, { state } = {}) => {
  profile = nextProfile;
  const start = await ctx.api('GET', '/auth/google');
  const url = new URL(start.headers.get('location'));
  assert.equal(url.host, 'accounts.google.com');
  assert.equal(url.searchParams.get('client_id'), 'cliente');
  const back = await ctx.api('GET', `/auth/google/callback?code=abc&state=${encodeURIComponent(state ?? url.searchParams.get('state'))}`, {
    headers: { cookie: start.headers.get('set-cookie').split(';')[0] },
  });
  return back.headers.get('location');
};
const sessionUser = async (location) => {
  const token = new URLSearchParams(new URL(location).hash.slice(1)).get('token');
  return (await ctx.api('GET', '/auth/profile', { token })).data.user;
};

test('crea la cuenta como USUARIO y la reconoce al volver, aunque cambie el email', async () => {
  const eva = { sub: 'g-1', name: 'Eva Gil', email: 'Eva@gmail.test', email_verified: true };
  const created = await sessionUser(await signIn(eva));
  assert.deepEqual([created.email, created.name, created.role], ['eva@gmail.test', 'Eva Gil', 'USUARIO']);
  const again = await sessionUser(await signIn({ ...eva, email: 'otra@gmail.test' }));
  assert.equal(again.id, created.id);
});

test('no entra en una cuenta con contraseña que ya usa ese email', async () => {
  const { email, id } = await ctx.newUser();
  const location = await signIn({ sub: 'g-2', name: 'X', email, email_verified: true });
  assert.equal(location, 'http://tienda.test/login?error=google_account_exists');
  assert.equal((await ctx.prisma.user.findUnique({ where: { id } })).googleId, null);
});

test('rechaza un email sin verificar y un inicio que no empezó en este navegador', async () => {
  const failed = 'http://tienda.test/login?error=google_auth_failed';
  assert.equal(await signIn({ sub: 'g-3', name: 'X', email: 'x@gmail.test', email_verified: false }), failed);
  assert.equal(await signIn({ sub: 'g-4', name: 'X', email: 'y@gmail.test', email_verified: true }, { state: 'falso' }), failed);
  assert.equal(await ctx.prisma.user.count({ where: { email: { in: ['x@gmail.test', 'y@gmail.test'] } } }), 0);
});
