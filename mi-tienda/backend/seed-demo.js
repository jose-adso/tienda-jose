// Tienda simulada: 10 vendedores con productos, clientes, ventas de 6 meses, chats y avisos.
// npm run db:demo la crea de nuevo | npm run db:demo -- --clean la borra
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { TAX_RATE, overallStatus } from './src/services/orderService.js';
import { hashPassword } from './src/utils/hash.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Los datos de demostración no se pueden crear en producción');
  process.exit(1);
}

const prisma = new PrismaClient();
const DOMAIN = '@demo.invalid';
const isDemo = { email: { endsWith: DOMAIN } };

// [nombre, [producto, categoría, precio, foto de Unsplash]...]
const SELLERS = [
  ['Carolina Restrepo', ['Tenis rojos para correr', 'calzado', 320000, '1542291026-7eec264c27ff'], ['Tenis multicolor urbanos', 'calzado', 285000, '1560769629-975ec94e6a86'], ['Tenis pastel de plataforma', 'calzado', 340000, '1595950653106-6c9ebd614d3a'], ['Tenis blancos con naranja', 'calzado', 310000, '1600185365926-3a2ce3cdb9eb']],
  ['Julián Cárdenas', ['Tacones florales', 'calzado', 220000, '1543163521-1bf539c55dd2'], ['Sandalias de dos hebillas', 'calzado', 160000, '1603487742131-4160ec999306'], ['Botas de cuero café', 'calzado', 390000, '1608256246200-53e635b5b65f'], ['Zapatos de cuero miel', 'calzado', 350000, '1614252235316-8c857d38b5f4']],
  ['Paola Quintero', ['Bolso rojo de mano', 'mujer', 280000, '1584917865442-de89df76afd3'], ['Bolso tejido naranja', 'mujer', 260000, '1590874103328-eac38a683ce7'], ['Morral azul para portátil', 'accesorios', 190000, '1553062407-98eeb64c6a62'], ['Billetera de cuero', 'accesorios', 95000, '1627123424574-724758594e93']],
  ['Santiago Vélez', ['Correa de cuero café', 'accesorios', 85000, '1624222247344-550fb60583dc'], ['Gorra gris lavada', 'accesorios', 60000, '1521369909029-2afed882baee'], ['Gorra blanca de malla', 'accesorios', 55000, '1588850561407-ed78c282e89b'], ['Gafas de sol redondas', 'accesorios', 130000, '1511499767150-a48a237f0083']],
  ['Natalia Rincón', ['Collar de perlas', 'accesorios', 240000, '1515562141207-7a88fb7ce338'], ['Aretes con piedra azul', 'accesorios', 145000, '1535632066927-ab7c9ab60908'], ['Collar dorado con dije', 'accesorios', 120000, '1599643478518-a784e5dc4c8f'], ['Anillo con brillantes', 'accesorios', 460000, '1605100804763-247f67b3557e']],
  ['Felipe Arango', ['Reloj inteligente blanco', 'accesorios', 420000, '1523275335684-37898b6baf30'], ['Reloj clásico de cuero', 'accesorios', 290000, '1524592094714-0f0654e20314'], ['Chaqueta de cuero negra', 'hombre', 480000, '1551028719-00167b16eac5'], ['Chaqueta bomber terracota', 'hombre', 230000, '1591047139829-d91aecb6caea']],
  ['Daniela Castaño', ['Vestido rojo largo', 'mujer', 270000, '1595777457583-95e059d581b8'], ['Vestido rojo estampado', 'mujer', 195000, '1572804013309-59a88b7e92f1'], ['Vestido blanco corto', 'mujer', 175000, '1515372039744-b8f02a3ae446'], ['Falda negra plisada', 'mujer', 115000, '1583496661160-fb5886a0aaaa']],
  ['Ricardo Peña', ['Camisas de vestir', 'hombre', 140000, '1602810318383-e386cc2a3ccf'], ['Camisa blanca formal', 'hombre', 125000, '1598033129183-c4f50c736f10'], ['Pantalón beige', 'hombre', 150000, '1473966968600-fa801b869a1a'], ['Camiseta negra con logo', 'hombre', 65000, '1618354691373-d851c5c3a990']],
  ['Laura Bedoya', ['Poncho tejido crema', 'mujer', 165000, '1434389677669-e08b4cac3105'], ['Pantalón rosado', 'mujer', 135000, '1594633312681-425c7b97ccd1'], ['Jean roto con parches', 'mujer', 180000, '1541099649105-f69ad21f3246'], ['Blusa azul de puntos', 'mujer', 110000, '1596755094514-f87e34085b2c']],
  ['Sebastián Ochoa', ['Buzo gris con capota', 'hombre', 155000, '1556821840-3a63f95609a7'], ['Buzo blanco básico', 'hombre', 120000, '1620799140408-edc6dcb6d633'], ['Camiseta beige estampada', 'hombre', 70000, '1576566588028-4147f3842f27'], ['Camiseta negra minimalista', 'hombre', 68000, '1583743814966-8936f5b7be1a']],
];
const CUSTOMERS = ['Lucía Torres', 'Mateo Díaz', 'Valeria Gómez', 'Diego Ramos', 'Camila Ortiz', 'Andrés Mora', 'Isabela Suárez', 'Tomás Herrera', 'Gabriela León', 'Nicolás Parra', 'Manuela Ríos', 'Samuel Acosta'];
const CITIES = [['Antioquia', 'Medellín'], ['Valle del Cauca', 'Cali'], ['Atlántico', 'Barranquilla'], ['Santander', 'Bucaramanga'], ['Risaralda', 'Pereira'], ['Bolívar', 'Cartagena']];
const CHATS = [
  ['Hola, ¿todavía lo tienes disponible?', 'Sí, claro. Lo despacho el mismo día de la compra.'],
  ['¿Cuánto tarda en llegar?', 'Entre 2 y 4 días hábiles.', 'Perfecto, gracias.'],
  ['¿Tiene garantía?', 'Sí, 30 días por defectos de fábrica.'],
  ['¿Lo tienes en otro color?'],
  ['Si no me queda bien, ¿puedo cambiarlo?'],
];
const SUPPORT = ['¿Cómo cambio la dirección de mi cuenta?', '¿Puedo pagar por transferencia?', 'Quiero vender mis productos en la tienda, ¿qué necesito?'];

