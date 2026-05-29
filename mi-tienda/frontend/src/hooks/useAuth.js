'use client';

import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export const useAuthActions = () => {
  const { login, register, logout, isAuthenticated, user, loading } = useAuth();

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

  return {
    isAuthenticated,
    user,
    loading,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
  };
};
