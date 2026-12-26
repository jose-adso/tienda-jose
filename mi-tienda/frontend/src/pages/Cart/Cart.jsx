import { FiTrash2 } from 'react-icons/fi';
import CartLine from '../../components/cart/CartLine';
import OrderSummary from '../../components/cart/OrderSummary';
import Button from '../../components/ui/Button';
import { useCart } from '../../context/CartContext';
import { getTotals } from '../../utils/pricing';

const Cart = () => {
  const { items, total, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <h1 className="heading-2 mb-3">Tu carrito está vacío</h1>
        <p className="muted mb-6">Agrega productos y los verás aquí, aunque cierres la página.</p>
        <Button to="/shop">Ver productos</Button>
      </div>
    );
  }

  return (
    <div className="container-custom py-8 md:py-12">
      <div className="flex items-end justify-between gap-4 mb-4">
        <h1 className="heading-2">Carrito</h1>
        <button type="button" onClick={clearCart} className="inline-flex items-center gap-2 min-h-[44px] muted hover:text-red-600">
          <FiTrash2 size={16} />
          Vaciar
        </button>
      </div>
      <div className="grid lg:grid-cols-[1fr_360px] gap-10 items-start">
        <ul className="divide-y border-y">
          {items.map((item) => (
            <CartLine key={item.id} item={item} />
          ))}
        </ul>
        <section className="card p-6 lg:sticky lg:top-24" aria-labelledby="resumen">
          <h2 id="resumen" className="heading-3 mb-5">Resumen</h2>
          <OrderSummary {...getTotals(total)} showShippingHint />
          <Button to="/checkout" fullWidth size="lg" className="mt-6">Finalizar compra</Button>
          <Button to="/shop" variant="outline" fullWidth className="mt-3">Seguir comprando</Button>
        </section>
      </div>
    </div>
  );
};

export default Cart;
