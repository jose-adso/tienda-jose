import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from '../cart/CartDrawer';

const Layout = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { pathname } = useLocation();

  // Al navegar: cerrar el carrito y volver arriba
  useEffect(() => {
    setIsCartOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 btn-primary">
        Saltar al contenido
      </a>
      <Navbar onOpenCart={() => setIsCartOpen(true)} />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};

export default Layout;
