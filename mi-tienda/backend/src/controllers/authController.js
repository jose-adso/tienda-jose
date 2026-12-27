import prisma from '../config/db.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { generateToken } from '../utils/jwt.js';
import { issueTokens, toOwnUser } from '../utils/session.js';
import { logger } from '../utils/logger.js';
import { ensureUserMembership } from '../utils/rbac.js';

// Registro de usuario
export const register = async (req, res, next) => {
  try {
    const { email, password, name, address } = req.body;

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
        role: 'USUARIO',
        addresses: { create: { ...address, isDefault: true } },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    await ensureUserMembership(user.id, 'USUARIO');

    const tokens = await issueTokens(user);

    logger.info(`Usuario registrado: ${user.email}`);

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        user,
        tokens,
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
    const { identifier, email, password } = req.body;
    const rawIdentifier = String(identifier || email).trim();

    let user = await prisma.user.findUnique({ where: { email: rawIdentifier.toLowerCase() } });

    if (!user) {
      // El nombre no es único: solo sirve para entrar si identifica a una única cuenta
      const matches = await prisma.user.findMany({ where: { name: rawIdentifier }, take: 2 });
      if (matches.length === 1) user = matches[0];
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

    const tokens = await issueTokens(user);

    logger.info(`Usuario logueado: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Login exitoso',
      data: {
        user: toOwnUser({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          activeRole: user.activeRole,
          avatar: user.avatar,
          createdAt: user.createdAt,
        }),
        tokens,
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

    if (typeof refreshToken !== 'string' || !refreshToken) {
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

    if (typeof refreshToken === 'string') {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken, userId: req.user.id },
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
        activeRole: true,
        avatar: true,
        createdAt: true,
        _count: {
          select: { orders: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: { user: toOwnUser(user) },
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
        activeRole: true,
        avatar: true,
        updatedAt: true,
      },
    });

    logger.info(`Perfil actualizado: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: { user: toOwnUser(user) },
    });
  } catch (error) {
    logger.error('Error actualizando perfil:', error);
    next(error);
  }
};

// Cambiar contraseña: exige la actual y cierra el resto de sesiones
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!(await comparePassword(currentPassword, user.password))) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña actual no es correcta',
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { password: await hashPassword(newPassword) },
    });
    await prisma.refreshToken.deleteMany({ where: { userId: user.id } });

    logger.info(`Contraseña cambiada: ${user.id}`);

    res.status(200).json({
      success: true,
      message: 'Contraseña actualizada',
      data: { tokens: await issueTokens(user) },
    });
  } catch (error) {
    next(error);
  }
};

// Cambiar el rol activo del superadministrador
export const switchRole = async (req, res, next) => {
  try {
    if (!req.user.isSuperAdmin) {
      return res.status(403).json({ success: false, message: 'No tienes permiso para realizar esta acción' });
    }

    const { role } = req.body;
    if (!['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'USUARIO', 'CLIENTE'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Rol inválido' });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { activeRole: role === 'SUPERADMIN' ? null : role },
      select: { id: true, email: true, name: true, role: true, activeRole: true, avatar: true, createdAt: true },
    });
    logger.info(`Usuario ${user.id} usa el rol ${role}`);

    res.status(200).json({ success: true, message: 'Rol cambiado exitosamente', data: { user: toOwnUser(user) } });
  } catch (error) {
    logger.error('Error cambiando rol:', error);
    next(error);
  }
};
