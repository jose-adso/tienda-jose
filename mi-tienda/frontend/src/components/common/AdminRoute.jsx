import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../utils/roles';
import PrivateRoute from './PrivateRoute';

const sections = [
  { to: '/admin/orders', label: 'Pedidos' },
  { to: '/admin/products', label: 'Productos' },
];

const AdminRoute = ({ children }) => {
  const { user } = useAuth();

  return (
    <PrivateRoute>
      {isAdminRole(user?.role) ? (
        <div className="container-custom py-8">
          <nav aria-label="Administración" className="flex gap-6 mb-8 border-b">
            {sections.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `py-3 -mb-px border-b-2 font-semibold ${isActive ? '!border-primary-600' : '!border-transparent muted hover:text-dark-900 dark:hover:text-white'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          {children}
        </div>
      ) : (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
          <h1 className="heading-2 mb-3">Acceso denegado</h1>
          <p className="muted">Necesitas una cuenta de administrador para ver esta página.</p>
        </div>
      )}
    </PrivateRoute>
  );
};

export default AdminRoute;
