import { useAuth } from '../../context/AuthContext';
import { isAdminRole } from '../../utils/roles';
import Button from '../ui/Button';
import PrivateRoute from './PrivateRoute';

const AdminRoute = ({ children }) => {
  const { user } = useAuth();

  return (
    <PrivateRoute>
      {isAdminRole(user?.role) ? (
        children
      ) : (
        <main className="min-h-screen flex flex-col items-center justify-center text-center px-4">
          <h1 className="heading-2 mb-3">Acceso denegado</h1>
          <p className="muted mb-6">Necesitas una cuenta de administrador para ver esta página.</p>
          <Button to="/">Ir a la tienda</Button>
        </main>
      )}
    </PrivateRoute>
  );
};

export default AdminRoute;
