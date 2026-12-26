export const ORDER_STATUS = {
  PENDING: { label: 'Pendiente', className: 'bg-accent-100 text-accent-800 dark:bg-accent-900 dark:text-accent-200' },
  PROCESSING: { label: 'En preparación', className: 'bg-dark-100 text-dark-800 dark:bg-dark-800 dark:text-dark-100' },
  SHIPPED: { label: 'Enviado', className: 'bg-dark-100 text-dark-800 dark:bg-dark-800 dark:text-dark-100' },
  DELIVERED: { label: 'Entregado', className: 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200' },
  CANCELLED: { label: 'Cancelado', className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' },
};

// La transferencia solo se ofrece si la tienda configuró sus datos bancarios
export const BANK_DETAILS = import.meta.env.VITE_BANK_DETAILS?.trim();

export const PAYMENT_METHODS = {
  cash_on_delivery: 'Pago al recibir',
  bank_transfer: 'Transferencia bancaria',
};

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
