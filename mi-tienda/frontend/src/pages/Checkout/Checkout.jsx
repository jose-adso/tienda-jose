import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import OrderSummary from '../../components/cart/OrderSummary';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { orderService, productService } from '../../services/api';
import { BANK_DETAILS, PAYMENT_METHODS } from '../../utils/orders';
import { formatPrice, getTotals } from '../../utils/pricing';

const availableMethods = Object.entries(PAYMENT_METHODS).filter(([id]) => id !== 'bank_transfer' || BANK_DETAILS);

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart, syncItems } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const orderPlaced = useRef(false);

  const [firstName, ...lastName] = user.name.split(' ');

  // El carrito puede llevar días guardado: usar precio y stock actuales antes de confirmar
  const syncCart = async () => {
    try {
      const products = await Promise.all(
        items.map((item) =>
          productService
            .getById(item.id)
            .then(({ data }) => data.data.product)
            .catch((error) => {
              if (error.response?.status === 404) return null;
              throw error;
            })
        )
      );
      return syncItems(products);
    } catch (error) {
      console.error('No se pudo actualizar el carrito:', error);
      return false;
    }
  };

  const warnChanged = () => toast('Actualizamos tu carrito: cambió el precio o la disponibilidad de algún producto. Revisa el total.');

  useEffect(() => {
    syncCart().then((changed) => changed && warnChanged());
  }, []);

  if (items.length === 0 && !orderPlaced.current) {
    return <Navigate to="/cart" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { paymentMethod, ...shippingAddress } = Object.fromEntries(new FormData(e.currentTarget));

    setLoading(true);
    try {
      if (await syncCart()) {
        warnChanged();
        return;
      }
      const { data } = await orderService.create({
        items: items.map((item) => ({ productId: item.id, quantity: item.quantity })),
        shippingAddress,
        paymentMethod,
      });
      orderPlaced.current = true;
      navigate(`/orders/${data.data.order.id}`, { replace: true, state: { justPlaced: true } });
      clearCart();
    } catch (error) {
      toast.error(error.response?.data?.message || 'No pudimos registrar el pedido. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-custom py-8 md:py-12">
      <h1 className="heading-2 mb-8">Finalizar compra</h1>
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-[1fr_380px] gap-10 items-start">
        <div className="space-y-10">
          <fieldset>
            <legend className="heading-3 mb-5">¿A dónde lo enviamos?</legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Nombre" name="firstName" defaultValue={firstName} autoComplete="given-name" maxLength={200} required />
              <Input label="Apellido" name="lastName" defaultValue={lastName.join(' ')} autoComplete="family-name" maxLength={200} required />
              <Input label="Dirección" name="address" autoComplete="street-address" maxLength={200} wrapperClassName="sm:col-span-2" required />
              <Input label="Ciudad" name="city" autoComplete="address-level2" maxLength={200} required />
              <Input label="Estado" name="state" autoComplete="address-level1" maxLength={200} required />
              <Input label="Código postal" name="zipCode" autoComplete="postal-code" inputMode="numeric" maxLength={12} required />
              <Input label="País" name="country" defaultValue="México" autoComplete="country-name" maxLength={200} required />
              <Input label="Teléfono" name="phone" type="tel" autoComplete="tel" pattern="[0-9+\(\)\s\-]{8,20}" title="Entre 8 y 20 dígitos" wrapperClassName="sm:col-span-2" required />
            </div>
          </fieldset>

          <fieldset>
            <legend className="heading-3 mb-5">¿Cómo quieres pagar?</legend>
            <div className="space-y-3">
              {availableMethods.map(([id, label], index) => (
                <label key={id} className="card flex items-center gap-4 p-4 cursor-pointer has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 dark:has-[:checked]:bg-primary-950">
                  <input type="radio" name="paymentMethod" value={id} defaultChecked={index === 0} className="w-5 h-5 accent-primary-600" />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-sm muted">
                      {id === 'cash_on_delivery' ? 'Pagas en el momento de la entrega.' : 'Verás los datos de la cuenta al confirmar el pedido.'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <section className="card p-6 lg:sticky lg:top-24" aria-labelledby="pedido">
          <h2 id="pedido" className="heading-3 mb-4">Tu pedido</h2>
          <ul className="space-y-2 pb-4 mb-4 border-b">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4">
                <span>{item.name} <span className="muted">× {item.quantity}</span></span>
                <span className="tabular-nums">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <OrderSummary {...getTotals(total)} />
          <Button type="submit" fullWidth size="lg" className="mt-6" isLoading={loading}>Confirmar pedido</Button>
        </section>
      </form>
    </div>
  );
};

export default Checkout;
