import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiBox, FiBarChart2, FiGrid, FiLogOut, FiMessageCircle, FiMoon, FiPackage, FiSun, FiTruck, FiUsers } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getRoleLabel, isAdminRole } from '../../utils/roles';
import NotificationBell from './NotificationBell';
import RoleSwitcher from './RoleSwitcher';

const sections = [
  { to: '/admin', label: 'Resumen', icon: FiGrid, end: true, adminOnly: true },
  { to: '/admin/orders', label: 'Pedidos', icon: FiPackage, adminOnly: true },
  { to: '/admin/sales', label: 'Mis ventas', icon: FiTruck },
  { to: '/admin/messages', label: 'Mensajes', icon: FiMessageCircle },
  { to: '/admin/products', label: 'Productos', icon: FiBox },
  { to: '/admin/sellers', label: 'Vendedores', icon: FiBarChart2, adminOnly: true },
  { to: '/admin/users', label: 'Usuarios', icon: FiUsers, adminOnly: true },
];

const sideItem = 'flex items-center gap-3 px-3 min-h-[44px] lg:min-h-[36px] rounded-lg font-medium whitespace-nowrap';
const sideAction = `${sideItem} text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 hover:text-dark-950 dark:hover:text-white`;

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Con llaves: scrollTo devuelve una promesa en navegadores recientes y React la tomaría por la limpieza
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = async () => {
    navigate('/');
    await logout();
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr] bg-dark-50 dark:bg-dark-950">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 btn-primary">
        Saltar al contenido
      </a>

      <aside className="bg-white dark:bg-dark-900 border-b lg:border-b-0 lg:border-r lg:z-20 lg:sticky lg:top-0 lg:h-screen lg:flex lg:flex-col lg:p-4">
        <div className="flex items-center justify-between px-4 h-14 lg:h-auto lg:px-3 lg:pt-2 lg:pb-6">
          <Link to="/admin" className="heading-3 !text-xl mr-auto">tienda</Link>
          <NotificationBell panelClass="sm:right-0 lg:right-auto lg:left-0" />
          <div className="flex lg:hidden">
            <Link to="/" className={sideAction} aria-label="Ver tienda"><FiArrowLeft size={18} /></Link>
            <button type="button" onClick={toggleTheme} className={sideAction} aria-label={darkMode ? 'Usar tema claro' : 'Usar tema oscuro'}>
              {darkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
            </button>
            <button type="button" onClick={handleLogout} className={sideAction} aria-label="Cerrar sesión"><FiLogOut size={18} /></button>
          </div>
        </div>

        <RoleSwitcher className="px-3 pb-3 lg:px-0 lg:pb-4" />

        <nav aria-label="Administración" className="flex lg:flex-col gap-1 overflow-x-auto px-3 pb-3 lg:p-0">
          {sections.filter(({ adminOnly }) => !adminOnly || isAdminRole(user.role)).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? `${sideItem} bg-dark-950 text-white dark:bg-white dark:text-dark-950` : sideAction)}>
              <Icon size={18} className="hidden sm:block" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block mt-auto space-y-1">
          <Link to="/" className={sideAction}><FiArrowLeft size={18} />Ver tienda</Link>
          <button type="button" onClick={toggleTheme} className={`${sideAction} w-full`}>
            {darkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
            {darkMode ? 'Tema claro' : 'Tema oscuro'}
          </button>
          <button type="button" onClick={handleLogout} className={`${sideAction} w-full`}><FiLogOut size={18} />Cerrar sesión</button>
          <div className="px-3 pt-3 mt-2 border-t">
            <p className="font-semibold truncate">{user.name}</p>
            <p className="text-sm muted truncate">{getRoleLabel(user.role)}</p>
          </div>
        </div>
      </aside>

      <main id="contenido" className="min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <Suspense fallback={<p className="muted">Cargando…</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
