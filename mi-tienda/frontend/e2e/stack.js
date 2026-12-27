// Levanta la tienda completa con una base temporal: no toca la de desarrollo ni sus puertos
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

export const PASSWORD = 'Prueba!123';
export const ADDRESS = { address: 'Calle 10 # 43-12', department: 'Antioquia', city: 'Medellín' };
const API_PORT = 3100;
const WEB_PORT = 5190;
const API = `http://127.0.0.1:${API_PORT}`;
export const WEB = `http://localhost:${WEB_PORT}`;

export const startStack = async () => {
  process.env.VITE_GOOGLE_CLIENT_ID = 'prueba'; // muestra el botón de Google
  const backend = fileURLToPath(new URL('../../backend', import.meta.url));
  const dir = mkdtempSync(path.join(tmpdir(), 'tienda-e2e-'));
  const env = {
    ...process.env,
    DATABASE_URL: `file:${path.join(dir, 'e2e.db').replace(/\\/g, '/')}`,
    JWT_SECRET: 'secreto-solo-para-pruebas-0123456789abcdef',
    NODE_ENV: 'development',
    PORT: String(API_PORT),
    ADMIN_EMAIL: 'root@e2e.local',
    ADMIN_PASSWORD: PASSWORD,
    ADMIN_NAME: 'Raíz',
  };
  execSync('npx prisma db push --skip-generate && node seed.js', { cwd: backend, env, stdio: 'ignore' });
  const server = spawn(process.execPath, ['src/server.js'], { cwd: backend, env, stdio: 'ignore' });

  const vite = await createServer({
    cacheDir: 'node_modules/.vite-e2e',
    logLevel: 'error',
    server: { port: WEB_PORT, hmr: false, proxy: { '/api': API, '/uploads': API } },
  });
  await vite.listen();
  const browser = await chromium.launch({ channel: process.env.E2E_BROWSER || 'chrome' });

  for (let i = 0; ; i += 1) {
    if (await fetch(`${API}/api/health`).then((res) => res.ok, () => false)) break;
    if (i === 60) throw new Error('El backend no arrancó');
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  const api = async (method, url, { token, body } = {}) => {
    const res = await fetch(`${API}/api${url}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(`${method} ${url}: ${json.message}`);
    return json.data;
  };
  const login = (identifier) => api('POST', '/auth/login', { body: { identifier, password: PASSWORD } });
  const root = await login(env.ADMIN_EMAIL);

  // Crea una cuenta con el rol pedido y devuelve su sesión
  let counter = 0;
  const createUser = async (role) => {
    const email = `${role.toLowerCase()}${++counter}@e2e.local`;
    const { user } = await api('POST', '/auth/register', { body: { name: `Prueba ${role}`, email, password: PASSWORD, address: ADDRESS } });
    await api('PATCH', `/users/${user.id}/role`, { token: root.tokens.accessToken, body: { role } });
    return login(email);
  };

  // Página nueva y aislada, opcionalmente con la sesión ya abierta. Se cierra al acabar la prueba `t`:
  // si se acumulan, Chrome se ralentiza y llega a cerrar páginas
  const openPage = async (t, session, options = {}) => {
    const localStorage = [{ name: 'theme', value: options.theme ?? 'light' }];
    if (session) {
      localStorage.push(
        { name: 'token', value: session.tokens.accessToken },
        { name: 'refreshToken', value: session.tokens.refreshToken },
        { name: 'user', value: JSON.stringify(session.user) },
      );
    }
    const context = await browser.newContext({
      baseURL: WEB,
      locale: 'es-CO',
      viewport: options.viewport ?? { width: 1280, height: 800 },
      storageState: { cookies: [], origins: [{ origin: WEB, localStorage }] },
    });
    t.after(() => context.close());
    // Los navegadores recientes devuelven una promesa en scrollTo; se imita para cubrirlos con cualquier versión
    await context.addInitScript(() => {
      const { scrollTo } = window;
      window.scrollTo = async (...args) => scrollTo.apply(window, args);
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.crashes = [];
    page.on('pageerror', (error) => page.crashes.push(error.message));
    return page;
  };

  const stop = async () => {
    await browser.close();
    await vite.close();
    const closed = new Promise((resolve) => server.once('exit', resolve));
    server.kill();
    await closed;
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };

  return { api, root, createUser, openPage, stop };
};
