'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiPackage, FiMapPin, FiCreditCard, FiHeart, FiLogOut, FiEdit2, FiSave, FiX } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useFetch } from '../../hooks/useFetch';
import { orderService } from '../../services/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { getImageUrl } from '../../utils/imageUrl';
import { getRoleLabel, ROLES } from '../../utils/roles';
import { ProductCardSkeleton, ProductGridSkeleton } from '../../components/ui/SkeletonLoader';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateUser, switchRole, refreshUser, logout } = useAuth();
  const { favorites, removeFavorite } = useFavorites();
  const [activeTab, setActiveTab] = useState('profile');
  const [editing, setEditing] = useState(false);
  const [favoriteFilter, setFavoriteFilter] = useState('');
  const [selectedRole, setSelectedRole] = useState(user?.role || '');

  useEffect(() => {
    setSelectedRole(user?.role || '');
  }, [user?.role]);

  // Refrescar el perfil al montar para reflejar el rol actual en la base de datos
  useEffect(() => {
    refreshUser();
  }, []);
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });

  const { data: orders, loading } = useFetch();

  const fetchOrders = async () => {
    await orderService.getMyOrders();
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = () => {
    updateUser(editForm);
    setEditing(false);
  };

  const handleSwitchRole = async (e) => {
    e.preventDefault();
    if (!selectedRole) return;

    const result = await switchRole(selectedRole);
    if (result.success) {
      toast.success(`Rol cambiado a ${getRoleLabel(selectedRole)}`);
      window.location.reload();
    } else {
      toast.error(result.error);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: <FiUser size={18} /> },
    { id: 'orders', label: 'Pedidos', icon: <FiPackage size={18} /> },
    { id: 'wishlist', label: 'Favoritos', icon: <FiHeart size={18} /> },
    { id: 'settings', label: 'Configuración', icon: <FiEdit2 size={18} /> },
  ];

  const filteredFavorites = useMemo(() => {
    return favorites.filter((favorite) =>
      favorite.name.toLowerCase().includes(favoriteFilter.toLowerCase())
    );
  }, [favorites, favoriteFilter]);

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950 py-8">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="card p-6 space-y-6">
              {/* User Info */}
              <div className="text-center">
                <div className="w-24 h-24 mx-auto rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-primary-600 dark:text-primary-400">
                      {user?.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-semibold">{user?.name}</h2>
                <p className="text-dark-600 dark:text-dark-400 text-sm">{user?.email}</p>
                <span className="inline-block mt-2 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200 text-sm rounded-full">
                  {getRoleLabel(user?.role)}
                </span>
              </div>

              {/* Navigation */}
              <nav className="space-y-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      activeTab === tab.id
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </nav>

              {/* Logout */}
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <FiLogOut size={18} />
                Cerrar Sesión
              </button>
            </div>
          </motion.aside>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-3"
          >
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="card p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold">Información Personal</h2>
                  {!editing && (
                    <Button variant="secondary" icon={<FiEdit2 />} onClick={() => setEditing(true)}>
                      Editar
                    </Button>
                  )}
                </div>

                {editing ? (
                  <div className="space-y-4 max-w-md">
                    <Input
                      label="Nombre"
                      name="name"
                      value={editForm.name}
                      onChange={handleEditChange}
                    />
                    <Input
                      label="Email"
                      name="email"
                      type="email"
                      value={editForm.email}
                      onChange={handleEditChange}
                      disabled
                    />
                    <div className="flex gap-3">
                      <Button onClick={handleSaveProfile} icon={<FiSave />}>
                        Guardar
                      </Button>
                      <Button variant="secondary" icon={<FiX />} onClick={() => setEditing(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-dark-600 dark:text-dark-400">Nombre</label>
                      <p className="font-medium">{user?.name}</p>
                    </div>
                    <div>
                      <label className="text-sm text-dark-600 dark:text-dark-400">Email</label>
                      <p className="font-medium">{user?.email}</p>
                    </div>
                    <div>
                      <label className="text-sm text-dark-600 dark:text-dark-400">Rol</label>
                      <p className="font-medium">
                        {user?.role === 'ADMIN' ? 'Administrador' : 'Cliente'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm text-dark-600 dark:text-dark-400">Miembro desde</label>
                      <p className="font-medium">
                        {new Date(user?.createdAt).toLocaleDateString('es-MX')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div>
                <h2 className="text-xl font-semibold mb-6">Mis Pedidos</h2>
                {loading ? (
                  <ProductGridSkeleton count={4} />
                ) : orders?.orders?.length === 0 ? (
                  <div className="card p-8 text-center">
                    <FiPackage size={48} className="mx-auto text-dark-400 mb-4" />
                    <h3 className="text-lg font-medium mb-2">No tienes pedidos</h3>
                    <p className="text-dark-600 dark:text-dark-400 mb-6">
                      ¡Explora nuestra tienda y realiza tu primera compra!
                    </p>
                    <Button as="a" href="/shop">
                      Ir a la tienda
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders?.orders?.map((order) => (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="card p-6"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <p className="font-semibold">Pedido #{order.orderNumber}</p>
                            <p className="text-sm text-dark-600 dark:text-dark-400">
                              {new Date(order.createdAt).toLocaleDateString('es-MX')}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              order.status === 'DELIVERED'
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                                : order.status === 'CANCELLED'
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                                : 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-3 text-sm"
                            >
                              <img
                                src={item.product.images?.[0] || '/placeholder.jpg'}
                                alt={item.product.name}
                                className="w-10 h-10 rounded object-cover"
                              />
                              <span className="flex-1">{item.product.name}</span>
                              <span className="text-dark-600 dark:text-dark-400">
                                x{item.quantity}
                              </span>
                              <span className="font-medium">
                                ${(item.price * item.quantity).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-end mt-4 pt-4 border-t border-dark-200 dark:border-dark-800">
                          <p className="font-bold">
                            Total: ${order.total.toLocaleString('es-MX', {
                              minimumFractionDigits: 2,
                            })}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === 'wishlist' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div>
                    <h2 className="text-xl font-semibold">Favoritos</h2>
                    <p className="text-sm text-dark-600 dark:text-dark-400">
                      {filteredFavorites.length} de {favorites.length} producto(s) guardado(s)
                    </p>
                  </div>
                  <div className="max-w-xs w-full">
                    <input
                      type="text"
                      value={favoriteFilter}
                      onChange={(e) => setFavoriteFilter(e.target.value)}
                      placeholder="Filtrar favoritos"
                      className="w-full px-3 py-2 border border-dark-300 dark:border-dark-700 rounded-lg bg-white dark:bg-dark-800 text-sm text-dark-900 dark:text-white"
                    />
                  </div>
                </div>

                {favorites.length === 0 ? (
                  <div className="card p-8 text-center">
                    <FiHeart size={48} className="mx-auto text-dark-400 mb-4" />
                    <h3 className="text-lg font-medium mb-2">Lista de deseos vacía</h3>
                    <p className="text-dark-600 dark:text-dark-400 mb-6">
                      Guarda tus productos favoritos aquí
                    </p>
                    <Button as="a" href="/shop">
                      Explorar productos
                    </Button>
                  </div>
                ) : filteredFavorites.length === 0 ? (
                  <div className="card p-8 text-center">
                    <FiHeart size={48} className="mx-auto text-dark-400 mb-4" />
                    <h3 className="text-lg font-medium mb-2">No hay favoritos que coincidan</h3>
                    <p className="text-dark-600 dark:text-dark-400 mb-6">
                      Prueba con otro término de búsqueda.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredFavorites.map((favorite) => (
                      <motion.div
                        key={favorite.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="card p-4 flex items-center gap-4"
                      >
                        <img
                          src={getImageUrl(favorite.images?.[0]) || '/placeholder.jpg'}
                          alt={favorite.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <p className="font-semibold">{favorite.name}</p>
                          <p className="text-sm text-dark-600 dark:text-dark-400">
                            ${favorite.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button as="a" href={`/product/${favorite.slug}`} size="sm">
                            Ver producto
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeFavorite(favorite.id)}
                          >
                            Quitar
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
             <div className="space-y-6">
               {user?.role === 'SUPERADMIN' && (
                 <div className="card p-6">
                   <h2 className="text-xl font-semibold mb-4">Cambiar rol activo</h2>
                   <p className="text-sm text-dark-600 dark:text-dark-400 mb-4">
                     Cambia tu rol para explorar la aplicación con diferentes permisos.
                   </p>
                   <form onSubmit={handleSwitchRole} className="space-y-4 max-w-xs">
                     <div>
                       <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-1">
                         Rol actual: {getRoleLabel(user?.role)}
                       </label>
                       <select
                         value={selectedRole}
                         onChange={(e) => setSelectedRole(e.target.value)}
                         className="input w-full"
                       >
                         {ROLES.map((role) => (
                           <option key={role} value={role}>
                             {getRoleLabel(role)}
                           </option>
                         ))}
                       </select>
                     </div>
                     <Button type="submit">Cambiar rol</Button>
                   </form>
                 </div>
               )}

                <div className="card p-6">
                  <h2 className="text-xl font-semibold mb-4">Cambiar Contraseña</h2>
                  <div className="space-y-4 max-w-md">
                    <Input label="Contraseña actual" type="password" />
                    <Input label="Nueva contraseña" type="password" />
                    <Input label="Confirmar contraseña" type="password" />
                    <Button>Actualizar contraseña</Button>
                  </div>
                </div>

                <div className="card p-6">
                  <h2 className="text-xl font-semibold mb-4 text-red-600 dark:text-red-400">
                    Zona de peligro
                  </h2>
                  <Button variant="danger">Eliminar cuenta</Button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
