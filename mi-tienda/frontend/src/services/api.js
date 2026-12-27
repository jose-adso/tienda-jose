import axios from 'axios';
import { getApiUrl } from '../utils/apiConfig';

const api = axios.create({
  baseURL: getApiUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const saveTokens = ({ accessToken, refreshToken }) => {
  localStorage.setItem('token', accessToken);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
};

export const clearSession = () => {
  ['token', 'refreshToken', 'user'].forEach((key) => localStorage.removeItem(key));
};

// Varias peticiones pueden fallar a la vez: todas esperan la misma renovación
let refreshing = null;
const refreshAccessToken = () => {
  refreshing ??= axios
    .post(`${getApiUrl()}/auth/refresh-token`, { refreshToken: localStorage.getItem('refreshToken') })
    .then(({ data }) => saveTokens(data.data))
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

// Si el access token caducó, renovarlo una vez y repetir la petición
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const hadSession = Boolean(localStorage.getItem('token'));

    if (response?.status !== 401 || !hadSession || config.url === '/auth/login') {
      return Promise.reject(error);
    }

    if (!config.retried && localStorage.getItem('refreshToken')) {
      try {
        await refreshAccessToken();
        return api({ ...config, retried: true });
      } catch (refreshError) {
        // Un fallo de red o del servidor no significa que la sesión haya caducado
        if (refreshError.response?.status !== 401) return Promise.reject(error);
      }
    }

    clearSession();
    window.dispatchEvent(new Event('session-expired'));
    return Promise.reject(error);
  }
);

// Auth Service
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  refreshToken: (refreshToken) => api.post('/auth/refresh-token', { refreshToken }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  switchRole: (role) => api.post('/auth/switch-role', { role }),
};

// Product Service
export const productService = {
  getAll: (params, config = {}) => api.get('/products', { params, ...config }),
  getMine: (params) => api.get('/products/mine', { params }),
  getBySlug: (slug, config = {}) => api.get(`/products/slug/${slug}`, config),
  getById: (id, config = {}) => api.get(`/products/${id}`, config),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

// Category Service
export const categoryService = {
  getAll: (config = {}) => api.get('/categories', config),
  getBySlug: (slug, config = {}) => api.get(`/categories/slug/${slug}`, config),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

// Address Service (direcciones propias)
export const addressService = {
  getAll: () => api.get('/addresses'),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  delete: (id) => api.delete(`/addresses/${id}`),
};

// Order Service
export const orderService = {
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  cancel: (id) => api.patch(`/orders/${id}/cancel`),
  getAll: (params, config = {}) => api.get('/orders/all', { params, ...config }),
  getSales: (params, config = {}) => api.get('/orders/sales', { params, ...config }),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
};

// Chat Service. `side`: customer (lo que pregunto) o staff (lo que me preguntan)
export const chatService = {
  getAll: (side) => api.get('/chats', { params: { side } }),
  open: (data) => api.post('/chats', data),
  get: (id, side) => api.get(`/chats/${id}`, { params: { side } }),
  send: (id, side, body) => api.post(`/chats/${id}/messages`, { body }, { params: { side } }),
};

// Notification Service
export const notificationService = {
  getAll: () => api.get('/notifications'),
  markRead: () => api.patch('/notifications/read'),
};

// User Service (Admin)
export const userService = {
  getAll: (params, config = {}) => api.get('/users', { params, ...config }),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  updateRole: (id, role) => api.patch(`/users/${id}/role`, { role }),
};

// Stats Service (Admin)
export const statsService = {
  get: (days, config = {}) => api.get('/stats', { params: { days }, ...config }),
  getSellers: () => api.get('/stats/sellers'),
  getSeller: (id) => api.get(`/stats/sellers/${id}`),
  getSellerActivity: (id, params, config = {}) => api.get(`/stats/sellers/${id}/activity`, { params, ...config }),
  getSellerProducts: (id, params, config = {}) => api.get(`/stats/sellers/${id}/products`, { params, ...config }),
};

export default api;
