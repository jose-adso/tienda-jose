// SQLite no admite `mode: 'insensitive'` (su LIKE ya ignora mayúsculas); PostgreSQL sí lo necesita.
const insensitive = process.env.DATABASE_URL?.startsWith('postgres') ? { mode: 'insensitive' } : {};

export const contains = (text) => ({ contains: String(text), ...insensitive });

export const getPagination = (query, defaultLimit) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

export const paginationMeta = ({ page, limit }, total) => {
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
};

const parseJson = (value, fallback) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

// Las imágenes y direcciones se guardan como JSON en columnas de texto
export const formatProduct = (product) => ({ ...product, images: parseJson(product.images, []) });

export const formatOrder = (order) => ({
  ...order,
  shippingAddress: parseJson(order.shippingAddress, {}),
  billingAddress: parseJson(order.billingAddress, {}),
  ...(order.items && {
    items: order.items.map((item) => (item.product ? { ...item, product: formatProduct(item.product) } : item)),
  }),
});