const random = (max) => Math.floor(Math.random() * max);
const pick = (list) => list[random(list.length)];
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const formatCop = (value) => `$${value.toLocaleString('es-CO')}`;
const STAGES = [['PROCESSING', 'en preparación', 0.3], ['SHIPPED', 'enviado', 2], ['OUT_FOR_DELIVERY', 'en reparto', 5], ['DELIVERED', 'entregado', 7]];
const slugify = (name) => `demo-${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ /g, '-')}`;

const clean = async () => {
  const chats = await prisma.conversation.findMany({ where: { OR: [{ customer: isDemo }, { product: { seller: isDemo } }] }, select: { id: true } });
  const links = chats.flatMap(({ id }) => [`/messages?chat=${id}`, `/admin/messages?chat=${id}`]);
  await prisma.notification.deleteMany({ where: { link: { in: links } } });
  // Borrar a los clientes borra en cascada sus pedidos y chats
  await prisma.user.deleteMany({ where: { ...isDemo, role: { not: 'VENDEDOR' } } });
  await prisma.product.deleteMany({ where: { seller: isDemo, orderItems: { none: {} } } });
  const kept = await prisma.product.count({ where: { seller: isDemo } });
  await prisma.user.deleteMany({ where: isDemo });
  console.log('Datos de demostración eliminados');
  if (kept > 0) console.log(`${kept} productos se conservan porque una cuenta real los compró: ahora son de la tienda`);
};

