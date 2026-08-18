'use client';

import { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import api from '../services/api';
import { ROLES } from '../utils/roles';

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_START':
    case 'REGISTER_START':
      return { ...state, loading: true, error: null };
    case 'LOGIN_SUCCESS':
    case 'REGISTER_SUCCESS':
      return {
        ...state,
        loading: false,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        error: null,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
      };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    case 'SWITCH_ROLE':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        error: null,
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: null,
    isAuthenticated: false,
    loading: true,
    error: null,
  });

  // Configurar axios defaults
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    dispatch({ type: 'SET_LOADING', payload: false });
  }, []);

  // Cargar usuario desde localStorage y refrescarlo del servidor
  useEffect(() => {
    const loadUser = async () => {
      const userData = localStorage.getItem('user');
      const token = localStorage.getItem('token');

      if (userData && token) {
        try {
          const cachedUser = JSON.parse(userData);
          dispatch({ type: 'LOGIN_SUCCESS', payload: { user: cachedUser, token } });

          // Refrescar el usuario del servidor para tener el rol y permisos actualizados
          try {
            const response = await api.get('/auth/profile');
            if (response.data.success) {
              const user = response.data.data.user;
              localStorage.setItem('user', JSON.stringify(user));
              dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
            }
          } catch (refreshError) {
            console.error('Error al refrescar perfil:', refreshError);
          }
        } catch (error) {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
          delete api.defaults.headers.common['Authorization'];
          dispatch({ type: 'LOGOUT' });
        }
      }

      dispatch({ type: 'SET_LOADING', payload: false });
    };

    loadUser();
  }, []);

  const updateUser = (userData) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
    localStorage.setItem('user', JSON.stringify({ ...state.user, ...userData }));
  };

  const switchRole = async (role) => {
    try {
      dispatch({ type: 'SET_ERROR', payload: null });

      const response = await api.post('/auth/switch-role', { role });

      const { user, tokens } = response.data.data;

      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', tokens.accessToken);
      if (tokens.refreshToken) {
        localStorage.setItem('refreshToken', tokens.refreshToken);
      }
      axios.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;
      api.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;

      dispatch({
        type: 'SWITCH_ROLE',
        payload: { user, token: tokens.accessToken },
      });

      return { success: true, user };
    } catch (error) {
      const message = error.response?.data?.message || 'Error al cambiar de rol';
      dispatch({ type: 'SET_ERROR', payload: message });
      return { success: false, error: message };
    }
  };

  const refreshUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const response = await api.get('/auth/profile');
      if (response.data.success) {
        const user = response.data.data.user;
        localStorage.setItem('user', JSON.stringify(user));
        dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
        return user;
      }
    } catch (error) {
      console.error('Error al refrescar el perfil:', error);
    }
    return null;
  };

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  const login = async (identifier, password) => {
    try {
      dispatch({ type: 'LOGIN_START' });

      const credentials = {
        identifier,
        email: identifier,
        password,
      };

      const response = await api.post('/auth/login', credentials);

      const { user, tokens } = response.data.data;

      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', tokens.accessToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;
      api.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;

      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { user, token: tokens.accessToken },
      });

      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || 'Error al iniciar sesión';
      dispatch({ type: 'SET_ERROR', payload: message });
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      dispatch({ type: 'REGISTER_START' });

      const response = await api.post('/auth/register', userData);

      const { user, tokens } = response.data.data;

      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', tokens.accessToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;
      api.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;

      dispatch({
        type: 'REGISTER_SUCCESS',
        payload: { user, token: tokens.accessToken },
      });

      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || 'Error al registrarse';
      dispatch({ type: 'SET_ERROR', payload: message });
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (error) {
      console.error('Error al hacer logout:', error);
    } finally {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      delete axios.defaults.headers.common['Authorization'];
      delete api.defaults.headers.common['Authorization'];
      dispatch({ type: 'LOGOUT' });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        updateUser,
        switchRole,
        refreshUser,
        clearError,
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
