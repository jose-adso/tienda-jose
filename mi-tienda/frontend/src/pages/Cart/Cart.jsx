'use client';

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiTrash2, FiMinus, FiPlus, FiShoppingBag, FiArrowRight, FiTag } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import Button from '../../components/ui/Button';

const Cart = () => {
  const { items, total, itemCount, removeItem, updateQuantity, clearCart } = useCart();

  const shipping = total > 1000 ? 0 : 99;
  const tax = total * 0.16; // 16% IVA
  const grandTotal = total + tax + shipping;

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-white dark:bg-dark-950">
        <div className="text-center space-y-6">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-dark-100 dark:bg-dark-800">
            <FiShoppingBag size={48} className="text-dark-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-2">Tu carrito está vacío</h2>
            <p className="text-dark-600 dark:text-dark-400 mb-6">
              ¡Parece que aún no has agregado productos a tu carrito!
            </p>
            <Link to="/shop">
              <Button>Explorar productos</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950 py-8">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center mb-6">
              <h1 className="heading-2">Carrito de Compras</h1>
              <button
                onClick={clearCart}
                className="text-red-600 dark:text-red-400 hover:underline flex items-center gap-2"
              >
                <FiTrash2 size={18} />
                Vaciar carrito
              </button>
            </div>

            {items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card p-4 md:p-6"
              >
                <div className="flex gap-4 md:gap-6">
                  {/* Image */}
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-24 h-24 md:w-32 md:h-32 flex-shrink-0 rounded-lg overflow-hidden bg-dark-100 dark:bg-dark-800"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-4">
                      <div>
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-semibold text-dark-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <p className="text-primary-600 dark:text-primary-400 font-bold mt-1">
                          ${item.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </p>
                      </div>

                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors text-red-600 dark:text-red-400 flex-shrink-0"
                      >
                        <FiTrash2 size={18} />
                      </button>
                    </div>

                    <div className="flex items-end justify-between mt-4">
                      {/* Quantity */}
                      <div className="flex items-center border border-dark-300 dark:border-dark-700 rounded-lg">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                        >
                          <FiMinus size={14} />
                        </button>
                        <span className="w-10 text-center font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                        >
                          <FiPlus size={14} />
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right">
                        <p className="text-sm text-dark-600 dark:text-dark-400">
                          Subtotal
                        </p>
                        <p className="font-bold text-lg">
                          ${(item.price * item.quantity).toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card p-6 sticky top-24"
            >
              <h2 className="text-lg font-semibold mb-4">Resumen del Pedido</h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">
                    Subtotal ({itemCount} {itemCount === 1 ? 'artículo' : 'artículos'})
                  </span>
                  <span className="font-medium">
                    ${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">Envío</span>
                  <span className="font-medium">
                    {shipping === 0 ? 'Gratis' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">IVA (16%)</span>
                  <span className="font-medium">
                    ${tax.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {total < 1000 && (
                  <div className="flex items-start gap-2 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg text-sm">
                    <FiTag className="text-primary-600 flex-shrink-0 mt-0.5" />
                    <span className="text-primary-700 dark:text-primary-300">
                      Te faltan ${(1000 - total).toFixed(2)} para envío gratis
                    </span>
                  </div>
                )}

                <hr className="border-dark-200 dark:border-dark-800" />

                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary-600 dark:text-primary-400">
                    ${grandTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <Link to="/checkout" className="block mt-6">
                <Button fullWidth size="lg" icon={<FiArrowRight />}>
                  Proceder al Pago
                </Button>
              </Link>

              <Link
                to="/shop"
                className="block text-center mt-4 text-primary-600 dark:text-primary-400 hover:underline"
              >
                Continuar comprando
              </Link>

              {/* Promo Code */}
              <div className="mt-6 pt-6 border-t border-dark-200 dark:border-dark-800">
                <h3 className="font-medium mb-3">Código promocional</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Código"
                    className="input flex-1"
                  />
                  <Button variant="secondary">Aplicar</Button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
