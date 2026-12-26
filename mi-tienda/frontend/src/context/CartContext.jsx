import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext();

const loadCart = () => {
  try {
    const items = JSON.parse(localStorage.getItem('cart'))?.items;
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

const clamp = (quantity, stock = Infinity) => Math.min(quantity, stock);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify({ items }));
  }, [items]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Devuelve cuántas unidades se agregaron de verdad, según el stock
  const addItem = (product, quantity = 1) => {
    const current = items.find((item) => item.id === product.id)?.quantity ?? 0;
    const next = clamp(current + quantity, product.stock);
    if (next <= current) return 0;

    const entry = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      stock: product.stock,
      image: product.images?.[0],
      quantity: next,
    };
    setItems((list) =>
      current ? list.map((item) => (item.id === product.id ? entry : item)) : [...list, entry]
    );
    return next - current;
  };

  const removeItem = (productId) => setItems((list) => list.filter((item) => item.id !== productId));

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) return removeItem(productId);
    setItems((list) =>
      list.map((item) => (item.id === productId ? { ...item, quantity: clamp(quantity, item.stock) } : item))
    );
  };

  // Aplica precio y stock actuales; `products` trae null en los que ya no existen
  const syncItems = (products) => {
    const fresh = items.flatMap((item, index) => {
      const product = products[index];
      const quantity = product ? clamp(item.quantity, product.stock) : 0;
      return quantity > 0 ? [{ ...item, price: product.price, stock: product.stock, quantity }] : [];
    });
    const changed =
      fresh.length !== items.length ||
      fresh.some((item, index) => item.price !== items[index].price || item.quantity !== items[index].quantity);
    if (changed) setItems(fresh);
    return changed;
  };

  const clearCart = () => setItems([]);

  return (
    <CartContext.Provider
      value={{ items, total, itemCount, addItem, removeItem, updateQuantity, syncItems, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe usarse dentro de un CartProvider');
  }
  return context;
};