const statusFor = (day) => {
  if (day < 3) return pick(['PENDING', 'PROCESSING']);
  if (day < 6) return pick(['PROCESSING', 'SHIPPED']);
  if (day < 9) return pick(['SHIPPED', 'OUT_FOR_DELIVERY']);
  return random(12) === 0 ? 'CANCELLED' : 'DELIVERED';
};

const create = async () => {
  const categories = Object.fromEntries((await prisma.category.findMany()).map(({ slug, id }) => [slug, id]));
  const storeProducts = await prisma.product.findMany({ where: { sellerId: null, NOT: { slug: { startsWith: 'demo-' } } } });
  if (storeProducts.length === 0) throw new Error('Primero ejecuta npm run db:seed');

  // Sin DEMO_PASSWORD la contraseña no es un hash: nadie puede iniciar sesión con estas cuentas
  const password = process.env.DEMO_PASSWORD ? await hashPassword(process.env.DEMO_PASSWORD) : '!';

  const activities = [];
  const record = (userId, type, text, createdAt) => createdAt <= new Date() && activities.push({ userId, type, text, createdAt });

  const products = storeProducts.map((product) => ({ ...product, since: 179 }));
  for (const [i, [name, ...items]] of SELLERS.entries()) {
    const joined = 170 - i * 9;
    const seller = await prisma.user.create({
      data: { name, email: `vendedor${i + 1}${DOMAIN}`, password, role: 'VENDEDOR', createdAt: daysAgo(joined) },
    });
    for (const [j, [title, category, price, photo]] of items.entries()) {
      // Los dos últimos son recientes, para que haya novedades de hoy, la semana y el mes
      const since = [joined, joined - 20, 8 + random(20), i % 3 === 0 ? 0 : 1 + random(6)][j];
      const data = {
        name: title, slug: slugify(title), price, stock: pick([0, 3, 5, 12, 18, 25, 40]), sellerId: seller.id,
        description: `${title}. Producto de demostración publicado por ${name}.`,
        comparePrice: random(4) === 0 ? Math.round((price * 1.2) / 1000) * 1000 : null,
        images: JSON.stringify([`https://images.unsplash.com/photo-${photo}?w=900&q=80`]),
        categoryId: categories[category], createdAt: daysAgo(since),
      };
      // `upsert`: puede seguir ahí si una cuenta real lo compró
      record(seller.id, 'PUBLISHED', `Publicó ${title} a ${formatCop(price)}`, data.createdAt);
      products.push({ ...(await prisma.product.upsert({ where: { slug: data.slug }, update: data, create: data })), since });
    }
  }

  const customers = [];
  for (const [i, name] of CUSTOMERS.entries()) {
    const [department, city] = CITIES[i % CITIES.length];
    const address = { name, address: `Calle ${10 + i} # ${20 + i}-${30 + i}`, department, city };
    const user = await prisma.user.create({
      data: { name, email: `cliente${i + 1}${DOMAIN}`, password, role: 'USUARIO', createdAt: daysAgo(i < 6 ? 179 : (12 - i) * 12), addresses: { create: { ...address, isDefault: true } } },
    });
    customers.push({ ...user, address: JSON.stringify(address), since: i < 6 ? 179 : (12 - i) * 12 });
  }

  let orders = 0;
  for (let day = 178; day >= 0; day -= 1) {
    const available = products.filter(({ since }) => since > day);
    for (let n = random(day < 30 ? 6 : 4); n > 0; n -= 1) {
      const user = pick(customers.filter(({ since }) => since > day));
      const chosen = new Set(Array.from({ length: 1 + random(3) }, () => pick(available)));
      const items = [...chosen].map(({ id, price, sellerId, name }) => ({ productId: id, price, sellerId, name, quantity: 1 + random(2), status: statusFor(day) }));
      const sum = (list) => list.reduce((total, item) => total + item.price * item.quantity, 0);
      // Como en la tienda: lo cancelado no se paga y el envío no cambia
      const live = items.filter(({ status }) => status !== 'CANCELLED');
      const subtotal = sum(live.length > 0 ? live : items);
      const tax = Math.round(subtotal * TAX_RATE);
      const shipping = sum(items) > 200000 ? 0 : 15000;
      const createdAt = daysAgo(day + Math.random() * 0.4);
      orders += 1;
      const order = await prisma.order.create({
        data: {
          orderNumber: `DEMO-${String(orders).padStart(4, '0')}`,
          userId: user.id, subtotal, tax, shipping, total: subtotal + tax + shipping,
          shippingAddress: user.address, billingAddress: user.address, paymentMethod: 'cash_on_delivery',
          status: overallStatus(items), createdAt,
          items: { create: items.map(({ sellerId: _seller, name: _name, ...item }) => ({ ...item, createdAt })) },
        },
      });
      for (const { sellerId, name, quantity, status } of items.filter((item) => item.sellerId)) {
        const after = (days) => new Date(createdAt.getTime() + days * 24 * 60 * 60 * 1000);
        record(sellerId, 'SALE', `Vendió ${quantity} × ${name}`, createdAt);
        if (status === 'CANCELLED') record(sellerId, 'SHIPPING', `Cambió el envío de ${name}: cancelado por quien lo vende`, after(0.5));
        const reached = STAGES.findIndex(([key]) => key === status);
        for (const [, label, days] of STAGES.slice(0, reached + 1)) record(sellerId, 'SHIPPING', `Cambió el envío de ${name}: ${label}`, after(days));
      }
      const waiting = new Set(items.filter(({ status, sellerId }) => status === 'PENDING' && sellerId).map(({ sellerId }) => sellerId));
      await prisma.notification.createMany({
        data: [...waiting].map((userId) => ({ userId, audience: 'seller', text: 'Nueva venta: prepara el envío', link: `/admin/sales?search=${order.orderNumber}`, createdAt })),
      });
    }
  }

  const admins = await prisma.user.findMany({ where: { role: { in: ['ADMINISTRADOR', 'SUPERADMIN'] } }, select: { id: true } });
  const chat = async (customer, product, lines, day) => {
    const times = lines.map((_, i) => new Date(daysAgo(day).getTime() + i * 20 * 60 * 1000));
    const answered = lines.length > 1;
    const { id } = await prisma.conversation.create({
      data: {
        key: `${customer.id}:${product?.id ?? 'support'}`, customerId: customer.id, productId: product?.id,
        customerReadAt: times.at(-1), staffReadAt: answered ? times.at(-1) : null, createdAt: times[0], updatedAt: times.at(-1),
        messages: { create: lines.map((body, i) => ({ body, fromCustomer: i % 2 === 0, createdAt: times[i] })) },
      },
    });
    if (answered) {
      if (product) record(product.sellerId, 'REPLY', `Respondió una pregunta sobre ${product.name}`, times[1]);
      return;
    }
    await prisma.notification.createMany({
      data: (product ? [{ id: product.sellerId }] : admins).map((user) => ({
        userId: user.id, audience: product ? 'seller' : 'admin', createdAt: times[0],
        text: `Mensaje de ${customer.name}${product ? ` sobre ${product.name}` : ''}`, link: `/admin/messages?chat=${id}`,
      })),
    });
  };
  const sold = products.filter(({ sellerId }) => sellerId);
  for (let i = 0; i < 20; i += 1) await chat(customers[i % customers.length], sold[i * 2], CHATS[i % CHATS.length], 1 + random(8));
  for (const [i, question] of SUPPORT.entries()) await chat(customers[i], null, [question], 1 + i);

  await prisma.activity.createMany({ data: activities });

  console.log(`Creados: ${SELLERS.length} vendedores, ${sold.length} productos, ${customers.length} clientes, ${orders} pedidos y ${20 + SUPPORT.length} chats`);
};

try {
  await clean();
  if (!process.argv.includes('--clean')) await create();
} finally {
  await prisma.$disconnect();
}
