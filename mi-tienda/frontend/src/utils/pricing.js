// Mismas reglas que el backend (orderController.createOrder), que es quien fija el total real
export const FREE_SHIPPING_OVER = 1000;
const SHIPPING_COST = 99;
const TAX_RATE = 0.16;

export const getTotals = (subtotal) => {
  const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_COST;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
};

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export const formatPrice = (amount) => currency.format(amount);

export const getDiscount = ({ price, comparePrice }) =>
  comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;
