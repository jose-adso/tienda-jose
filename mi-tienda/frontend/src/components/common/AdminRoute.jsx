import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isAdminRole, isSellerRole } from '../../utils/roles';
import Button from '../ui/Button';
import PrivateRoute from './PrivateRoute';

const AdminRoute = ({ children }) => {
  const { user } = useAuth();

  return (
    <PrivateRoute>
      {isSellerRole(user?.role) ? (
        children
      ) : (
        <main className="min-h-screen flex flex-col items-center justify-center text-center px-4">
          <h1 className="heading-2 mb-3">Acceso denegado</h1>
          <p className="muted mb-6">Tu cuenta no tiene acceso a esta página.</p>
          <Button to="/">Ir a la tienda</Button>
        </main>
      )}
    </PrivateRoute>
  );
};

// Dentro del panel, lo que un vendedor no puede ver le lleva a sus ventas
export const AdminOnly = ({ children }) => {
  const { user } = useAuth();
  return isAdminRole(user.role) ? children : <Navigate to="/admin/sales" replace />;
};

export default AdminRoute;
