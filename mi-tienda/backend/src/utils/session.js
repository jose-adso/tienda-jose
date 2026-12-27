import prisma from '../config/db.js';
import { generateToken, generateRefreshToken } from './jwt.js';

const REFRESH_DAYS = 30;

// Emite el par de tokens y registra el refresh token para poder revocarlo
export const issueTokens = async (user) => {
  const accessToken = generateToken({ id: user.id, email: user.email, role: effectiveRole(user) });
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

// El SUPERADMIN puede usar la tienda con otro rol. Su rol real no cambia: así nadie puede
// degradarlo ni borrarlo mientras tanto, y siempre puede volver
export const effectiveRole = ({ role, activeRole }) => (role === 'SUPERADMIN' && activeRole) || role;

// La cuenta tal como la ve su dueño
export const toOwnUser = ({ activeRole, ...user }) => ({
  ...user,
  role: effectiveRole({ role: user.role, activeRole }),
  ...(user.role === 'SUPERADMIN' && { canSwitchRole: true }),
});
