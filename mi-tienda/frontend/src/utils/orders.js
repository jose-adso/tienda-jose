export const ORDER_STATUS = {
  PENDING: { label: 'Pendiente', dot: 'bg-accent-400' },
  PROCESSING: { label: 'En preparación', dot: 'bg-primary-300' },
  SHIPPED: { label: 'Enviado', dot: 'bg-primary-600 dark:bg-primary-400' },
  OUT_FOR_DELIVERY: { label: 'En reparto', dot: 'bg-teal-500' },
  DELIVERED: { label: 'Entregado', dot: 'bg-green-600' },
  CANCELLED: { label: 'Cancelado', dot: 'bg-red-600' },
};

// La transferencia solo se ofrece si la tienda configuró sus datos bancarios
export const BANK_DETAILS = import.meta.env.VITE_BANK_DETAILS?.trim();

export const PAYMENT_METHODS = {
  cash_on_delivery: 'Pago al recibir',
  bank_transfer: 'Transferencia bancaria',
};

export const formatDateTime = (date) =>
  new Date(date).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
