import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiChevronDown } from 'react-icons/fi';
import toast from 'react-hot-toast';
import AddressText from '../../components/address/AddressText';
import { LoadError, PageHeader, Pagination, SearchBox, Th } from '../../components/admin/AdminUI';
import Button from '../../components/ui/Button';
import OrderStatusBadge from '../../components/ui/OrderStatusBadge';
import { orderService } from '../../services/api';
import { ORDER_STATUS, PAYMENT_METHODS, formatDate } from '../../utils/orders';
import { formatPrice } from '../../utils/pricing';

const AdminOrders = () => {
  // El estado va en la URL para poder enlazarlo desde el resumen
  const [searchParams, setSearchParams] = useSearchParams();
  const status = ORDER_STATUS[searchParams.get('status')] ? searchParams.get('status') : '';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = async (signal) => {
    try {
      const response = await orderService.getAll({ page, status: status || undefined, search: search || undefined }, { signal });
      setData(response.data.data);
      setError(false);
    } catch (err) {
      if (err.name !== 'CanceledError') setError(true);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [page, status, search]);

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
  const filters = [
    ['', 'Todos', data?.stats.reduce((sum, stat) => sum + stat._count, 0) ?? 0],
    ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [key, label, countOf(key)]),
  ];

  return (
    <>
      <PageHeader title="Pedidos">
        <SearchBox
          label="Cliente, email o número"
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </PageHeader>

      <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filtrar por estado">
        {filters.map(([key, label, count]) => (
          <Button
            key={label}
            size="sm"
            variant={status === key ? 'primary' : 'outline'}
            aria-pressed={status === key}
            onClick={() => {
              setSearchParams(key ? { status: key } : {});
              setPage(1);
            }}
          >
            {label} <span className="tabular-nums font-normal">{count}</span>
          </Button>
        ))}
      </div>

      {error && <LoadError onRetry={() => load()} />}
      {!data && !error && <div className="skeleton h-96" role="status" aria-label="Cargando pedidos" />}
      {data && !error && data.orders.length === 0 && <p className="card p-10 text-center muted">Ningún pedido coincide con estos filtros.</p>}

      {data && !error && data.orders.length > 0 && (
        <div className="card overflow-hidden">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-dark-50 dark:bg-dark-950 border-b">
                <tr>
                  <Th>Cliente</Th>
                  <Th>Fecha</Th>
                  <Th className="!text-right">Total</Th>
                  <Th>Estado</Th>
                  <Th><span className="sr-only">Detalle</span></Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.orders.map((order) => {
                  const isOpen = openId === order.id;
                  return (
                    <Fragment key={order.id}>
                      <tr>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{order.user.name}</p>
                          <p className="text-sm muted">{order.user.email}</p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatDate(order.createdAt)}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatPrice(order.total)}</td>
                        <td className="px-4 py-3">
                          {order.status === 'CANCELLED' ? (
                            <OrderStatusBadge status={order.status} />
                          ) : (
                            <div className="flex items-center gap-2.5">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${ORDER_STATUS[order.status]?.dot}`} aria-hidden />
                              <select aria-label={`Estado del pedido ${order.orderNumber}`} className="input !w-44" value={order.status} onChange={(e) => handleStatusChange(order, e.target.value)}>
                                {Object.entries(ORDER_STATUS).map(([key, { label }]) => (
                                  <option key={key} value={key}>{label}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-3 text-right">
                          <button type="button" className="btn-icon" aria-expanded={isOpen} aria-label={`Detalle del pedido ${order.orderNumber}`} onClick={() => setOpenId(isOpen ? null : order.id)}>
                            <FiChevronDown size={18} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-dark-50 dark:bg-dark-950">
                          <td colSpan={5} className="px-4 py-5">
                            <div className="grid grid-cols-3 gap-6 text-sm">
                              <div>
                                <h2 className="font-semibold mb-1">Productos</h2>
                                <ul className="space-y-1">
                                  {order.items.map((item) => (
                                    <li key={item.id}>{item.quantity} × {item.product.name}, {formatPrice(item.price)}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <h2 className="font-semibold mb-1">Envío</h2>
                                <AddressText address={order.shippingAddress} />
                              </div>
                              <div>
                                <h2 className="font-semibold mb-1">Pago</h2>
                                <p>{PAYMENT_METHODS[order.paymentMethod] ?? order.paymentMethod}</p>
                                <p className="muted mt-2 break-all">{order.orderNumber}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </div>
      )}
    </>
  );
};

export default AdminOrders;
