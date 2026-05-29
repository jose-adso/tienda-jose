// Script para crear productos de ejemplo
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedProducts() {
  try {
    console.log('Creando productos de ejemplo...');

    // Crear categorías si no existen
    let categories = await prisma.category.findMany();
    if (categories.length === 0) {
      console.log('Creando categorías iniciales...');
      const categoryData = [
        { name: 'Hombre', slug: 'hombre', description: 'Productos para hombre' },
        { name: 'Mujer', slug: 'mujer', description: 'Productos para mujer' },
        { name: 'Accesorios', slug: 'accesorios', description: 'Accesorios y complementos' },
        { name: 'Calzado', slug: 'calzado', description: 'Calzado deportivo y casual' },
      ];

      for (const category of categoryData) {
        await prisma.category.create({ data: category });
      }
      console.log('Categorías creadas');

      categories = await prisma.category.findMany();
    }

    const products = [
      {
        name: 'Nike Air Max 90',
        slug: 'nike-air-max-90',
        description: 'Los clásicos Air Max con comodidad moderna. Perfectos para tu colección.',
        price: 3500.00,
        comparePrice: 4200.00,
        sku: 'NIK-AM90-001',
        stock: 15,
        images: JSON.stringify(['https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400']),
        categoryId: categories[3].id, // Calzado
      },
      {
        name: 'Adidas Ultraboost 22',
        slug: 'adidas-ultraboost-22',
        description: 'Tecnología avanzada de amortiguación para corredores exigentes.',
        price: 3800.00,
        comparePrice: 4500.00,
        sku: 'ADI-UB22-002',
        stock: 20,
        images: JSON.stringify(['https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400']),
        categoryId: categories[3].id, // Calzado
      },
      {
        name: 'Levi\'s 501 Original',
        slug: 'levis-501-original',
        description: 'Los jeans clásicos que nunca pasan de moda. Confort y estilo.',
        price: 2800.00,
        comparePrice: 3200.00,
        sku: 'LEV-501-003',
        stock: 25,
        images: JSON.stringify(['https://images.unsplash.com/photo-1542272604-787c3835535d?w=400']),
        categoryId: categories[0].id, // Hombre
      },
      {
        name: 'Zara Blazer Negro',
        slug: 'zara-blazer-negro',
        description: 'Elegancia atemporal. Perfecto para ocasiones especiales.',
        price: 4200.00,
        sku: 'ZAR-BLN-004',
        stock: 12,
        images: JSON.stringify(['https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400']),
        categoryId: categories[1].id, // Mujer
      },
      {
        name: 'Ray-Ban Aviator Classic',
        slug: 'ray-ban-aviator-classic',
        description: 'Lentes de sol icónicos con protección UV completa.',
        price: 2500.00,
        comparePrice: 2900.00,
        sku: 'RAY-AVC-005',
        stock: 30,
        images: JSON.stringify(['https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400']),
        categoryId: categories[2].id, // Accesorios
      },
      {
        name: 'Apple Watch Series 9',
        slug: 'apple-watch-series-9',
        description: 'El último smartwatch de Apple con características avanzadas.',
        price: 12000.00,
        comparePrice: 13500.00,
        sku: 'APL-WS9-006',
        stock: 8,
        images: JSON.stringify(['https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400']),
        categoryId: categories[2].id, // Accesorios
      },
      {
        name: 'H&M Basic T-Shirt',
        slug: 'hm-basic-t-shirt',
        description: 'Camiseta básica de algodón orgánico. Comodidad garantizada.',
        price: 450.00,
        sku: 'HMM-BTS-007',
        stock: 50,
        images: JSON.stringify(['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400']),
        categoryId: categories[0].id, // Hombre
      },
      {
        name: 'Converse All Star High',
        slug: 'converse-all-star-high',
        description: 'Los sneakers clásicos que han definido generaciones.',
        price: 2200.00,
        comparePrice: 2500.00,
        sku: 'CON-ASH-008',
        stock: 18,
        images: JSON.stringify(['https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=400']),
        categoryId: categories[3].id, // Calzado
      },
    ];

    for (const productData of products) {
      await prisma.product.upsert({
        where: { sku: productData.sku },
        update: productData,
        create: productData,
      });
      console.log(`Producto procesado: ${productData.name}`);
    }

    console.log('Productos de ejemplo creados exitosamente');
  } catch (error) {
    console.error('Error creando productos:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedProducts();