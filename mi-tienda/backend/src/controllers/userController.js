import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';

// Admin: Obtener todos los usuarios
export const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
          createdAt: true,
          _count: {
            select: { orders: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      data: {
        users,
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
    logger.error('Error obteniendo usuarios:', error);
    next(error);
  }
};

// Admin: Obtener usuario por ID
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    images: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    logger.error('Error obteniendo usuario:', error);
    next(error);
  }
};

// Admin: Actualizar usuario
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, avatar } = req.body;

    // Verificar si el usuario existe
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    // Si se cambia el email, verificar que no exista
    if (email && email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email },
      });

      if (emailExists) {
        return res.status(409).json({
          success: false,
          message: 'El email ya está en uso',
        });
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(role && { role }),
        ...(avatar && { avatar }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        updatedAt: true,
      },
    });

    logger.info(`Usuario actualizado por admin: ${user.id}`);

    res.status(200).json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      data: { user },
    });
  } catch (error) {
    logger.error('Error actualizando usuario:', error);
    next(error);
  }
};

// Admin: Eliminar usuario
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // No permitir eliminar el propio usuario
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'No puedes eliminar tu propio usuario',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    await prisma.user.delete({
      where: { id },
    });

    logger.info(`Usuario eliminado por admin: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Usuario eliminado exitosamente',
    });
  } catch (error) {
    logger.error('Error eliminando usuario:', error);
    next(error);
  }
};

// Admin: Actualizar rol de usuario
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const normalizedRole = role?.toUpperCase().replace(/-/g, '_');
    const validRoles = ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'USUARIO', 'CLIENTE'];
    if (!validRoles.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Rol inválido',
      });
    }

    const isSuperAdmin = req.user?.role === 'SUPERADMIN';

    if (id === req.user.id && normalizedRole === 'USUARIO' && ['ADMINISTRADOR', 'SUPERADMIN'].includes(req.user.role) && !isSuperAdmin) {
      const adminCount = await prisma.user.count({
        where: { role: { in: ['ADMINISTRADOR', 'SUPERADMIN'] } },
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'No puedes cambiar tu rol a USER siendo el último administrador',
        });
      }
    }

    const companyMember = await prisma.companyMember.findFirst({
      where: { userId: id, isActive: true },
    });

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (companyMember) {
      const roleRecord = await prisma.role.findFirst({
        where: {
          companyId: companyMember.companyId,
          name: normalizedRole,
        },
      });

      if (roleRecord) {
        await prisma.companyMember.update({
          where: { id: companyMember.id },
          data: { roleId: roleRecord.id },
        });
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role: normalizedRole },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    logger.info(`Rol de usuario actualizado: ${user.email} a ${role}`);

    res.status(200).json({
      success: true,
      message: 'Rol actualizado exitosamente',
      data: { user },
    });
  } catch (error) {
    logger.error('Error actualizando rol:', error);
    next(error);
  }
};
