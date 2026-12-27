// Mismas reglas que el backend (orderController.createOrder), que es quien fija el total real
export const FREE_SHIPPING_OVER = 200000;
const SHIPPING_COST = 15000;
const TAX_RATE = 0.19;

export const getTotals = (subtotal) => {
  const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_COST;
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
};

const currency = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export const formatPrice = (amount) => currency.format(amount);

export const getDiscount = ({ price, comparePrice }) =>
  comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;
