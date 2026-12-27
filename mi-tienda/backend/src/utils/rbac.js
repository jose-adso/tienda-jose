import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';
import { logger } from './logger.js';

const DEFAULT_COMPANY_SLUG = 'tienda-demo';
const DEFAULT_COMPANY_NAME = 'Tienda Demo';
const DEFAULT_ADMIN_NAME = 'joserojas';

const normalizeRoleName = (value) => value?.toUpperCase().replace(/-/g, '_');
const normalizeRoleSlug = (value) => value?.toLowerCase().replace(/_/g, '-');

export const ensureDefaultRBAC = async ({ adminEmail, adminPassword, adminName = process.env.ADMIN_NAME || DEFAULT_ADMIN_NAME } = {}) => {
  try {
    const company = await prisma.company.upsert({
      where: { slug: DEFAULT_COMPANY_SLUG },
      update: {
        name: DEFAULT_COMPANY_NAME,
        isActive: true,
      },
      create: {
        name: DEFAULT_COMPANY_NAME,
        slug: DEFAULT_COMPANY_SLUG,
        description: 'Empresa principal del sistema',
      },
    });

    const permissions = [
      { key: 'users.read', description: 'Ver usuarios' },
      { key: 'users.write', description: 'Gestionar usuarios' },
      { key: 'users.delete', description: 'Eliminar usuarios' },
      { key: 'roles.read', description: 'Ver roles' },
      { key: 'roles.write', description: 'Gestionar roles' },
      { key: 'products.read', description: 'Ver productos' },
      { key: 'products.write', description: 'Gestionar productos' },
      { key: 'categories.read', description: 'Ver categorías' },
      { key: 'categories.write', description: 'Gestionar categorías' },
      { key: 'orders.read', description: 'Ver pedidos' },
      { key: 'orders.write', description: 'Gestionar pedidos' },
      { key: 'companies.read', description: 'Ver empresas' },
      { key: 'companies.write', description: 'Gestionar empresas' },
      { key: 'company_members.read', description: 'Ver miembros de empresa' },
      { key: 'company_members.write', description: 'Gestionar miembros de empresa' },
    ];

    const createdPermissions = [];
    for (const permission of permissions) {
      const createdPermission = await prisma.permission.upsert({
        where: { key: permission.key },
        update: { description: permission.description },
        create: permission,
      });
      createdPermissions.push(createdPermission);
    }

    const roleDefinitions = [
      {
        name: 'SUPERADMIN',
        slug: 'superadmin',
        description: 'Acceso total al sistema',
        isSystem: true,
        permissions: createdPermissions.map((permission) => permission.key),
      },
      {
        name: 'ADMINISTRADOR',
        slug: 'administrador',
        description: 'Administrador de empresa',
        isSystem: true,
        permissions: createdPermissions.filter((permission) => !['companies.write', 'company_members.write'].includes(permission.key)).map((permission) => permission.key),
      },
      {
        name: 'VENDEDOR',
        slug: 'vendedor',
        description: 'Responsable operativo de ventas',
        isSystem: false,
        permissions: ['products.read', 'products.write', 'categories.read', 'orders.read', 'orders.write', 'company_members.read'],
      },
      {
        name: 'USUARIO',
        slug: 'usuario',
        description: 'Usuario estándar',
        isSystem: false,
        permissions: ['products.read', 'categories.read', 'orders.read'],
      },
      {
        name: 'CLIENTE',
        slug: 'cliente',
        description: 'Cliente de la tienda',
        isSystem: false,
        permissions: ['products.read', 'categories.read', 'orders.read'],
      },
    ];

    for (const roleDefinition of roleDefinitions) {
      const role = await prisma.role.upsert({
        where: {
          companyId_slug: {
            companyId: company.id,
            slug: roleDefinition.slug,
          },
        },
        update: {
          name: roleDefinition.name,
          description: roleDefinition.description,
          isSystem: roleDefinition.isSystem,
        },
        create: {
          companyId: company.id,
          name: roleDefinition.name,
          slug: roleDefinition.slug,
          description: roleDefinition.description,
          isSystem: roleDefinition.isSystem,
        },
      });

      for (const permissionKey of roleDefinition.permissions) {
        const permission = createdPermissions.find((item) => item.key === permissionKey);
        if (permission) {
          await prisma.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: role.id,
                permissionId: permission.id,
              },
            },
            update: {},
            create: {
              roleId: role.id,
              permissionId: permission.id,
            },
          });
        }
      }
    }

    if (adminEmail && adminPassword) {
      // El login busca en minúsculas: guardarlo de otra forma dejaría fuera al administrador
      const email = adminEmail.trim().toLowerCase();
      let adminUser = await prisma.user.findUnique({ where: { email } });

      if (!adminUser) {
        const hashedPassword = await bcrypt.hash(adminPassword, 12);
        adminUser = await prisma.user.create({
          data: {
            email,
            password: hashedPassword,
            name: adminName || DEFAULT_ADMIN_NAME,
            role: 'SUPERADMIN',
          },
        });
      } else {
        await prisma.user.update({
          where: { id: adminUser.id },
          data: {
            name: adminName || adminUser.name || DEFAULT_ADMIN_NAME,
            role: 'SUPERADMIN',
          },
        });
      }

      const superAdminRole = await prisma.role.findFirst({
        where: {
          companyId: company.id,
          slug: 'superadmin',
        },
      });

      if (superAdminRole) {
        await prisma.companyMember.upsert({
          where: {
            companyId_userId: {
              companyId: company.id,
              userId: adminUser.id,
            },
          },
          update: {
            roleId: superAdminRole.id,
            isActive: true,
          },
          create: {
            companyId: company.id,
            userId: adminUser.id,
            roleId: superAdminRole.id,
          },
        });

        await prisma.user.update({
          where: { id: adminUser.id },
          data: { role: 'SUPERADMIN' },
        });
      }
    }

    logger.info('RBAC base inicializada correctamente');
  } catch (error) {
    logger.error('Error inicializando RBAC:', error);
    throw error;
  }
};

export const ensureUserMembership = async (userId, roleName = 'USUARIO') => {
  try {
    const company = await prisma.company.findUnique({
      where: { slug: DEFAULT_COMPANY_SLUG },
    });

    if (!company) {
      return;
    }

    const roleSlug = normalizeRoleSlug(roleName);
    const role = await prisma.role.findFirst({
      where: {
        companyId: company.id,
        OR: [{ slug: roleSlug }, { name: normalizeRoleName(roleName) }],
      },
    });

    if (!role) {
      return;
    }

    await prisma.companyMember.upsert({
      where: {
        companyId_userId: {
          companyId: company.id,
          userId,
        },
      },
      update: {
        roleId: role.id,
        isActive: true,
      },
      create: {
        companyId: company.id,
        userId,
        roleId: role.id,
      },
    });

    await prisma.user.update({
      where: { id: userId },
      data: { role: role.name },
    });
  } catch (error) {
    logger.error('Error asignando membresía de empresa:', error);
  }
};
