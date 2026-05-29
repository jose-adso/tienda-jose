'use client';

import { useCallback } from 'react';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';

export const useCartActions = () => {
  const { items, total, itemCount, addItem, removeItem, updateQuantity, clearCart } = useCart();

  const handleAddItem = useCallback(
    (product, quantity = 1) => {
      addItem(product, quantity);
      toast.success(`${product.name} agregado al carrito`);
    },
    [addItem]
  );

  const handleRemoveItem = useCallback(
    (productId, productName) => {
      removeItem(productId);
      toast.success(`${productName} eliminado del carrito`);
    },
    [removeItem]
  );

  const handleUpdateQuantity = useCallback(
    (productId, quantity, productName) => {
      updateQuantity(productId, quantity);
      if (quantity === 0) {
        toast.success(`${productName} eliminado del carrito`);
      }
    },
    [updateQuantity]
  );

  const handleClearCart = useCallback(() => {
    clearCart();
    toast.success('Carrito vaciado');
  }, [clearCart]);

  return {
    items,
    total,
    itemCount,
    addItem: handleAddItem,
    removeItem: handleRemoveItem,
    updateQuantity: handleUpdateQuantity,
    clearCart: handleClearCart,
  };
};

export default useCartActions;
