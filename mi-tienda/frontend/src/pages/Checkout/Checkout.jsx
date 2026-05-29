'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiCreditCard, FiTruck, FiCheck } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { orderService } from '../../services/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    // Shipping
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'México',
    phone: '',
    // Payment
    cardNumber: '',
    cardName: '',
    expiry: '',
    cvv: '',
    // Billing (same as shipping by default)
    sameAsBilling: true,
  });

  const shipping = total > 1000 ? 0 : 99;
  const tax = total * 0.16;
  const grandTotal = total + tax + shipping;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmitOrder = async () => {
    try {
      setLoading(true);

      const orderData = {
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
        shippingAddress: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode,
          country: formData.country,
          phone: formData.phone,
        },
        billingAddress: formData.sameAsBilling
          ? {
              firstName: formData.firstName,
              lastName: formData.lastName,
              address: formData.address,
              city: formData.city,
              state: formData.state,
              zipCode: formData.zipCode,
              country: formData.country,
            }
          : {
              firstName: formData.billingFirstName,
              lastName: formData.billingLastName,
              address: formData.billingAddress,
              city: formData.billingCity,
              state: formData.billingState,
              zipCode: formData.billingZipCode,
              country: formData.billingCountry,
            },
        paymentMethod: 'card',
      };

      const response = await orderService.create(orderData);
      clearCart();
      toast.success('¡Pedido realizado exitosamente!');
      navigate(`/order-confirmation/${response.data.order.id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al procesar el pedido');
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill with user data
  useState(() => {
    if (user) {
      const [firstName, ...lastName] = user.name.split(' ');
      setFormData({
        ...formData,
        firstName,
        lastName: lastName.join(' '),
      });
    }
  });

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950 py-8">
      <div className="container-custom">
        <h1 className="heading-2 mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2 space-y-8">
            {/* Progress Steps */}
            <div className="flex items-center justify-between mb-8">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      step >= s
                        ? 'bg-primary-600 text-white'
                        : 'bg-dark-200 dark:bg-dark-800 text-dark-600 dark:text-dark-400'
                    }`}
                  >
                    {step > s ? <FiCheck /> : s}
                  </div>
                  {s < 3 && (
                    <div
                      className={`w-full h-1 mx-2 ${
                        step > s ? 'bg-primary-600' : 'bg-dark-200 dark:bg-dark-800'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Step 1: Shipping */}
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="card p-6 space-y-4"
              >
                <div className="flex items-center gap-3 mb-6">
                  <FiTruck size={24} className="text-primary-600" />
                  <h2 className="text-xl font-semibold">Información de Envío</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Nombre"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Apellido"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                  />
                  <div className="md:col-span-2">
                    <Input
                      label="Dirección"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <Input
                    label="Ciudad"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Estado"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Código Postal"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="País"
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    required
                  />
                  <div className="md:col-span-2">
                    <Input
                      label="Teléfono"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button onClick={() => setStep(2)} size="lg">
                    Continuar al Pago
                    <FiArrowRight className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Payment */}
            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="card p-6 space-y-4"
              >
                <div className="flex items-center gap-3 mb-6">
                  <FiCreditCard size={24} className="text-primary-600" />
                  <h2 className="text-xl font-semibold">Pago</h2>
                </div>

                <div className="space-y-4">
                  <Input
                    label="Número de tarjeta"
                    name="cardNumber"
                    value={formData.cardNumber}
                    onChange={handleChange}
                    placeholder="1234 5678 9012 3456"
                    required
                  />

                  <Input
                    label="Nombre en la tarjeta"
                    name="cardName"
                    value={formData.cardName}
                    onChange={handleChange}
                    required
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Fecha de expiración"
                      name="expiry"
                      value={formData.expiry}
                      onChange={handleChange}
                      placeholder="MM/YY"
                      required
                    />
                    <Input
                      label="CVV"
                      name="cvv"
                      type="password"
                      value={formData.cvv}
                      onChange={handleChange}
                      placeholder="123"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <Button variant="secondary" onClick={() => setStep(1)}>
                    Atrás
                  </Button>
                  <Button onClick={() => setStep(3)} size="lg">
                    Continuar a Revisión
                    <FiArrowRight className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {/* Shipping Summary */}
                <div className="card p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold">Dirección de envío</h2>
                    <button
                      onClick={() => setStep(1)}
                      className="text-primary-600 hover:underline text-sm"
                    >
                      Editar
                    </button>
                  </div>
                  <p className="text-dark-600 dark:text-dark-400">
                    {formData.firstName} {formData.lastName}<br />
                    {formData.address}<br />
                    {formData.city}, {formData.state} {formData.zipCode}<br />
                    {formData.country}<br />
                    Tel: {formData.phone}
                  </p>
                </div>

                {/* Payment Summary */}
                <div className="card p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold">Pago</h2>
                    <button
                      onClick={() => setStep(2)}
                      className="text-primary-600 hover:underline text-sm"
                    >
                      Editar
                    </button>
                  </div>
                  <p className="text-dark-600 dark:text-dark-400">
                    Tarjeta terminada en {formData.cardNumber.slice(-4)}
                  </p>
                </div>

                {/* Order Items */}
                <div className="card p-6">
                  <h2 className="text-lg font-semibold mb-4">Productos</h2>
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-4"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-dark-600 dark:text-dark-400">
                            Cantidad: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold">
                          ${(item.price * item.quantity).toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="secondary" onClick={() => setStep(2)}>
                    Atrás
                  </Button>
                  <Button
                    onClick={handleSubmitOrder}
                    isLoading={loading}
                    size="lg"
                  >
                    Confirmar Pedido
                    <FiCheck className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card p-6 sticky top-24"
            >
              <h2 className="text-lg font-semibold mb-4">Resumen del Pedido</h2>

              <div className="space-y-3 text-sm mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span className="text-dark-600 dark:text-dark-400">
                      {item.name} x {item.quantity}
                    </span>
                    <span>
                      ${(item.price * item.quantity).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                ))}
              </div>

              <hr className="border-dark-200 dark:border-dark-800 my-4" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">Subtotal</span>
                  <span>${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">Envío</span>
                  <span>{shipping === 0 ? 'Gratis' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-600 dark:text-dark-400">IVA (16%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
              </div>

              <hr className="border-dark-200 dark:border-dark-800 my-4" />

              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-primary-600 dark:text-primary-400">
                  ${grandTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
