import { createContext, useContext, useEffect, useState } from 'react';
import { authService, clearSession, saveTokens } from '../services/api';
import { ROLES } from '../utils/roles';

const AuthContext = createContext();

const loadUser = () => {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
};

const errorMessage = (error, fallback) => error.response?.data?.message || fallback;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadUser);

  const storeUser = (nextUser) => {
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const startSession = ({ user: nextUser, tokens }) => {
    if (tokens) saveTokens(tokens); // cambiar de rol conserva los actuales
    storeUser(nextUser);
  };

  const refreshUser = async () => {
    if (!localStorage.getItem('token')) return null;
    try {
      const { data } = await authService.getProfile();
      storeUser(data.data.user);
      return data.data.user;
    } catch (error) {
      console.error('Error al refrescar el perfil:', error);
      return null;
    }
  };

  // El rol pudo cambiar en el servidor desde la última visita
  useEffect(() => {
    refreshUser();
    const onExpired = () => setUser(null);
    window.addEventListener('session-expired', onExpired);
    return () => window.removeEventListener('session-expired', onExpired);
  }, []);

  // Ejecuta una petición que devuelve el usuario, y los tokens si son nuevos, y actualiza la sesión
  const authenticate = async (request, fallback) => {
    try {
      const { data } = await request;
      startSession(data.data);
      return { success: true, user: data.data.user };
    } catch (error) {
      return { success: false, error: errorMessage(error, fallback) };
    }
  };

  const login = (identifier, password) =>
    authenticate(authService.login({ identifier, password }), 'Error al iniciar sesión');

  const register = (userData) => authenticate(authService.register(userData), 'Error al registrarse');

  const switchRole = (role) => authenticate(authService.switchRole(role), 'Error al cambiar de rol');

  const loginWithTokens = (tokens) => {
    saveTokens(tokens);
    return refreshUser();
  };

  const updateProfile = async (changes) => {
    try {
      const { data } = await authService.updateProfile(changes);
      storeUser({ ...user, ...data.data.user });
      return { success: true };
    } catch (error) {
      return { success: false, error: errorMessage(error, 'Error al guardar el perfil') };
    }
  };

  const changePassword = async (passwords) => {
    try {
      const { data } = await authService.changePassword(passwords);
      saveTokens(data.data.tokens);
      return { success: true };
    } catch (error) {
      return { success: false, error: errorMessage(error, 'Error al cambiar la contraseña') };
    }
  };

  const logout = async () => {
    try {
      await authService.logout(localStorage.getItem('refreshToken'));
    } catch (error) {
      console.error('Error al hacer logout:', error);
    } finally {
      clearSession();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        loginWithTokens,
        register,
        logout,
        updateProfile,
        changePassword,
        switchRole,
        refreshUser,
        ROLES,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
