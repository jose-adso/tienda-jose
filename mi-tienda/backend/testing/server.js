// Servidor de pruebas: cada archivo de test/ corre en su proceso, con su propia base SQLite temporal
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const PASSWORD = 'Prueba!123';
export const ROLES = ['CLIENTE', 'USUARIO', 'VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'];
export const address = {
  name: 'Ana Ruiz', address: 'Calle 1 # 2-3', department: 'Antioquia', city: 'Medellín',
};

export const startServer = async (env = {}) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'tienda-test-'));
  Object.assign(process.env, {
    DATABASE_URL: `file:${path.join(dir, 'test.db').replace(/\\/g, '/')}`,
    JWT_SECRET: 'secreto-solo-para-pruebas-0123456789abcdef',
    NODE_ENV: 'test',
    ADMIN_EMAIL: 'root@test.local',
    ...env,
  });
  execSync('npx prisma db push --skip-generate', { stdio: 'ignore' });

  // Se importan después de fijar el entorno, que leen al cargarse
  const { default: prisma } = await import('../src/config/db.js');
  const { default: app } = await import('../src/app.js');
  const { ensureDefaultRBAC } = await import('../src/utils/rbac.js');
  await ensureDefaultRBAC({ adminEmail: process.env.ADMIN_EMAIL, adminPassword: PASSWORD });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;

  // IP distinta por petición para que el límite de intentos no afecte; en producción es justo lo que se prueba
  let ip = 0;
  const api = async (method, url, { body, token, headers } = {}) => {
    const res = await fetch(base + url, {
      method,
      redirect: 'manual',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': process.env.NODE_ENV === 'production' ? '10.0.0.1' : `10.1.${(ip += 1) >> 8}.${ip & 255}`,
        ...(token && { authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    const isJson = res.headers.get('content-type')?.includes('json');
    return { headers: res.headers, ...(isJson && (await res.json())), status: res.status };
  };

  let counter = 0;
  const newUser = async (role) => {
    const email = `user${++counter}@test.local`;
    const { data } = await api('POST', '/auth/register', { body: { email, password: PASSWORD, name: `Persona ${counter}`, address } });
    if (role) await prisma.user.update({ where: { id: data.user.id }, data: { role } });
    return { ...data.user, ...data.tokens };
  };

  const category = await prisma.category.create({ data: { name: 'Calzado', slug: 'calzado' } });
  const product = await prisma.product.create({
    data: { name: 'Nike Air', slug: 'nike-air', description: 'Tenis de prueba', price: 60005, stock: 10, images: '["/uploads/a.png"]', categoryId: category.id },
  });

  const order = (token, items = [{ productId: product.id, quantity: 1 }], extra = {}) =>
    api('POST', '/orders', { token, body: { items, shippingAddress: address, paymentMethod: 'cash_on_delivery', ...extra } });

  const stop = async () => {
    server.close();
    await prisma.$disconnect();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };

  return { prisma, base, api, newUser, order, category, product, stop };
};
