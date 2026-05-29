import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import { validationResult } from 'express-validator';

// Obtener todas las categorías
export const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    logger.error('Error obteniendo categorías:', error);
    next(error);
  }
};

// Obtener categoría por slug
export const getCategoryBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      });
    }

    res.status(200).json({
      success: true,
      data: { category },
    });
  } catch (error) {
    logger.error('Error obteniendo categoría:', error);
    next(error);
  }
};

// Crear categoría (solo admin)
export const createCategory = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos inválidos',
        errors: errors.array(),
      });
    }

    const { name, slug, description, image } = req.body;

    // Verificar si ya existe
    const existingCategory = await prisma.category.findFirst({
      where: {
        OR: [
          { slug },
          { name },
        ],
      },
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'La categoría ya existe',
      });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        image,
      },
    });

    logger.info(`Categoría creada: ${category.name} por ${req.user.id}`);

    res.status(201).json({
      success: true,
      message: 'Categoría creada exitosamente',
      data: { category },
    });
  } catch (error) {
    logger.error('Error creando categoría:', error);
    next(error);
  }
};

// Actualizar categoría (solo admin)
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, image } = req.body;

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      });
    }

    // Verificar slug duplicado
    if (slug && slug !== existingCategory.slug) {
      const slugExists = await prisma.category.findUnique({
        where: { slug },
      });

      if (slugExists) {
        return res.status(409).json({
          success: false,
          message: 'El slug ya está en uso',
        });
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(slug && { slug }),
        ...(description && { description }),
        ...(image && { image }),
      },
    });

    logger.info(`Categoría actualizada: ${category.name} por ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Categoría actualizada exitosamente',
      data: { category },
    });
  } catch (error) {
    logger.error('Error actualizando categoría:', error);
    next(error);
  }
};

// Eliminar categoría (solo admin)
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      });
    }

    if (category._count.products > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar una categoría con productos asociados',
      });
    }

    await prisma.category.delete({
      where: { id },
    });

    logger.info(`Categoría eliminada: ${category.name} por ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Categoría eliminada exitosamente',
    });
  } catch (error) {
    logger.error('Error eliminando categoría:', error);
    next(error);
  }
};
