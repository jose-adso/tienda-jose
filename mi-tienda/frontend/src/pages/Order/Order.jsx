import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import AddressText from '../../components/address/AddressText';
import OrderSummary from '../../components/cart/OrderSummary';
import Button from '../../components/ui/Button';
import OrderStatusBadge from '../../components/ui/OrderStatusBadge';
import { orderService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { BANK_DETAILS, PAYMENT_METHODS, formatDate } from '../../utils/orders';
import { formatPrice } from '../../utils/pricing';

const Order = () => {
  const { id } = useParams();
  const justPlaced = useLocation().state?.justPlaced;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = () =>
    orderService
      .getById(id)
      .then(({ data }) => setOrder(data.data.order))
      .catch((err) => setError(err.response?.data?.message || 'No pudimos cargar el pedido.'));

  useEffect(() => {
    load();
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await orderService.cancel(id);
      toast.success('Pedido cancelado');
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos cancelar el pedido');
    }
    await load();
    setConfirmCancel(false);
    setCancelling(false);
  };

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-5 text-center px-4">
        <p>{error || 'Cargando pedido…'}</p>
        {error && <Button to="/profile?tab=orders">Ver mis pedidos</Button>}
      </div>
    );
  }

  // Con varios vendedores, cada producto puede ir por separado
  const isSplit = new Set(order.items.map((item) => item.status)).size > 1;
  const canCancel = order.status === 'PENDING' && order.items.every((item) => ['PENDING', 'CANCELLED'].includes(item.status));

  return (
    <div className="container-custom py-8 md:py-12">
      {justPlaced && order.status === 'PENDING' && (
        <p className="flex items-center gap-3 mb-8 p-4 border-l-4 !border-green-600 bg-dark-50 dark:bg-dark-900 font-semibold">
          <FiCheckCircle size={22} className="shrink-0" />
          Recibimos tu pedido. Puedes seguir su estado desde esta página.
        </p>
      )}
      <Link to="/profile?tab=orders" className="link">Mis pedidos</Link>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
        <h1 className="heading-2">Pedido del {formatDate(order.createdAt)}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="muted mt-1 mb-8 break-all">{order.orderNumber}</p>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10 items-start">
        <ul className="divide-y border-y">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-4">
              <img src={getImageUrl(item.product.images[0])} alt="" className="w-16 h-20 object-cover rounded-lg bg-dark-100 dark:bg-dark-800" />
              <div className="flex-1">
                <Link to={`/product/${item.product.slug}`} className="font-semibold hover:underline underline-offset-4">{item.product.name}</Link>
                <p className="muted">{item.quantity} × {formatPrice(item.price)}</p>
                {isSplit && <OrderStatusBadge status={item.status} />}
                <Link to={`/messages?product=${item.product.id}`} className="link block w-fit">Escribir al vendedor</Link>
              </div>
              <p className={`font-bold tabular-nums ${item.status === 'CANCELLED' && isSplit ? 'line-through muted' : ''}`}>{formatPrice(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>

        <div className="card p-6 space-y-6">
          <OrderSummary {...order} />
          <div>
            <h2 className="font-semibold mb-1">Envío</h2>
            <div className="muted"><AddressText address={order.shippingAddress} /></div>
          </div>
          <div>
            <h2 className="font-semibold mb-1">Pago</h2>
            <p className="muted">{PAYMENT_METHODS[order.paymentMethod] ?? order.paymentMethod}</p>
            {order.paymentMethod === 'bank_transfer' && order.status === 'PENDING' && <p className="mt-2 whitespace-pre-line">{BANK_DETAILS}</p>}
          </div>
          {canCancel &&
            (confirmCancel ? (
              <div className="space-y-3">
                <p className="font-semibold">¿Cancelar este pedido? No se puede deshacer.</p>
                <Button variant="danger" fullWidth isLoading={cancelling} onClick={handleCancel}>Sí, cancelar pedido</Button>
                <Button variant="outline" fullWidth onClick={() => setConfirmCancel(false)}>Conservar pedido</Button>
              </div>
            ) : (
              <Button variant="outline" fullWidth onClick={() => setConfirmCancel(true)}>Cancelar pedido</Button>
            ))}
        </div>
      </div>
    </div>
  );
};

export default Order;
