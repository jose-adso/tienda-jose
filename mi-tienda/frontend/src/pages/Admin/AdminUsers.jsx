import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { LoadError, PageHeader, Pagination, SearchBox, Th } from '../../components/admin/AdminUI';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/api';
import { formatDate } from '../../utils/orders';
import { ROLES, getRoleLabel } from '../../utils/roles';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  // El servidor aplica la misma regla: solo un superadministrador gestiona a otros
  const isSuperAdmin = currentUser.role === 'SUPERADMIN';
  const assignableRoles = ROLES.filter((role) => isSuperAdmin || role !== 'SUPERADMIN');

  const load = async (signal) => {
    try {
      const response = await userService.getAll({ page, search: search || undefined }, { signal });
      setData(response.data.data);
      setError(false);
    } catch (err) {
      if (err.name !== 'CanceledError') setError(true);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [page, search]);

  const handleRoleChange = async (user, role) => {
    if (!window.confirm(`¿Cambiar el rol de ${user.name} a ${getRoleLabel(role)}?`)) return;
    try {
      await userService.updateRole(user.id, role);
      toast.success(`${user.name} ahora es ${getRoleLabel(role).toLowerCase()}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo cambiar el rol');
    }
    load();
  };

  return (
    <>
      <PageHeader title="Usuarios">
        <SearchBox
          label="Nombre o email"
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </PageHeader>

      {error && <LoadError onRetry={() => load()} />}
      {!data && !error && <div className="skeleton h-96" role="status" aria-label="Cargando usuarios" />}
      {data && !error && data.users.length === 0 && <p className="card p-10 text-center muted">Ningún usuario coincide con la búsqueda.</p>}

      {data && !error && data.users.length > 0 && (
        <div className="card overflow-hidden">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead className="bg-dark-50 dark:bg-dark-950 border-b">
                <tr>
                  <Th>Usuario</Th>
                  <Th>Registro</Th>
                  <Th className="!text-right">Pedidos</Th>
                  <Th>Rol</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.users.map((user) => {
                  const canEdit = user.id !== currentUser.id && (isSuperAdmin || user.role !== 'SUPERADMIN');
                  return (
                    <tr key={user.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-sm muted">{user.email}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{user._count.orders}</td>
                      <td className="px-4 py-3">
                        {canEdit ? (
                          <select aria-label={`Rol de ${user.name}`} className="input !w-52" value={user.role} onChange={(e) => handleRoleChange(user, e.target.value)}>
                            {assignableRoles.map((role) => (
                              <option key={role} value={role}>{getRoleLabel(role)}</option>
                            ))}
                          </select>
                        ) : (
                          <>{getRoleLabel(user.role)}{user.id === currentUser.id && <span className="muted"> (tú)</span>}</>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </div>
      )}
    </>
  );
};

export default AdminUsers;
