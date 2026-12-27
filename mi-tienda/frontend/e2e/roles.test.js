// Recorrido en navegador real, rol por rol. Requiere Google Chrome instalado.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { ADDRESS, PASSWORD, startStack } from './stack.js';

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
let stack;

before(async () => {
  stack = await startStack();
});
after(() => stack?.stop());

const fill = async (page, values) => {
  for (const [name, value] of Object.entries(values)) {
    const input = page.locator(`main [name=${name}]`);
    if (name === 'department') await input.selectOption(value);
    else await input.fill(value);
  }
};
const addToCart = async (page, slug) => {
  await page.goto(`/product/${slug}`);
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.locator('header button[aria-label^="Abrir carrito"]:not([aria-label*=" 0 "])').waitFor();
};
const amount = (text) => Number(text.replace(/[^0-9]/g, ''));

describe('recorridos por rol', { concurrency: 3 }, () => {
  it('visitante: explora, filtra y llena el carrito, pero debe identificarse para comprar', async (t) => {
    const page = await stack.openPage(t);
    await page.goto('/shop?sort=price-asc');
    await page.locator('article').first().waitFor();
    const prices = await page.$$eval('article p > .font-bold', (nodes) => nodes.map((node) => Number(node.textContent.replace(/[^0-9]/g, ''))));
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
    await page.fill('header input[type=search]', 'NIKE');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('article').length === 1);

    await addToCart(page, 'nike-air-max-90');
    await page.reload();
    await page.locator('header button[aria-label*=" 1 "]').waitFor(); // el carrito sobrevive a la recarga
    for (const path of ['/checkout', '/profile', '/orders/x', '/admin', '/admin/users']) {
      await page.goto(path);
      await page.waitForURL(/\/login$/);
    }
    await page.goto('/no-existe');
    await page.getByRole('heading', { level: 1 }).waitFor();
    assert.deepEqual(page.crashes, []);
  });

  it('usuario nuevo: se registra con dirección, compra a la predeterminada y gestiona varias', async (t) => {
    const page = await stack.openPage(t);
    await addToCart(page, 'nike-air-max-90');
    await page.goto('/checkout');
    await page.getByRole('link', { name: 'Crea una' }).click();
    assert.equal(await page.locator('input[type=tel]').count(), 0); // sin teléfono
    assert.equal(await page.locator('[name=state], [name=zipCode], [name=country]').count(), 0);
    await fill(page, { name: 'Ana Ruiz', email: 'ana@e2e.local', ...ADDRESS, password: PASSWORD, confirmPassword: PASSWORD });
    await page.getByRole('button', { name: 'Crear cuenta' }).click();

    await page.waitForURL(/checkout/);
    const chosen = page.locator('label:has(input[name=addressId]:checked)');
    await chosen.filter({ hasText: ADDRESS.address }).waitFor();
    assert.match(await chosen.textContent(), /Ana Ruiz.*Predeterminada/);
    const shown = amount(await page.locator('main dd, main span').filter({ hasText: /^\$\s?[\d.]+$/ }).last().textContent());
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await page.waitForURL(/orders\//);
    await page.getByText('Recibimos tu pedido').waitFor();
    assert.match(await page.locator('main').textContent(), /Calle 10 # 43-12.*Medellín, Antioquia/);

    const session = await page.evaluate(() => ({ token: localStorage.token, user: JSON.parse(localStorage.user) }));
    assert.equal(session.user.role, 'USUARIO');
    const { orders } = await stack.api('GET', '/orders/my-orders', { token: session.token });
    assert.equal(orders[0].total, shown, 'el total mostrado coincide con el cobrado');

    // Cancelar
    await page.getByRole('button', { name: 'Cancelar pedido' }).click();
    await page.getByRole('button', { name: 'Sí, cancelar pedido' }).click();
    await page.locator('main').getByText('Cancelado', { exact: true }).waitFor();

    // Segundo pedido, a una dirección escrita a mano que además se guarda
    await addToCart(page, 'hm-basic-t-shirt');
    await page.goto('/checkout');
    await page.getByLabel('Enviar a otra dirección').check();
    await fill(page, { address: 'Oficina 22', department: 'Valle del Cauca', city: 'Cali' });
    await page.getByLabel('Guardar en mis direcciones').check();
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await page.waitForURL(/orders\//);
    await page.getByText('Oficina 22').waitFor();

    await page.goto('/profile?tab=addresses');
    const office = page.locator('main li', { hasText: 'Oficina 22' });
    await office.getByRole('button', { name: 'Usar por defecto' }).click();
    await office.getByText('Predeterminada').waitFor();
    await page.getByRole('button', { name: 'Agregar dirección' }).click();
    await fill(page, { address: 'Casa de campo', department: 'Cundinamarca', city: 'Chía' });
    await page.getByRole('button', { name: 'Guardar dirección' }).click();
    await page.getByRole('button', { name: 'Editar Casa de campo' }).click();
    await fill(page, { address: 'Casa nueva' });
    await page.getByRole('button', { name: 'Guardar dirección' }).click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Eliminar Casa nueva' }).click();
    await page.waitForFunction(() => document.querySelectorAll('main li').length === 2);
    assert.deepEqual(page.crashes, []);
  });

  it('sesión: error de credenciales, renovación automática, contraseña y cierre', async (t) => {
    const { user } = await stack.createUser('USUARIO');
    const page = await stack.openPage(t);
    await page.goto('/login');
    await fill(page, { identifier: user.email, password: 'mala' });
    await page.locator('main button[type=submit]').click();
    await page.getByRole('alert').getByText('Credenciales inválidas').waitFor();
    await fill(page, { password: PASSWORD });
    await page.locator('main button[type=submit]').click();
    await page.getByRole('button', { name: 'Mi cuenta' }).waitFor();

    await page.evaluate(() => localStorage.setItem('token', 'caducado'));
    await page.goto('/profile?tab=orders');
    await page.getByText('Aún no has hecho ningún pedido').waitFor();

    await page.goto('/profile?tab=security');
    await fill(page, { currentPassword: PASSWORD, newPassword: 'Nueva!4567', confirm: 'Nueva!4567' });
    await page.locator('main button[type=submit]').click();
    await page.getByText('Contraseña actualizada').waitFor();
    await page.getByRole('button', { name: 'Mi cuenta' }).click();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.getByRole('link', { name: 'Iniciar sesión' }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('token')), null);
  });

  it('Google: vuelve a la compra y propone guardar la primera dirección', async (t) => {
    const session = await stack.createUser('USUARIO');
    const token = session.tokens.accessToken;
    const saved = async () => (await stack.api('GET', '/addresses', { token })).addresses;
    await stack.api('DELETE', `/addresses/${(await saved())[0].id}`, { token }); // como una cuenta recién creada con Google
    const page = await stack.openPage(t);
    // El intercambio con Google se prueba en la API; aquí se simula su regreso
    await page.route('**/api/auth/google', (route) => route.fulfill({
      contentType: 'text/html',
      body: `<script>location.replace('/login#token=${token}&refreshToken=${session.tokens.refreshToken}')</script>`,
    }));
    await addToCart(page, 'levis-501-original');
    await page.goto('/checkout');
    await page.getByRole('link', { name: 'Crea una' }).click();
    await page.getByRole('button', { name: 'Continuar con Google' }).click();
    await page.waitForURL(/\/checkout$/);
    await fill(page, ADDRESS);
    assert.equal(await page.getByLabel('Guardar en mis direcciones').isChecked(), true);
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await page.getByText('Recibimos tu pedido').waitFor();
    assert.equal((await saved())[0].address, ADDRESS.address);
    await page.goto('/login?error=google_account_exists');
    await page.getByRole('alert').getByText('Entra con tu contraseña').waitFor();
  });

  for (const role of ['CLIENTE', 'USUARIO']) {
    it(`${role}: compra, pero no ve ni abre el panel`, async (t) => {
      const page = await stack.openPage(t, await stack.createUser(role));
      await page.goto('/');
      await page.getByRole('button', { name: 'Mi cuenta' }).click();
      await page.getByRole('link', { name: 'Mi perfil' }).first().waitFor();
      assert.equal(await page.getByRole('link', { name: 'Administración' }).count(), 0);
      for (const path of ['/admin', '/admin/orders', '/admin/products', '/admin/users']) {
        await page.goto(path);
        await page.getByRole('heading', { name: 'Acceso denegado' }).waitFor();
      }
      await page.goto('/profile?tab=security');
      await page.getByRole('heading', { name: 'Cambiar contraseña' }).waitFor();
      assert.equal(await page.getByLabel('Rol activo').count(), 0);
      await addToCart(page, 'levis-501-original');
      await page.goto('/checkout');
      await page.getByRole('button', { name: 'Confirmar pedido' }).click();
      await page.getByText('Recibimos tu pedido').waitFor();
    });
  }

  it('ADMINISTRADOR: panel, productos, pedidos y usuarios, sin tocar superadministradores', async (t) => {
    const buyer = await stack.createUser('USUARIO');
    const { products } = await stack.api('GET', '/products?search=ray-ban');
    await stack.api('POST', '/orders', {
      token: buyer.tokens.accessToken,
      body: { items: [{ productId: products[0].id, quantity: 1 }], shippingAddress: { name: 'Eva', ...ADDRESS }, paymentMethod: 'cash_on_delivery' },
    });
    const page = await stack.openPage(t, await stack.createUser('ADMINISTRADOR'));
    await page.goto('/admin');
    await page.locator('svg[role=img]').waitFor();

    // Con clics, como se usa de verdad: cambiar de sección no debe recargar ni romper el panel
    for (const name of ['Pedidos', 'Mis ventas', 'Productos', 'Vendedores', 'Usuarios', 'Resumen']) {
      await page.locator('nav[aria-label=Administración]').getByRole('link', { name }).click();
      await page.getByRole('heading', { level: 1, name }).waitFor();
    }

    await page.goto('/admin/orders');
    await page.fill('input[type=search]', buyer.user.email);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1);
    await page.locator('tbody button[aria-expanded]').click();
    await page.getByText('Calle 10 # 43-12').waitFor();
    assert.equal(await page.locator('tbody select').count(), 0); // solo consulta
    await page.getByText('Vende: la tienda').waitFor();

    await page.goto('/admin/products');
    await page.getByRole('button', { name: 'Agregar producto' }).click();
    const form = page.locator('[role=dialog]');
    await form.locator('[name=name]').fill('Cinturón Piel');
    assert.equal(await form.locator('[name=slug]').inputValue(), 'cinturon-piel');
    await form.locator('[name=sku]').fill('CIN-1');
    await form.locator('[name=price]').fill('300000');
    await form.locator('[name=stock]').fill('2');
    await form.locator('[name=categoryId]').selectOption({ label: 'Accesorios' });
    await form.locator('textarea[name=description]').fill('Cinturón de piel negro');
    await form.locator('[type=file]').setInputFiles({
      name: 'x.png', mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
    });
    await form.getByText('1 imagen(es) cargada(s)').waitFor();
    await form.locator('button[type=submit]').click();
    const row = page.locator('tr', { hasText: 'Cinturón Piel' });
    await row.getByText('Bajo').waitFor();
    await row.getByRole('button', { name: /^Editar/ }).click();
    await form.locator('[name=stock]').fill('9');
    await form.locator('button[type=submit]').click();
    await row.getByText('9', { exact: true }).waitFor();
    page.on('dialog', (dialog) => dialog.accept());
    await row.getByRole('button', { name: /^Eliminar/ }).click();
    await row.waitFor({ state: 'detached' });

    await page.goto('/admin/users');
    await page.locator('tbody tr').first().waitFor();
    assert.equal(await page.locator('tr', { hasText: 'root@e2e.local' }).count(), 0); // para un administrador no existe
    assert.equal(await page.getByLabel('Rol activo').count(), 0);
    const select = page.locator('tr', { hasText: buyer.user.email }).locator('select');
    assert.equal(await select.locator('option[value=SUPERADMIN]').count(), 0);
    await select.selectOption('VENDEDOR');
    await page.getByText('ahora es vendedor').waitFor();
    assert.deepEqual(page.crashes, []);
  });

  it('VENDEDOR: publica, ve solo sus ventas y actualiza el envío que siguen cliente y administrador', async (t) => {
    const [seller, other, buyer] = [await stack.createUser('VENDEDOR'), await stack.createUser('VENDEDOR'), await stack.createUser('USUARIO')];
    const { categories } = await stack.api('GET', '/categories');
    const publish = async ({ tokens }, name, slug) =>
      (await stack.api('POST', '/products', {
        token: tokens.accessToken,
        body: { name, slug, description: 'Producto de prueba', price: 50000, stock: 5, images: [], categoryId: categories[0].id },
      })).product.id;
    const ids = [await publish(seller, 'Mochila propia', 'mochila-propia'), await publish(other, 'Gorra ajena', 'gorra-ajena')];
    const { order } = await stack.api('POST', '/orders', {
      token: buyer.tokens.accessToken,
      body: { items: ids.map((productId) => ({ productId, quantity: 1 })), shippingAddress: { name: 'Eva', ...ADDRESS }, paymentMethod: 'cash_on_delivery' },
    });

    const page = await stack.openPage(t, seller);
    await page.goto('/');
    await page.getByRole('button', { name: 'Mi cuenta' }).click();
    await page.getByRole('link', { name: 'Mis ventas' }).first().click();
    await page.waitForURL(/\/admin\/sales$/);
    await page.locator('tbody').getByText('Mochila propia').waitFor();
    assert.equal(await page.getByText('Gorra ajena').count(), 0);
    assert.deepEqual(await page.locator('nav[aria-label=Administración] a').allTextContents(), ['Mis ventas', 'Mensajes', 'Productos']);
    await page.locator('tbody select').selectOption('OUT_FOR_DELIVERY');
    await page.getByText('Envío: en reparto').waitFor();
    for (const path of ['/admin', '/admin/orders', '/admin/sellers', '/admin/users']) {
      await page.goto(path);
      await page.waitForURL(/\/admin\/sales$/);
    }
    await page.goto('/admin/products');
    await page.locator('tr', { hasText: 'Mochila propia' }).getByText('1 unidad').waitFor();
    assert.equal(await page.locator('tbody tr').count(), 1);
    await page.getByRole('button', { name: 'Agregar producto' }).click();
    await page.locator('[role=dialog] [name=categoryId]').waitFor();
    assert.equal(await page.getByLabel('Nombre de la nueva categoría').count(), 0);

    const client = await stack.openPage(t, buyer);
    await client.goto(`/orders/${order.id}`);
    await client.locator('li', { hasText: 'Mochila propia' }).getByText('En reparto').waitFor();
    await client.locator('li', { hasText: 'Gorra ajena' }).getByText('Pendiente').waitFor();
    assert.equal(await client.getByRole('button', { name: 'Cancelar pedido' }).count(), 0);

    const admin = await stack.openPage(t, await stack.createUser('ADMINISTRADOR'));
    await admin.goto('/admin/orders');
    await admin.locator('tr', { hasText: buyer.user.email }).locator('li', { hasText: 'Mochila propia' }).getByText('En reparto').waitFor();
    assert.equal(await admin.locator('tbody select').count(), 0);
    await admin.goto('/admin/sellers');
    await admin.getByLabel('Filtrar por vendedor').selectOption(seller.user.id);
    await admin.locator('tbody tr', { hasText: 'Mochila propia' }).getByText('50.000').first().waitFor();
    assert.equal(await admin.getByText('Gorra ajena').count(), 0);
    assert.match(await admin.locator('main dl').first().innerText(), /Ventas\s+\$\s*50\.000[^]*Unidades vendidas\s+1\b[^]*Productos publicados\s+1\b/);
    const chart = admin.getByRole('img', { name: /^Ventas por/ });
    for (const name of ['Semanales', 'Mensuales', 'Diarias']) {
      await admin.getByRole('button', { name }).click();
      await chart.waitFor();
    }
    await chart.focus();
    await admin.locator('[aria-live=polite]', { hasText: '1 unidad' }).waitFor();
    await admin.getByText('Vendió 1 × Mochila propia').waitFor();
    await admin.getByText('Cambió el envío de Mochila propia: en reparto').waitFor();
    await admin.getByRole('group', { name: 'Publicado en' }).getByRole('button', { name: 'Hoy' }).click();
    await admin.locator('tbody tr', { hasText: 'Mochila propia' }).last().waitFor();
    assert.deepEqual([...page.crashes, ...client.crashes, ...admin.crashes], []);
  });

  it('SUPERADMIN: asigna cualquier rol, y puede probar otro y volver', async (t) => {
    const target = await stack.createUser('USUARIO');
    // Otra cuenta y no la raíz: las demás pruebas la usan a la vez con todos sus permisos
    const page = await stack.openPage(t, await stack.createUser('SUPERADMIN'));
    page.on('dialog', (dialog) => dialog.accept());
    await page.goto('/admin/users');
    const select = page.locator('tr', { hasText: target.user.email }).locator('select');
    await select.selectOption('SUPERADMIN');
    await page.getByText('ahora es super administrador').waitFor();
    await select.selectOption('ADMINISTRADOR');
    await page.getByText('ahora es administrador').waitFor();

    const sections = page.locator('nav[aria-label=Administración] a');
    const role = page.getByLabel('Rol activo').locator('visible=true');
    await role.selectOption('ADMINISTRADOR');
    await page.waitForURL(/\/admin$/);
    assert.equal(await sections.count(), 7);
    await role.selectOption('VENDEDOR');
    await page.waitForURL(/\/admin\/sales$/);
    assert.equal(await sections.count(), 3);
    await role.selectOption('CLIENTE');
    await page.waitForURL((url) => url.pathname === '/');
    await page.goto('/admin');
    await page.getByRole('heading', { name: 'Acceso denegado' }).waitFor();
    await page.goto('/shop');
    await role.selectOption('SUPERADMIN');
    await page.waitForURL(/\/admin$/);
    await page.getByRole('heading', { level: 1, name: 'Resumen' }).waitFor();

    // También desde el móvil
    await page.setViewportSize({ width: 375, height: 760 });
    await role.selectOption('CLIENTE');
    await page.waitForURL((url) => url.pathname === '/');
    await page.getByRole('button', { name: 'Menú' }).click();
    await role.selectOption('SUPERADMIN');
    await page.waitForURL(/\/admin$/);
    assert.deepEqual(page.crashes, []);
  });

  it('chat y campana: cliente y vendedor hablan de un producto, con un solo sonido por aviso', async (t) => {
    const [seller, buyer] = [await stack.createUser('VENDEDOR'), await stack.createUser('USUARIO')];
    const { categories } = await stack.api('GET', '/categories');
    await stack.api('POST', '/products', {
      token: seller.tokens.accessToken,
      body: { name: 'Lámpara', slug: 'lampara', description: 'Producto de prueba', price: 50000, stock: 5, images: [], categoryId: categories[0].id },
    });
    const vendor = await stack.openPage(t, seller);
    await vendor.addInitScript(() => {
      window.dings = 0;
      const { start } = OscillatorNode.prototype;
      OscillatorNode.prototype.start = function count(...args) {
        window.dings += 1;
        return start.apply(this, args);
      };
    });
    await vendor.goto('/admin/products');
    await vendor.getByRole('heading', { level: 1, name: 'Productos' }).click(); // el navegador exige un clic antes de sonar
    await vendor.getByRole('button', { name: 'Notificaciones, 0 sin leer' }).waitFor();

    const client = await stack.openPage(t, buyer);
    await client.goto('/product/lampara');
    await client.getByRole('link', { name: 'Preguntar al vendedor' }).click();
    const write = async (page, text) => {
      await page.getByLabel('Mensaje', { exact: true }).fill(text);
      await page.getByRole('button', { name: 'Enviar mensaje' }).click();
      await page.getByRole('log').getByText(text).waitFor();
    };
    await write(client, '¿Trae bombillo?');
    await write(client, '¿Y cable?');

    await vendor.getByRole('button', { name: 'Notificaciones, 1 sin leer' }).waitFor({ timeout: 20000 });
    await vendor.waitForResponse((res) => res.url().endsWith('/api/notifications'), { timeout: 20000 });
    assert.equal(await vendor.evaluate(() => window.dings), 1); // no se repite en la siguiente consulta
    await vendor.getByRole('button', { name: /^Notificaciones/ }).click();
    await vendor.getByRole('link', { name: /Mensaje de Prueba USUARIO sobre Lámpara/ }).click();
    await vendor.getByRole('log').getByText('¿Trae bombillo?').waitFor();
    await write(vendor, 'Sí, los dos');
    await client.getByRole('log').getByText('Sí, los dos').waitFor();

    await client.goto('/messages');
    await client.getByRole('link', { name: 'Escribir a la administración' }).click();
    await write(client, 'Necesito ayuda');
    const admin = await stack.openPage(t, await stack.createUser('ADMINISTRADOR'));
    await admin.goto('/admin/messages');
    await admin.locator('main li', { hasText: 'Necesito ayuda' }).getByRole('link').click();
    await write(admin, 'Con gusto');
    assert.equal(await admin.getByText('Lámpara').count(), 0); // el chat del vendedor es privado
    assert.deepEqual([...vendor.crashes, ...client.crashes, ...admin.crashes], []);
  });

  for (const theme of ['light', 'dark']) {
    it(`accesibilidad (WCAG A/AA) y móvil, tema ${theme}`, async (t) => {
      const session = await stack.createUser('ADMINISTRADOR');
      const { products } = await stack.api('GET', '/products?search=zara');
      await stack.api('POST', '/orders', {
        token: session.tokens.accessToken,
        body: { items: [{ productId: products[0].id, quantity: 1 }], shippingAddress: { name: 'Eva', ...ADDRESS }, paymentMethod: 'cash_on_delivery' },
      });
      const { orders } = await stack.api('GET', '/orders/my-orders', { token: session.tokens.accessToken });
      const visitor = await stack.openPage(t, null, { theme });
      const page = await stack.openPage(t, session, { theme });
      const seller = await stack.createUser('VENDEDOR');
      const vendor = await stack.openPage(t, seller, { theme });
      const { categories } = await stack.api('GET', '/categories');
      const { product } = await stack.api('POST', '/products', {
        token: seller.tokens.accessToken,
        body: { name: 'Bufanda', slug: `bufanda-${theme}`, description: 'Producto de prueba', price: 50000, stock: 5, images: [], categoryId: categories[0].id },
      });
      await stack.api('POST', '/orders', {
        token: session.tokens.accessToken,
        body: { items: [{ productId: product.id, quantity: 1 }], shippingAddress: { name: 'Eva', ...ADDRESS }, paymentMethod: 'cash_on_delivery' },
      });
      const { chat } = await stack.api('POST', '/chats', { token: session.tokens.accessToken, body: { productId: product.id } });
      await stack.api('POST', `/chats/${chat.id}/messages`, { token: session.tokens.accessToken, body: { body: 'Hola' } });
      await addToCart(page, 'nike-air-max-90');
      const routes = [
        [visitor, ['/', '/shop', '/product/nike-air-max-90', '/cart', '/login', '/register']],
        [page, ['/checkout', `/orders/${orders[0].id}`, '/profile', '/profile?tab=addresses', '/profile?tab=orders', '/profile?tab=security', `/messages?chat=${chat.id}`, '/admin', '/admin/orders', '/admin/sales', '/admin/products', '/admin/sellers', `/admin/sellers?seller=${seller.user.id}`, '/admin/users']],
        [vendor, ['/admin/messages', `/admin/messages?chat=${chat.id}`, '/admin/sales', '/admin/products']],
      ];
      const problems = [];
      for (const [tab, paths] of routes) {
        for (const path of paths) {
          await tab.setViewportSize({ width: 1280, height: 800 });
          await tab.goto(path);
          await tab.waitForLoadState('networkidle');
          await tab.evaluate(axeSource);
          const { violations, passes } = await tab.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
          assert.ok(passes.length > 5, `axe no analizó ${path}`);
          problems.push(...violations.map((item) => `${path}: ${item.id} en ${item.nodes[0].target}`));
          await tab.setViewportSize({ width: 375, height: 760 });
          // El gráfico se reajusta un instante después de cambiar el ancho
          const fits = () => document.documentElement.scrollWidth <= window.innerWidth;
          await tab.waitForFunction(fits, null, { timeout: 2000 }).catch(() => problems.push(`${path}: desborda en móvil`));
        }
      }
      assert.deepEqual(problems, []);
      assert.deepEqual([...visitor.crashes, ...page.crashes, ...vendor.crashes], []);
    });
  }
});
