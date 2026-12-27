import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';

const idsWithRole = async (...roles) =>
  (await prisma.user.findMany({ where: { role: { in: roles } }, select: { id: true } })).map(({ id }) => id);

export const adminIds = () => idsWithRole('ADMINISTRADOR', 'SUPERADMIN');
// Los productos sin vendedor los atiende el SUPERADMIN
export const sellerIds = async (sellerId) => (sellerId ? [sellerId] : idsWithRole('SUPERADMIN'));

// `audience` indica con qué rol activo se ve: customer (cualquiera), seller o admin.
// Un aviso sin leer con el mismo enlace se sustituye: diez mensajes seguidos son un solo aviso.
// Nunca lanza: un aviso fallido no debe estropear la venta o el mensaje que lo causó
export const notify = async (userIds, { audience, text, link }) => {
  try {
    await prisma.$transaction([
      prisma.notification.deleteMany({ where: { userId: { in: userIds }, link, readAt: null } }),
      prisma.notification.createMany({ data: userIds.map((userId) => ({ userId, audience, text, link })) }),
    ]);
  } catch (error) {
    logger.error('No se pudo crear la notificación:', error);
  }
};

const visibleTo = ({ id, role }) => ({
  userId: id,
  audience: {
    in: [
      'customer',
      ...(['VENDEDOR', 'ADMINISTRADOR', 'SUPERADMIN'].includes(role) ? ['seller'] : []),
      ...(['ADMINISTRADOR', 'SUPERADMIN'].includes(role) ? ['admin'] : []),
    ],
  },
});

export const listNotifications = async (user) => {
  const where = visibleTo(user);
  const [notifications, unread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, text: true, link: true, readAt: true, createdAt: true },
    }),
    prisma.notification.count({ where: { ...where, readAt: null } }),
  ]);
  return { notifications, unread };
};

export const markRead = (user, link) =>
  prisma.notification.updateMany({
    where: { ...visibleTo(user), readAt: null, ...(link && { link }) },
    data: { readAt: new Date() },
  });
