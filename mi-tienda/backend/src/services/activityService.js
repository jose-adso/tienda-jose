import prisma from '../config/db.js';
import { logger } from '../utils/logger.js';

// Novedades de cada vendedor. `type`: PUBLISHED, EDITED, DELETED, SALE, CANCELLED, SHIPPING o REPLY.
// Sin `userId`, son de la tienda. Nunca lanza: el registro no debe estropear la acción que cuenta
export const recordActivity = async (userId, type, text) => {
  try {
    await prisma.activity.create({ data: { userId, type, text } });
  } catch (error) {
    logger.error('No se pudo registrar la novedad:', error);
  }
};
