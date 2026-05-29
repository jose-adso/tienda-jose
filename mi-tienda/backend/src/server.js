import 'dotenv/config';
import app from './app.js';
import { logger } from './utils/logger.js';
import prisma from './config/db.js';
import bcrypt from 'bcryptjs';

const PORT = process.env.PORT || 3000;

// Inicializar base de datos
const initializeDatabase = async () => {
  try {
    logger.info('Inicializando base de datos...');

    // Push del schema a la base de datos
    await prisma.$connect();
    logger.info('Conexión a la base de datos establecida');

    // Opcional: crear datos iniciales
    const categoryCount = await prisma.category.count();

    if (categoryCount === 0) {
      logger.info('Creando categorías iniciales...');

      const categories = [
        {
          name: 'Hombre',
          slug: 'hombre',
          description: 'Productos para hombre',
        },
        {
          name: 'Mujer',
          slug: 'mujer',
          description: 'Productos para mujer',
        },
        {
          name: 'Accesorios',
          slug: 'accesorios',
          description: 'Accesorios y complementos',
        },
        {
          name: 'Calzado',
          slug: 'calzado',
          description: 'Calzado deportivo y casual',
        },
      ];

      for (const category of categories) {
        await prisma.category.create({
          data: category,
        });
      }

      logger.info('Categorías iniciales creadas');
    }

    // Crear usuario admin si no existe y las variables de entorno están definidas
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword) {
      const adminCount = await prisma.user.count({
        where: { role: 'ADMIN' },
      });

      if (adminCount === 0) {
        logger.info('Creando usuario administrador...');

        const hashedPassword = await bcrypt.hash(adminPassword, 12);

        await prisma.user.create({
          data: {
            email: adminEmail,
            password: hashedPassword,
            name: 'Jose Rojas',
            role: 'ADMIN',
          },
        });

        logger.info('Usuario administrador creado exitosamente');
      }
    }

    logger.info('Inicialización completada');
  } catch (error) {
    logger.error('Error durante la inicialización:', error);
    process.exit(1);
  }
};

// Iniciar servidor
const startServer = async () => {
  try {
    // Inicializar datos
    await initializeDatabase();

    // Iniciar servidor HTTP
    const server = app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Servidor ejecutándose en puerto ${PORT}`);
      logger.info(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`API disponible en: http://localhost:${PORT}/api`);
      logger.info(`API disponible en: http://0.0.0.0:${PORT}/api`);
      logger.info(`Health check: http://localhost:${PORT}/api/health`);
    });

    // Manejo de señales
    const gracefulShutdown = async (signal) => {
      logger.info(`${signal} recibida, cerrando servidor gracefully...`);

      server.close(async () => {
        logger.info('Servidor HTTP cerrado');

        await prisma.$disconnect();
        logger.info('Conexión a base de datos cerrada');

        process.exit(0);
      });

      // Forzar cierre después de 10 segundos
      setTimeout(() => {
        logger.error('Forzando cierre después de 10 segundos');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Manejo de errores no capturados
    process.on('uncaughtException', (error) => {
      logger.error('Error no capturado:', error);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Promesa rechazada no manejada:', reason);
    });
  } catch (error) {
    logger.error('Error iniciando servidor:', error);
    process.exit(1);
  }
};

startServer();
