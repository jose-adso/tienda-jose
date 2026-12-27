import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel, isAdminRole, isSellerRole } from '../../utils/roles';

// USUARIO no se ofrece: puede hacer lo mismo que CLIENTE
const OPTIONS = ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'CLIENTE'];

const homeOf = (role) => {
  if (isAdminRole(role)) return '/admin';
  return isSellerRole(role) ? '/admin/sales' : '/';
};

// Solo lo ve el superadministrador, use el rol que use
const RoleSwitcher = ({ className = '' }) => {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();
  if (!user?.canSwitchRole) return null;

  const handleChange = async (e) => {
    const result = await switchRole(e.target.value);
    if (!result.success) return toast.error(result.error);
    navigate(homeOf(result.user.role));
    toast.success(`Ahora usas el rol ${getRoleLabel(result.user.role)}`);
  };

  return (
    <div className={className}>
      <select aria-label="Rol activo" className="input" value={user.role} onChange={handleChange}>
        {OPTIONS.map((role) => (
          <option key={role} value={role}>{getRoleLabel(role)}</option>
        ))}
      </select>
    </div>
  );
};

export default RoleSwitcher;
