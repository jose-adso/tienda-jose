import { Link } from 'react-router-dom';
import { FREE_SHIPPING_OVER, formatPrice } from '../../utils/pricing';

const columns = [
  {
    title: 'Comprar',
    links: [
      { to: '/shop', label: 'Todos los productos' },
      { to: '/shop?category=mujer', label: 'Mujer' },
      { to: '/shop?category=hombre', label: 'Hombre' },
      { to: '/shop?category=calzado', label: 'Calzado' },
      { to: '/shop?category=accesorios', label: 'Accesorios' },
    ],
  },
  {
    title: 'Tu cuenta',
    links: [
      { to: '/profile', label: 'Mi perfil' },
      { to: '/profile?tab=orders', label: 'Mis pedidos' },
      { to: '/messages', label: 'Mensajes' },
      { to: '/profile?tab=wishlist', label: 'Favoritos' },
      { to: '/cart', label: 'Carrito' },
    ],
  },
];

const Footer = () => (
  <footer className="mt-20 border-t bg-dark-50 dark:bg-dark-900 text-dark-600 dark:text-dark-400">
    <div className="container-custom py-12 md:py-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
      <div>
        <p className="heading-2 text-dark-950 dark:text-white">tienda</p>
        <p className="mt-3 max-w-xs">Envío gratis en compras mayores a {formatPrice(FREE_SHIPPING_OVER)}.</p>
      </div>
      {columns.map(({ title, links }) => (
        <nav key={title} aria-label={title}>
          <h2 className="font-semibold text-dark-950 dark:text-white mb-3">{title}</h2>
          <ul>
            {links.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className="inline-block py-1.5 hover:text-dark-950 dark:hover:text-white hover:underline underline-offset-4">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
    <p className="container-custom pb-8 text-sm">© {new Date().getFullYear()} Tienda. Todos los derechos reservados.</p>
  </footer>
);

export default Footer;
