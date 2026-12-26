import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { FiX } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../utils/pricing';
import Button from '../ui/Button';
import CartLine from './CartLine';

const CartDrawer = ({ isOpen, onClose }) => {
  const { items, total, itemCount } = useCart();

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="transition-opacity duration-200"
          enterFrom="opacity-0"
          leave="transition-opacity duration-200"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-dark-950/50" />
        </Transition.Child>

        <Transition.Child
          as={Fragment}
          enter="transition-transform duration-300 ease-out"
          enterFrom="translate-x-full"
          leave="transition-transform duration-200 ease-in"
          leaveTo="translate-x-full"
        >
          <Dialog.Panel className="fixed inset-y-0 right-0 w-full max-w-md flex flex-col bg-white dark:bg-dark-950">
            <div className="flex items-center justify-between pl-6 pr-3 h-16 border-b">
              <Dialog.Title className="heading-3">Tu carrito{itemCount > 0 && ` (${itemCount})`}</Dialog.Title>
              <button type="button" onClick={onClose} className="btn-icon" aria-label="Cerrar carrito">
                <FiX size={22} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-5 p-6 text-center">
                <p className="muted">Todavía no has agregado nada.</p>
                <Button to="/shop" onClick={onClose}>Ver productos</Button>
              </div>
            ) : (
              <>
                <ul className="flex-1 overflow-y-auto px-6 divide-y">
                  {items.map((item) => (
                    <CartLine key={item.id} item={item} />
                  ))}
                </ul>
                <div className="border-t p-6 space-y-4">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPrice(total)}</span>
                  </div>
                  <p className="text-sm muted">IVA y envío se calculan en el siguiente paso.</p>
                  <Button to="/checkout" fullWidth size="lg">Finalizar compra</Button>
                  <Button to="/cart" variant="outline" fullWidth>Ver carrito</Button>
                </div>
              </>
            )}
          </Dialog.Panel>
        </Transition.Child>
      </Dialog>
    </Transition.Root>
  );
};

export default CartDrawer;
