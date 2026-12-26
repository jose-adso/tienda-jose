import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import OrderStatusBadge from '../../components/ui/OrderStatusBadge';
import { orderService } from '../../services/api';
import { ORDER_STATUS, PAYMENT_METHODS, formatDate } from '../../utils/orders';
import { formatPrice } from '../../utils/pricing';

const AdminOrders = () => {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  const load = async () => {
    try {
      const response = await orderService.getAll({ page, status: status || undefined });
      setData(response.data.data);
      setError(false);
    } catch (err) {
      console.error('Error cargando pedidos:', err);
      setError(true);
    }
  };

  useEffect(() => {
    load();
  }, [page, status]);

  const handleStatusChange = async (order, nextStatus) => {
    if (nextStatus === 'CANCELLED' && !window.confirm('¿Cancelar este pedido? El stock se devolverá y no se podrá reactivar.')) return;
    try {
      await orderService.updateStatus(order.id, nextStatus);
      toast.success(`Pedido: ${ORDER_STATUS[nextStatus].label.toLowerCase()}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo actualizar el pedido');
    }
    load();
  };

  const countOf = (key) => data?.stats.find((stat) => stat.status === key)?._count ?? 0;
  const filters = [['', 'Todos', data?.stats.reduce((sum, stat) => sum + stat._count, 0) ?? 0], ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [key, label, countOf(key)])];

  return (
    <>
      <h1 className="heading-2 mb-6">Pedidos</h1>
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrar por estado">
        {filters.map(([key, label, count]) => (
          <Button
            key={label}
            size="sm"
            variant={status === key ? 'primary' : 'secondary'}
            aria-pressed={status === key}
            onClick={() => {
              setStatus(key);
              setPage(1);
            }}
          >
            {label} <span className="tabular-nums">{count}</span>
          </Button>
        ))}
      </div>

      {error && (
        <div className="card p-8 text-center">
          <p className="mb-4">No pudimos cargar los pedidos.</p>
          <Button onClick={load}>Reintentar</Button>
        </div>
      )}
      {!data && !error && <p className="muted">Cargando…</p>}
      {data && !error && data.orders.length === 0 && <p className="card p-8 text-center muted">No hay pedidos en este estado.</p>}

      {!error && (
        <ul className="space-y-4">
          {data?.orders.map((order) => {
            const { firstName, lastName, address, city, state, zipCode, phone } = order.shippingAddress;
            return (
              <li key={order.id} className="card p-5 grid gap-5 lg:grid-cols-[1.2fr_1.2fr_1fr_190px]">
                <div className="min-w-0">
                  <OrderStatusBadge status={order.status} />
                  <p className="font-semibold mt-2">{order.user.name}</p>
                  <p className="text-sm muted break-all">{order.user.email}</p>
                  <p className="text-sm muted break-all">{formatDate(order.createdAt)}, {order.orderNumber}</p>
                </div>
                <ul className="text-sm space-y-1">
                  {order.items.map((item) => (
                    <li key={item.id}>{item.quantity} × {item.product.name}</li>
                  ))}
                </ul>
                <p className="text-sm muted">
                  {firstName} {lastName}<br />
                  {address}<br />
                  {city}, {state} {zipCode}<br />
                  Tel. {phone}
                </p>
                <div className="space-y-3">
                  <div>
                    <p className="text-lg font-bold tabular-nums">{formatPrice(order.total)}</p>
                    <p className="text-sm muted">{PAYMENT_METHODS[order.paymentMethod] ?? order.paymentMethod}</p>
                  </div>
                  {order.status !== 'CANCELLED' && (
                    <select aria-label={`Estado del pedido ${order.orderNumber}`} className="input" value={order.status} onChange={(e) => handleStatusChange(order, e.target.value)}>
                      {Object.entries(ORDER_STATUS).map(([key, { label }]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data?.pagination.totalPages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-center gap-4 mt-8">
          <Button variant="outline" onClick={() => setPage(page - 1)} disabled={!data.pagination.hasPrevPage}>Anterior</Button>
          <span className="tabular-nums">Página {page} de {data.pagination.totalPages}</span>
          <Button variant="outline" onClick={() => setPage(page + 1)} disabled={!data.pagination.hasNextPage}>Siguiente</Button>
        </nav>
      )}
    </>
  );
};

export default AdminOrders;
