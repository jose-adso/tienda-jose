import { verifyToken } from '../utils/jwt.js';
import prisma from '../config/db.js';
import { effectiveRole } from '../utils/session.js';

const normalizeRoleName = (value) => value?.toUpperCase().replace(/-/g, '_');

// Middleware de autenticación
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token de acceso requerido',
      });
    }

    let decoded;
    try {
      decoded = verifyToken(authHeader.substring(7));
    } catch {
      decoded = null;
    }

    if (!decoded || decoded.type === 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Token inválido o expirado',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        activeRole: true,
        avatar: true,
        companies: {
          where: { isActive: true },
          select: {
            company: {
              select: { id: true, name: true, slug: true },
            },
            role: {
              select: {
                id: true,
                name: true,
                permissions: {
                  select: {
                    permission: {
                      select: { key: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    const permissions = new Set();
    user.companies.forEach((member) => {
      member.role?.permissions?.forEach((entry) => {
        permissions.add(entry.permission.key);
      });
    });

    req.user = {
      ...user,
      role: effectiveRole(user),
      isSuperAdmin: user.role === 'SUPERADMIN', // solo para cambiar de rol; los permisos dependen de `role`
      permissions: [...permissions],
    };
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware para autorización por roles o permisos
export const authorize = (...criteria) => {
  return (req, res, next) => {
    const userRole = normalizeRoleName(req.user?.role);
    const permissions = new Set(req.user?.permissions || []);
    const hasAccess = criteria.some((criterion) => {
      const normalizedCriterion = normalizeRoleName(criterion);
      if (!normalizedCriterion) {
        return permissions.has(criterion);
      }

      if (userRole === 'SUPERADMIN') {
        return true;
      }

      return userRole === normalizedCriterion;
    });

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para realizar esta acción',
      });
    }

    next();
  };
};

export const authorizeRoleChange = (req, res, next) => {
  const userRole = normalizeRoleName(req.user?.role);

  if (userRole === 'SUPERADMIN' || userRole === 'ADMINISTRADOR') {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'No tienes permiso para cambiar roles',
  });
};
