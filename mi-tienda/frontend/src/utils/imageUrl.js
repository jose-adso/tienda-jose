/**
 * Construye una URL completa para una imagen
 * @param {string} imagePath - Ruta de la imagen (/uploads/... o URL completa)
 * @returns {string} URL completa con protocolo y host
 */
import { getApiBaseUrl } from './apiConfig';

export const getImageUrl = (imagePath) => {
  if (!imagePath) {
    return '/placeholder.jpg';
  }

  // Si ya es una URL completa (comienza con http), devolverla tal cual
  if (imagePath.startsWith('http')) {
    return imagePath;
  }

  const apiUrl = getApiBaseUrl();

  if (apiUrl) {
    const path = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
    return `${apiUrl}${path}`;
  }

  return imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
};
