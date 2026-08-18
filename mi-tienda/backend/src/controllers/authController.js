import prisma from '../config/db.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { generateToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';
import { validationResult } from 'express-validator';
import { ensureUserMembership } from '../utils/rbac.js';

// Registro de usuario
export const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos inválidos',
        errors: errors.array(),
      });
    }

    const { email, password, name } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'El email ya está registrado',
      });
    }

    // Hash de la contraseña
    const hashedPassword = await hashPassword(password);

    // Crear usuario
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'CLIENTE',
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    await ensureUserMembership(user.id, 'CLIENTE');

    // Generar tokens
    const accessToken = generateToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });

    // Guardar refresh token en la base de datos
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 días
      },
    });

    logger.info(`Usuario registrado: ${user.email}`);

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        user,
        tokens: {
          accessToken,
          refreshToken,
        },
      },
    });
  } catch (error) {
    logger.error('Error en registro:', error);
    next(error);
  }
};

// Login de usuario
export const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos inválidos',
        errors: errors.array(),
      });
    }

    const { identifier, email, password } = req.body;
    const rawIdentifier = (identifier || email || '').trim();
    const normalizedIdentifier = rawIdentifier.toLowerCase();

    // Buscar usuario por email, nombre o alias de usuario
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedIdentifier },
          { name: normalizedIdentifier },
          { name: rawIdentifier },
          { email: rawIdentifier },
        ],
      },
    });

    if (!user) {
      const fallbackUser = await prisma.user.findFirst({
        where: {
          OR: [
            { name: { contains: rawIdentifier, mode: 'insensitive' } },
            { email: { contains: rawIdentifier, mode: 'insensitive' } },
          ],
        },
      });

      if (fallbackUser) {
        user = fallbackUser;
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
      });
    }

    // Verificar contraseña
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
      });
    }

    // Generar tokens
    const accessToken = generateToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });

    // Eliminar refresh tokens anteriores y guardar el nuevo
    await prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    logger.info(`Usuario logueado: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Login exitoso',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar: user.avatar,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
      },
    });
  } catch (error) {
    logger.error('Error en login:', error);
    next(error);
  }
};

// Refresh token
export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token requerido',
      });
    }

    // Verificar token en la base de datos
    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token inválido o expirado',
      });
    }

    // Generar nuevo access token
    const newAccessToken = generateToken({
      id: tokenRecord.user.id,
      email: tokenRecord.user.email,
      role: tokenRecord.user.role,
    });

    res.status(200).json({
      success: true,
      data: {
        accessToken: newAccessToken,
      },
    });
  } catch (error) {
    logger.error('Error en refresh token:', error);
    next(error);
  }
};

// Logout
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken },
      });
    }

    logger.info(`Usuario deslogueado: ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Logout exitoso',
    });
  } catch (error) {
    logger.error('Error en logout:', error);
    next(error);
  }
};

// Obtener perfil de usuario
export const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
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
    });

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    logger.error('Error obteniendo perfil:', error);
    next(error);
  }
};

// Actualizar perfil
export const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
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

    logger.info(`Perfil actualizado: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: { user },
    });
  } catch (error) {
    logger.error('Error actualizando perfil:', error);
    next(error);
  }
};

// Cambiar el rol activo del usuario autenticado (utilizado para
// alternar entre vistas/roles dentro de la aplicación).
// Emite nuevos tokens para que la autorización refleje el rol cambiado.
// NOTA: esta funcionalidad está pensada para desarrollo/pruebas. En producción
// se deshabilita a menos que se establezca ENABLE_ROLE_SWITCH=true.
export const switchRole = async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_ROLE_SWITCH !== 'true') {
      return res.status(403).json({
        success: false,
        message: 'El cambio de rol está deshabilitado en producción',
      });
    }

    const { role } = req.body;
    const normalizedRole = role?.toUpperCase().replace(/-/g, '_');
    const validRoles = ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'USUARIO', 'CLIENTE'];

    if (!validRoles.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Rol inválido',
      });
    }

    const userId = req.user.id;

    const user = await prisma.user.update({
      where: { id: userId },
      data: { role: normalizedRole },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
      },
    });

    // Mantener sincronizado el rol de la membresía activa de empresa
    const companyMember = await prisma.companyMember.findFirst({
      where: { userId, isActive: true },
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

    // Generar nuevos tokens con el rol actualizado
    const accessToken = generateToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });

    await prisma.refreshToken.deleteMany({ where: { userId } });
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    logger.info(`Usuario ${user.email} cambió de rol a ${user.role}`);

    res.status(200).json({
      success: true,
      message: 'Rol cambiado exitosamente',
      data: {
        user,
        tokens: {
          accessToken,
          refreshToken,
        },
      },
    });
  } catch (error) {
    logger.error('Error cambiando rol:', error);
    next(error);
  }
};


