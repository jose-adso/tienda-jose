import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ProductCard from '../../components/product/ProductCard';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import OrderStatusBadge from '../../components/ui/OrderStatusBadge';
import PasswordRequirements from '../../components/ui/PasswordRequirements';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useFetch } from '../../hooks/useFetch';
import { orderService } from '../../services/api';
import { formatDate } from '../../utils/orders';
import { isStrongPassword } from '../../utils/password';
import { formatPrice } from '../../utils/pricing';
import { ROLES, getRoleLabel } from '../../utils/roles';
import AddressesTab from './AddressesTab';

const ProfileTab = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = await updateProfile({ name: name.trim() });
    setSaving(false);
    if (result.success) toast.success('Perfil actualizado');
    else toast.error(result.error);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
      <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={100} autoComplete="name" required />
      <Input label="Email" value={user.email} disabled />
      <p className="muted">
        Cuenta de {getRoleLabel(user.role).toLowerCase()}
        {user.createdAt && `, creada el ${formatDate(user.createdAt)}`}
      </p>
      <Button type="submit" isLoading={saving} disabled={name.trim() === user.name}>Guardar cambios</Button>
    </form>
  );
};

const OrdersTab = () => {
  const { data, error, fetchData } = useFetch();
  const [page, setPage] = useState(1);

  const load = () => fetchData(orderService.getMyOrders, { page }).catch(() => {});

  useEffect(() => {
    load();
  }, [page]);

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="mb-4">{error}</p>
        <Button onClick={load}>Reintentar</Button>
      </div>
    );
  }
  if (!data) return <p className="muted">Cargando pedidos…</p>;

  const { orders, pagination } = data.data;
  if (orders.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="mb-4">Aún no has hecho ningún pedido.</p>
        <Button to="/shop">Ver productos</Button>
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y border-y">
        {orders.map((order) => (
          <li key={order.id}>
            <Link to={`/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 group">
              <div className="flex-1 min-w-[200px]">
                <p className="font-semibold group-hover:underline underline-offset-4">{formatDate(order.createdAt)}</p>
                <p className="muted line-clamp-1">{order.items.map((item) => item.product.name).join(', ')}</p>
              </div>
              <OrderStatusBadge status={order.status} />
              <p className="font-bold tabular-nums">{formatPrice(order.total)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {pagination.totalPages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-center gap-4 mt-8">
          <Button variant="outline" onClick={() => setPage(page - 1)} disabled={!pagination.hasPrevPage}>Anterior</Button>
          <span className="tabular-nums">Página {page} de {pagination.totalPages}</span>
          <Button variant="outline" onClick={() => setPage(page + 1)} disabled={!pagination.hasNextPage}>Siguiente</Button>
        </nav>
      )}
    </>
  );
};

const WishlistTab = () => {
  const { favorites } = useFavorites();

  if (favorites.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="mb-4">Guarda productos con el corazón y aparecerán aquí.</p>
        <Button to="/shop">Ver productos</Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-8 md:gap-x-6">
      {favorites.map((favorite) => (
        <ProductCard key={favorite.id} product={favorite} />
      ))}
    </div>
  );
};

const emptyPasswords = { currentPassword: '', newPassword: '', confirm: '' };

const SecurityTab = () => {
  const { user, changePassword, switchRole } = useAuth();
  const [form, setForm] = useState(emptyPasswords);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const mismatch = form.confirm && form.confirm !== form.newPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const result = await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    setSaving(false);
    if (!result.success) return toast.error(result.error);
    setForm(emptyPasswords);
    toast.success('Contraseña actualizada. Cerramos tus otras sesiones.');
  };

  const handleRole = async (e) => {
    const result = await switchRole(e.target.value);
    if (result.success) toast.success(`Ahora usas el rol ${getRoleLabel(result.user.role)}`);
    else toast.error(result.error);
  };

  return (
    <div className="space-y-12 max-w-md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <h2 className="heading-3">Cambiar contraseña</h2>
        <Input label="Contraseña actual" type="password" name="currentPassword" value={form.currentPassword} onChange={handleChange} autoComplete="current-password" required />
        <div>
          <Input label="Nueva contraseña" type="password" name="newPassword" value={form.newPassword} onChange={handleChange} maxLength={72} autoComplete="new-password" required />
          {form.newPassword && <PasswordRequirements password={form.newPassword} />}
        </div>
        <Input label="Repite la nueva contraseña" type="password" name="confirm" value={form.confirm} onChange={handleChange} autoComplete="new-password" error={mismatch ? 'Las contraseñas no coinciden' : ''} required />
        <Button type="submit" isLoading={saving} disabled={!form.currentPassword || !isStrongPassword(form.newPassword) || form.confirm !== form.newPassword}>
          Cambiar contraseña
        </Button>
      </form>

      {user.canSwitchRole && (
        <div>
          <h2 className="heading-3 mb-2">Probar con otro rol</h2>
          <p className="muted mb-4">Mira la tienda con los permisos de otro rol. Puedes volver al tuyo desde aquí.</p>
          <select aria-label="Rol activo" className="input" value={user.role} onChange={handleRole}>
            {ROLES.map((role) => (
              <option key={role} value={role}>{getRoleLabel(role)}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

const tabs = {
  profile: { label: 'Datos', Content: ProfileTab },
  orders: { label: 'Pedidos', Content: OrdersTab },
  addresses: { label: 'Direcciones', Content: AddressesTab },
  wishlist: { label: 'Favoritos', Content: WishlistTab },
  security: { label: 'Seguridad', Content: SecurityTab },
};

const Profile = () => {
  const [searchParams] = useSearchParams();
  const activeTab = tabs[searchParams.get('tab')] ? searchParams.get('tab') : 'profile';
  const { Content } = tabs[activeTab];

  return (
    <div className="container-custom py-8 md:py-12">
      <h1 className="heading-2 mb-6">Mi cuenta</h1>
      <nav aria-label="Mi cuenta" className="flex gap-6 mb-8 border-b overflow-x-auto">
        {Object.entries(tabs).map(([id, { label }]) => (
          <Link
            key={id}
            to={`/profile?tab=${id}`}
            aria-current={activeTab === id ? 'page' : undefined}
            className={`py-3 -mb-px border-b-2 font-semibold ${activeTab === id ? '!border-dark-950 dark:!border-white' : '!border-transparent muted hover:text-dark-900 dark:hover:text-white'}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Content />
    </div>
  );
};

export default Profile;
