// Pedidos ficticios para ver el panel con datos: npm run db:demo | npm run db:demo -- --clean
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

if (process.env.NODE_ENV === 'production') {
  console.error('Los datos de demostración no se pueden crear en producción');
  process.exit(1);
}

const prisma = new PrismaClient();
const DOMAIN = '@demo.invalid';
const NAMES = ['Lucía Torres', 'Mateo Díaz', 'Valeria Gómez', 'Diego Ramos', 'Camila Ortiz', 'Andrés Mora'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

// Borrar a los clientes de demostración borra en cascada sus pedidos
const { count } = await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
console.log(`Clientes de demostración eliminados: ${count}`);

if (!process.argv.includes('--clean')) {
  const products = await prisma.product.findMany();
  if (products.length === 0) throw new Error('Primero ejecuta npm run db:seed');

  const users = [];
  for (const [i, name] of NAMES.entries()) {
    // Contraseña que no es un hash: nadie puede iniciar sesión con estas cuentas
    users.push(await prisma.user.create({
      data: { name, email: `cliente${i + 1}${DOMAIN}`, password: '!', role: 'USUARIO', createdAt: daysAgo(i * 9) },
    }));
  }

  let created = 0;
  for (let day = 179; day >= 0; day -= 1) {
    const orders = Math.floor(Math.random() * (day < 30 ? 4 : 3));
    for (let n = 0; n < orders; n += 1) {
      const user = pick(users);
      const product = pick(products);
      const quantity = 1 + Math.floor(Math.random() * 2);
      const subtotal = product.price * quantity;
      const tax = Math.round(subtotal * 0.19);
      const shipping = subtotal > 200000 ? 0 : 15000;
      const address = JSON.stringify({
        name: user.name, address: 'Calle de ejemplo 123',
        department: 'Antioquia', city: 'Medellín',
      });
      const status = day < 3 ? pick(['PENDING', 'PROCESSING']) : day < 5 ? 'SHIPPED' : day < 7 ? 'OUT_FOR_DELIVERY' : pick(['DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'CANCELLED']);
      created += 1;
      await prisma.order.create({
        data: {
          orderNumber: `DEMO-${Date.now()}-${created}`,
          userId: user.id,
          subtotal, tax, shipping, total: subtotal + tax + shipping,
          shippingAddress: address, billingAddress: address, paymentMethod: 'cash_on_delivery',
          status,
          createdAt: daysAgo(day),
          items: { create: [{ productId: product.id, quantity, price: product.price, status }] },
        },
      });
    }
  }
  console.log(`Pedidos de demostración creados: ${created}`);
}

await prisma.$disconnect();
