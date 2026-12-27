import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FiHeart, FiLogOut, FiMenu, FiMessageCircle, FiMoon, FiPackage, FiSearch, FiSettings, FiShoppingBag, FiSun, FiUser, FiX } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { isAdminRole, isSellerRole } from '../../utils/roles';
import NotificationBell from './NotificationBell';
import RoleSwitcher from './RoleSwitcher';

const navLinks = [
  { name: 'Todo', path: '/shop' },
  { name: 'Mujer', path: '/shop?category=mujer' },
  { name: 'Hombre', path: '/shop?category=hombre' },
  { name: 'Calzado', path: '/shop?category=calzado' },
  { name: 'Accesorios', path: '/shop?category=accesorios' },
];

const SearchForm = ({ className }) => {
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const query = new FormData(e.currentTarget).get('search').trim();
    if (query) {
      navigate(`/shop?search=${encodeURIComponent(query)}`);
      e.currentTarget.reset();
    }
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-500" aria-hidden />
      <input type="search" name="search" aria-label="Buscar productos" placeholder="Buscar productos" className="input pl-10" />
    </form>
  );
};

const Navbar = ({ onOpenCart }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const { itemCount } = useCart();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
  }, [location]);

  useEffect(() => {
    if (!isProfileOpen) return undefined;
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'click' && !profileRef.current?.contains(e.target))) setIsProfileOpen(false);
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    };
  }, [isProfileOpen]);

  const handleLogout = async () => {
    // Salir antes de la página privada: si no, PrivateRoute la recordaría para el siguiente inicio de sesión
    navigate('/');
    await logout();
  };

  const accountLinks = [
    { to: '/profile', label: 'Mi perfil', icon: <FiUser /> },
    { to: '/profile?tab=orders', label: 'Mis pedidos', icon: <FiPackage /> },
    { to: '/messages', label: 'Mensajes', icon: <FiMessageCircle /> },
    { to: '/profile?tab=wishlist', label: 'Favoritos', icon: <FiHeart /> },
    ...(isSellerRole(user?.role) ? [{ to: '/admin', label: isAdminRole(user.role) ? 'Administración' : 'Mis ventas', icon: <FiSettings /> }] : []),
  ];

  const accountMenu = (
    <>
      <RoleSwitcher className="xl:hidden p-2" />
      {accountLinks.map(({ to, label, icon }) => (
        <Link key={to} to={to} className="flex items-center gap-3 px-4 min-h-[44px] rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800">
          {icon}
          {label}
        </Link>
      ))}
      <button type="button" onClick={handleLogout} className="flex items-center gap-3 w-full px-4 min-h-[44px] rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950">
        <FiLogOut />
        Cerrar sesión
      </button>
    </>
  );

  // NavLink ignora la query, y aquí la categoría va en ella
  const isActive = (path) => {
    const [pathname, query = ''] = path.split('?');
    const category = new URLSearchParams(query).get('category');
    return location.pathname === pathname && new URLSearchParams(location.search).get('category') === category;
  };

  const linkClass = (path) =>
    `font-medium underline-offset-8 decoration-2 ${isActive(path) ? 'underline' : 'hover:underline'}`;

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-dark-950 border-b">
      <div className="container-custom flex items-center gap-2 h-16 md:h-[72px]">
        <Link to="/" className="heading-3 !text-2xl mr-auto lg:mr-8" aria-label="Tienda, inicio">
          tienda
        </Link>

        <nav aria-label="Principal" className="hidden lg:flex items-center gap-7 mr-auto">
          {navLinks.map(({ name, path }) => (
            <Link key={path} to={path} className={linkClass(path)} aria-current={isActive(path) ? 'page' : undefined}>
              {name}
            </Link>
          ))}
        </nav>

        <SearchForm className="hidden md:block w-56 xl:w-72 mr-2" />

        <RoleSwitcher className="hidden xl:block w-48 shrink-0" />

        <button type="button" onClick={toggleTheme} className="btn-icon" aria-label={darkMode ? 'Usar tema claro' : 'Usar tema oscuro'}>
          {darkMode ? <FiSun size={20} /> : <FiMoon size={20} />}
        </button>

        {isAuthenticated && <NotificationBell />}

        {isAuthenticated ? (
          <div ref={profileRef} className="relative hidden lg:block">
            <button type="button" className="btn-icon" onClick={() => setIsProfileOpen(!isProfileOpen)} aria-expanded={isProfileOpen} aria-label="Mi cuenta">
              <span className="w-8 h-8 rounded-full bg-dark-950 text-white dark:bg-white dark:text-dark-950 font-semibold flex items-center justify-center">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </button>
            {isProfileOpen && (
              <div className="card absolute right-0 mt-2 w-60 p-2 shadow-xl">
                <div className="px-4 py-2 mb-1 border-b">
                  <p className="font-semibold truncate">{user.name}</p>
                  <p className="text-sm muted truncate">{user.email}</p>
                </div>
                {accountMenu}
              </div>
            )}
          </div>
        ) : (
          <NavLink to="/login" className="btn-icon !hidden lg:!inline-flex" aria-label="Iniciar sesión">
            <FiUser size={20} />
          </NavLink>
        )}

        <button type="button" onClick={onOpenCart} className="btn-icon relative" aria-label={`Abrir carrito, ${itemCount} artículos`}>
          <FiShoppingBag size={20} />
          {itemCount > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-dark-950 text-white dark:bg-white dark:text-dark-950 text-xs font-semibold flex items-center justify-center tabular-nums">
              {itemCount > 99 ? '99+' : itemCount}
            </span>
          )}
        </button>

        <button type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} className="btn-icon lg:!hidden" aria-expanded={isMenuOpen} aria-label="Menú">
          {isMenuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="lg:hidden border-t max-h-[calc(100vh-64px)] overflow-y-auto">
          <div className="container-custom py-4 space-y-4">
            <SearchForm className="md:hidden" />
            <nav aria-label="Principal móvil" className="grid">
              {navLinks.map(({ name, path }) => (
                <Link key={path} to={path} className="flex items-center px-4 min-h-[44px] rounded-lg font-semibold hover:bg-dark-100 dark:hover:bg-dark-800">
                  {name}
                </Link>
              ))}
            </nav>
            <div className="border-t pt-4">
              {isAuthenticated ? (
                accountMenu
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link to="/login" className="btn-primary">Iniciar sesión</Link>
                  <Link to="/register" className="btn-outline">Crear cuenta</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
