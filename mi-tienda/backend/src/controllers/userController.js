import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';
import { contains, formatOrder, getPagination, paginationMeta } from '../utils/query.js';

// Un administrador no puede modificar, eliminar ni crear superadministradores
const rejectSuperAdminChange = (req, res, ...roles) => {
  if (req.user.role === 'SUPERADMIN' || !roles.includes('SUPERADMIN')) return false;
  res.status(403).json({
    success: false,
    message: 'Solo un superadministrador puede gestionar superadministradores',
  });
  return true;
};

// Admin: Obtener todos los usuarios
export const getUsers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const pagination = getPagination(req.query, 20);

    const where = {};
    if (search) {
      where.OR = [
        { name: contains(search) },
        { email: contains(search) },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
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

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: paginationMeta(pagination, total),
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
      data: { user: { ...user, orders: user.orders.map(formatOrder) } },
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
    // El rol se cambia solo con PATCH /:id/role
    const { name, email, avatar } = req.body;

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

    if (rejectSuperAdminChange(req, res, existingUser.role)) return;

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

    if (rejectSuperAdminChange(req, res, user.role)) return;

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

    const normalizedRole = String(role).toUpperCase().replace(/-/g, '_');
    const validRoles = ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'USUARIO', 'CLIENTE'];
    if (!validRoles.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Rol inválido',
      });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    if (rejectSuperAdminChange(req, res, targetUser.role, normalizedRole)) return;

    const adminRoles = ['ADMINISTRADOR', 'SUPERADMIN'];
    if (adminRoles.includes(targetUser.role) && !adminRoles.includes(normalizedRole)) {
      const adminCount = await prisma.user.count({ where: { role: { in: adminRoles } } });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'No puedes quitar el rol al último administrador',
        });
      }
    }

    const companyMember = await prisma.companyMember.findFirst({
      where: { userId: id, isActive: true },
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
