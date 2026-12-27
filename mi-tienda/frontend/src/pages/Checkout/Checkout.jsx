import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AddressFields from '../../components/address/AddressFields';
import AddressText from '../../components/address/AddressText';
import OrderSummary from '../../components/cart/OrderSummary';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { addressService, orderService, productService } from '../../services/api';
import { BANK_DETAILS, PAYMENT_METHODS } from '../../utils/orders';
import { formatPrice, getTotals } from '../../utils/pricing';

const availableMethods = Object.entries(PAYMENT_METHODS).filter(([id]) => id !== 'bank_transfer' || BANK_DETAILS);
const NEW_ADDRESS = 'new';
const optionClass =
  'card flex items-start gap-4 p-4 cursor-pointer has-[:checked]:border-dark-950 has-[:checked]:ring-1 has-[:checked]:ring-dark-950 dark:has-[:checked]:border-white dark:has-[:checked]:ring-white';

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart, syncItems } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const orderPlaced = useRef(false);

  const [addresses, setAddresses] = useState(null);
  const [selected, setSelected] = useState(NEW_ADDRESS);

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
    // Si no se pueden cargar, siempre queda escribir la dirección a mano
    addressService
      .getAll()
      .then(({ data }) => {
        setAddresses(data.data.addresses);
        setSelected(data.data.addresses.find((address) => address.isDefault)?.id ?? NEW_ADDRESS);
      })
      .catch(() => setAddresses([]));
  }, []);

  if (items.length === 0 && !orderPlaced.current) {
    return <Navigate to="/cart" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { addressId, paymentMethod, saveAddress, ...typedAddress } = Object.fromEntries(new FormData(e.currentTarget));
    const shippingAddress = addresses.find((address) => address.id === addressId) ?? typedAddress;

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
      if (saveAddress) {
        addressService.create(typedAddress).catch(() => toast.error('Tu pedido está hecho, pero no pudimos guardar la dirección.'));
      }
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
            {!addresses && <div className="skeleton h-28" role="status" aria-label="Cargando direcciones" />}
            {addresses?.length > 0 && (
              <div className="space-y-3 mb-5">
                {[...addresses, { id: NEW_ADDRESS }].map((address) => (
                  <label key={address.id} className={optionClass}>
                    <input type="radio" name="addressId" value={address.id} checked={selected === address.id} onChange={() => setSelected(address.id)} className="w-5 h-5 mt-0.5 accent-dark-950 dark:accent-white" />
                    <span>
                      {address.id === NEW_ADDRESS ? <span className="font-semibold">Enviar a otra dirección</span> : <AddressText address={address} />}
                      {address.isDefault && <span className="block text-sm muted">Predeterminada</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {addresses && selected === NEW_ADDRESS && (
              <>
                <AddressFields defaults={{ name: user.name }} />
                <label className="flex items-center gap-3 mt-4 min-h-[44px] cursor-pointer">
                  <input type="checkbox" name="saveAddress" defaultChecked={addresses.length === 0} className="w-5 h-5 accent-dark-950 dark:accent-white" />
                  Guardar en mis direcciones
                </label>
              </>
            )}
          </fieldset>

          <fieldset>
            <legend className="heading-3 mb-5">¿Cómo quieres pagar?</legend>
            <div className="space-y-3">
              {availableMethods.map(([id, label], index) => (
                <label key={id} className={optionClass}>
                  <input type="radio" name="paymentMethod" value={id} defaultChecked={index === 0} className="w-5 h-5 accent-dark-950 dark:accent-white" />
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
          <Button type="submit" fullWidth size="lg" className="mt-6" isLoading={loading} disabled={!addresses}>Confirmar pedido</Button>
        </section>
      </form>
    </div>
  );
};

export default Checkout;
