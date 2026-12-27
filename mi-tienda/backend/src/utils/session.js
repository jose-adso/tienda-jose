import prisma from '../config/db.js';
import { generateToken, generateRefreshToken } from './jwt.js';

const REFRESH_DAYS = 30;

// Emite el par de tokens y registra el refresh token para poder revocarlo
export const issueTokens = async (user) => {
  const accessToken = generateToken({ id: user.id, email: user.email, role: user.role });
  const refreshToken = generateRefreshToken({ id: user.id });

  await prisma.refreshToken.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken };
};

// El superadministrador configurado por entorno puede volver a su rol después de probar otro
export const canSwitchRole = (user) =>
  (process.env.NODE_ENV !== 'production' || process.env.ENABLE_ROLE_SWITCH === 'true') &&
  (user.role === 'SUPERADMIN' || (!!process.env.ADMIN_EMAIL && user.email === process.env.ADMIN_EMAIL.trim().toLowerCase()));
