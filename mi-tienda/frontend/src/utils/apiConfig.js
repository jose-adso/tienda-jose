export const getApiBaseUrl = () => {
  if (import.meta.env.DEV) {
    return '';
  }

  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!apiUrl) {
    return '';
  }

  return apiUrl.replace(/\/$/, '');
};

export const getApiUrl = () => {
  const baseUrl = getApiBaseUrl();
  return baseUrl ? `${baseUrl}/api` : '/api';
};
