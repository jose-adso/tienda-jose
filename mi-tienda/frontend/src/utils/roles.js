export const ROLES = ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'USUARIO', 'CLIENTE'];

export const roleLabels = {
  SUPERADMIN: 'Super Administrador',
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor',
  USUARIO: 'Usuario',
  CLIENTE: 'Cliente',
};

export const isAdminRole = (role) =>
  role === 'SUPERADMIN' || role === 'ADMINISTRADOR';

export const getRoleLabel = (role) =>
  roleLabels[role] || roleLabels.CLIENTE;
