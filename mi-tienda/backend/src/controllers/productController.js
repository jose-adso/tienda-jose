import prisma from '../config/db.js';
import { ownedBy } from '../services/orderService.js';
import { recordActivity } from '../services/activityService.js';
import { listProductsWithSales } from '../services/sellerService.js';
import { logger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';
import { contains, formatProduct, getPagination, paginationMeta } from '../utils/query.js';

const formatCop = (value) => `$${value.toLocaleString('es-CO')}`;

// «Editó Gorra: precio de $50.000 a $45.000, stock de 3 a 10»
const describeEdit = (before, after) => {
  const changes = [
    before.price !== after.price && `precio de ${formatCop(before.price)} a ${formatCop(after.price)}`,
    before.stock !== after.stock && `stock de ${before.stock} a ${after.stock}`,
  ].filter(Boolean);
  return `Editó ${after.name}${changes.length > 0 ? `: ${changes.join(', ')}` : ''}`;
};

// Obtener todos los productos (con filtros y paginación)
export const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      search,
      sortBy = 'createdAt',
    } = req.query;
    const order = req.query.order === 'asc' ? 'asc' : 'desc';
    const pagination = getPagination(req.query, 12);

    // Construir filtro
    const where = {};

    if (category) {
      where.category = { slug: String(category) };
    }

    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);
    if (!Number.isNaN(min) || !Number.isNaN(max)) {
      where.price = {
        ...(!Number.isNaN(min) && { gte: min }),
        ...(!Number.isNaN(max) && { lte: max }),
      };
    }

    if (search) {
      where.OR = [
        { name: contains(search) },
        { description: contains(search) },
      ];
    }

    // Construir ordenamiento
    const orderBy = {};
    if (sortBy === 'price') {
      orderBy.price = order;
    } else if (sortBy === 'name') {
      orderBy.name = order;
    } else {
      orderBy.createdAt = order;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        products: products.map(formatProduct),
        pagination: paginationMeta(pagination, total),
      },
    });
  } catch (error) {
    logger.error('Error obteniendo productos:', error);
    next(error);
  }
};

// Productos de quien consulta, con unidades vendidas e ingresos
export const getMyProducts = async (req, res, next) => {
  try {
    const where = { AND: [ownedBy(req.user), ...(req.query.search ? [{ name: contains(req.query.search) }] : [])] };
    res.status(200).json({ success: true, data: await listProductsWithSales(where, req.query) });
  } catch (error) {
    next(error);
  }
};

// Para un vendedor, los productos ajenos no existen
const isForeign = (product, user) => user.role === 'VENDEDOR' && product.sellerId !== user.id;

// Obtener producto por slug
export const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado',
      });
    }

    // Obtener productos relacionados (misma categoría)
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      take: 4,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        product: formatProduct(product),
        related: relatedProducts.map(formatProduct),
      },
    });
  } catch (error) {
    logger.error('Error obteniendo producto:', error);
    next(error);
  }
};

// Obtener producto por ID
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado',
      });
    }

    res.status(200).json({
      success: true,
      data: { product: formatProduct(product) },
    });
  } catch (error) {
    logger.error('Error obteniendo producto por ID:', error);
    next(error);
  }
};

// Crear producto
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      description,
      price,
      comparePrice,
      sku,
      stock,
      images,
      categoryId,
    } = req.body;

    // Verificar si el slug ya existe
    const existingProduct = await prisma.product.findUnique({
      where: { slug },
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: 'El slug ya está en uso',
      });
    }

    // Verificar si la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      });
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        price,
        comparePrice,
        sku,
        stock: stock || 0,
        images: JSON.stringify(images || []),
        categoryId,
        sellerId: req.user.id,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    await recordActivity(req.user.id, 'PUBLISHED', `Publicó ${product.name} a ${formatCop(product.price)}`);
    logger.info(`Producto creado: ${product.name} por ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Producto creado exitosamente',
      data: { product: formatProduct(product) },
    });
  } catch (error) {
    logger.error('Error creando producto:', error);
    next(error);
  }
};

// Actualizar producto (VENDEDOR: solo los suyos)
export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    // Lista blanca: nunca pasar req.body directo a Prisma
    const updateData = {};
    for (const field of ['name', 'slug', 'description', 'price', 'comparePrice', 'sku', 'stock', 'categoryId', 'images']) {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    }

    // Verificar si el producto existe
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct || isForeign(existingProduct, req.user)) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado',
      });
    }

    // Si se actualiza el slug, verificar que no exista
    if (updateData.slug && updateData.slug !== existingProduct.slug) {
      const slugExists = await prisma.product.findUnique({
        where: { slug: updateData.slug },
      });

      if (slugExists) {
        return res.status(409).json({
          success: false,
          message: 'El slug ya está en uso',
        });
      }
    }

    // Si se actualizan las imágenes, convertir a JSON string
    if (updateData.images) {
      updateData.images = JSON.stringify(updateData.images);
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    await recordActivity(req.user.id, 'EDITED', describeEdit(existingProduct, product));
    logger.info(`Producto actualizado: ${product.name} por ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Producto actualizado exitosamente',
      data: { product: formatProduct(product) },
    });
  } catch (error) {
    logger.error('Error actualizando producto:', error);
    next(error);
  }
};

// Eliminar producto (VENDEDOR: solo los suyos)
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product || isForeign(product, req.user)) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado',
      });
    }

    await prisma.product.delete({
      where: { id },
    });

    // Borrar los archivos solo cuando el producto ya no existe y ningún otro los usa
    for (const imagePath of formatProduct(product).images) {
      if (imagePath.startsWith('/uploads/') && !(await prisma.product.count({ where: { images: { contains: path.basename(imagePath) } } }))) {
        fs.rmSync(path.join('public/uploads', path.basename(imagePath)), { force: true });
      }
    }

    await recordActivity(req.user.id, 'DELETED', `Eliminó ${product.name}`);
    logger.info(`Producto eliminado: ${product.name} por ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Producto eliminado exitosamente',
    });
  } catch (error) {
    logger.error('Error eliminando producto:', error);
    next(error);
  }
};
