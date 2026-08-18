'use client';

import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { ROLES, roleLabels } from '../utils/roles';
import toast from 'react-hot-toast';

export const useAuthActions = () => {
  const { login, register, logout, switchRole, isAuthenticated, user, loading } = useAuth();

  const handleLogin = useCallback(
    async (email, password) => {
      const result = await login(email, password);
      if (result.success) {
        toast.success('¡Bienvenido de vuelta!');
        return { success: true };
      } else {
        toast.error(result.error);
        return { success: false, error: result.error };
      }
    },
    [login]
  );

  const handleRegister = useCallback(
    async (userData) => {
      const result = await register(userData);
      if (result.success) {
        toast.success('¡Cuenta creada exitosamente!');
        return { success: true };
      } else {
        toast.error(result.error);
        return { success: false, error: result.error };
      }
    },
    [register]
  );

  const handleLogout = useCallback(() => {
    logout();
    toast.success('Sesión cerrada exitosamente');
  }, [logout]);

  const handleChangeRole = useCallback(
    async (role) => {
      const result = await switchRole(role);
      if (result.success) {
        toast.success(
          `Rol cambiado a ${roleLabels[role] || role}`,
          { duration: 2000 }
        );
        return { success: true };
      } else {
        toast.error(result.error);
        return { success: false, error: result.error };
      }
    },
    [switchRole]
  );

  return {
    isAuthenticated,
    user,
    loading,
    ROLES,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    switchRole: handleChangeRole,
  };
};
