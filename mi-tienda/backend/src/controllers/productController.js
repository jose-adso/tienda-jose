import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';
import { validationResult } from 'express-validator';

// Obtener todos los productos (con filtros y paginación)
export const getProducts = async (req, res, next) => {
  try {
    logger.info(`Obteniendo productos - Página: ${req.query.page}, Límite: ${req.query.limit}`);
    const {
      page = 1,
      limit = 12,
      category,
      minPrice,
      maxPrice,
      search,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Construir filtro
    const where = {};

    if (category) {
      where.category = { slug: category };
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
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
        skip,
        take: parseInt(limit),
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

    // Parsear imágenes de JSON string a array
    products.forEach(product => {
      try {
        product.images = JSON.parse(product.images);
      } catch (error) {
        product.images = [];
      }
    });

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      data: {
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    logger.error('Error obteniendo productos:', error);
    next(error);
  }
};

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

    // Parsear imágenes
    try {
      product.images = JSON.parse(product.images);
    } catch (error) {
      product.images = [];
    }
    relatedProducts.forEach(related => {
      try {
        related.images = JSON.parse(related.images);
      } catch (error) {
        related.images = [];
      }
    });

    res.status(200).json({
      success: true,
      data: {
        product,
        related: relatedProducts,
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

    // Parsear imágenes
    try {
      product.images = JSON.parse(product.images);
    } catch (error) {
      product.images = [];
    }

    res.status(200).json({
      success: true,
      data: { product },
    });
  } catch (error) {
    logger.error('Error obteniendo producto por ID:', error);
    next(error);
  }
};

// Crear producto (solo admin)
export const createProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos inválidos',
        errors: errors.array(),
      });
    }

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

    logger.info(`Producto creado: ${product.name} por ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Producto creado exitosamente',
      data: { product },
    });
  } catch (error) {
    logger.error('Error creando producto:', error);
    next(error);
  }
};

// Actualizar producto (solo admin)
export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Verificar si el producto existe
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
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

    // Parsear imágenes
    try {
      product.images = JSON.parse(product.images);
    } catch (error) {
      product.images = [];
    }

    logger.info(`Producto actualizado: ${product.name} por ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Producto actualizado exitosamente',
      data: { product },
    });
  } catch (error) {
    logger.error('Error actualizando producto:', error);
    next(error);
  }
};

// Eliminar producto (solo admin)
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado',
      });
    }

    // Eliminar imágenes asociadas
    try {
      const images = JSON.parse(product.images);
      images.forEach(imagePath => {
        if (imagePath.startsWith('/uploads/')) {
          const fullPath = path.join('public', imagePath);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
            logger.info(`Imagen eliminada: ${fullPath}`);
          }
        }
      });
    } catch (error) {
      logger.warn(`Error parseando imágenes del producto ${id}:`, error);
    }

    await prisma.product.delete({
      where: { id },
    });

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
