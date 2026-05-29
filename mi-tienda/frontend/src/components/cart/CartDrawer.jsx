'use client';

import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { FiX, FiPlus, FiMinus, FiShoppingBag } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import Button from '../ui/Button';

const CartDrawer = ({ isOpen, setIsOpen }) => {
  const { items, total, itemCount, removeItem, updateQuantity, clearCart } = useCart();

  return (
    <Transition.Root show={isOpen}>
      <Dialog as="div" className="relative z-50" onClose={() => setIsOpen(false)}>
        {/* Overlay */}
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-500"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in-out duration-500"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
        </Transition.Child>

        {/* Panel */}
        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-500"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-500"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                  <div className="flex h-full flex-col bg-white dark:bg-dark-900 shadow-2xl">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-dark-200 dark:border-dark-800">
                      <div className="flex items-center gap-3">
                        <FiShoppingBag size={20} />
                        <Dialog.Title className="text-lg font-semibold">
                          Carrito ({itemCount})
                        </Dialog.Title>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="rounded-lg p-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                      >
                        <FiX size={20} />
                      </button>
                    </div>

                    {/* Content */}
                    {items.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                        <FiShoppingBag size={48} className="text-dark-400 mb-4" />
                        <h3 className="text-lg font-medium mb-2">
                          Tu carrito está vacío
                        </h3>
                        <p className="text-dark-500 mb-6">
                          ¡Ve a explorar nuestros productos!
                        </p>
                        <Link to="/shop">
                          <Button>Ver Productos</Button>
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="flex gap-4 p-3 bg-dark-50 dark:bg-dark-800/50 rounded-xl"
                            >
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-20 h-20 object-cover rounded-lg"
                              />
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-dark-900 dark:text-white truncate">
                                  {item.name}
                                </h4>
                                <p className="text-primary-600 dark:text-primary-400 font-semibold">
                                  ${item.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                </p>
                                <div className="flex items-center gap-2 mt-2">
                                  <button
                                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                    className="p-1 rounded-lg bg-dark-200 dark:bg-dark-700 hover:bg-dark-300 dark:hover:bg-dark-600 transition-colors"
                                  >
                                    <FiMinus size={14} />
                                  </button>
                                  <span className="w-8 text-center font-medium">
                                    {item.quantity}
                                  </span>
                                  <button
                                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                    className="p-1 rounded-lg bg-dark-200 dark:bg-dark-700 hover:bg-dark-300 dark:hover:bg-dark-600 transition-colors"
                                  >
                                    <FiPlus size={14} />
                                  </button>
                                  <button
                                    onClick={() => removeItem(item.id)}
                                    className="ml-auto p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                  >
                                    <FiX size={16} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-dark-200 dark:border-dark-800 px-6 py-4 space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-dark-600 dark:text-dark-400">
                              Subtotal ({itemCount} {itemCount === 1 ? 'artículo' : 'artículos'})
                            </span>
                            <span className="text-xl font-bold">
                              ${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </span>
                          </div>

                          <div className="space-y-2">
                            <Link to="/checkout" className="block">
                              <Button fullWidth>Proceder al pago</Button>
                            </Link>
                            <Link to="/cart" className="block">
                              <Button variant="outline" fullWidth>
                                Ver carrito completo
                              </Button>
                            </Link>
                          </div>

                          <button
                            onClick={clearCart}
                            className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-center w-full py-2"
                          >
                            Vaciar carrito
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
};

export default CartDrawer;
