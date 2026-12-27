import { useEffect, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';
import AddressFields from '../../components/address/AddressFields';
import AddressText from '../../components/address/AddressText';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { addressService } from '../../services/api';

const AddressesTab = () => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(null); // dirección en edición, o {} si es nueva
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await addressService.getAll();
      setAddresses(data.data.addresses);
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (request, message) => {
    setSaving(true);
    try {
      await request;
      toast.success(message);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos guardar el cambio');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const address = Object.fromEntries(new FormData(e.currentTarget));
    run(editing.id ? addressService.update(editing.id, address) : addressService.create(address), 'Dirección guardada');
  };

  const handleDelete = (address) => {
    if (window.confirm(`¿Eliminar la dirección ${address.address}?`)) run(addressService.delete(address.id), 'Dirección eliminada');
  };

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="mb-4">No pudimos cargar tus direcciones.</p>
        <Button onClick={load}>Reintentar</Button>
      </div>
    );
  }
  if (!addresses) return <p className="muted">Cargando direcciones…</p>;

  if (editing) {
    return (
      <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
        <h2 className="heading-3">{editing.id ? 'Editar dirección' : 'Nueva dirección'}</h2>
        <AddressFields defaults={{ name: user.name, ...editing }} />
        <div className="flex gap-3">
          <Button type="submit" isLoading={saving}>Guardar dirección</Button>
          <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      {addresses.length === 0 && <p className="muted">Aún no tienes direcciones. Agrega una para no escribirla en cada compra.</p>}
      <ul className="grid md:grid-cols-2 gap-4">
        {addresses.map((address) => (
          <li key={address.id} className="card p-5 flex flex-col">
            {address.isDefault && <p className="font-semibold mb-2">Predeterminada</p>}
            <div className="mb-4"><AddressText address={address} /></div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Button size="sm" variant="outline" aria-label={`Editar ${address.address}`} onClick={() => setEditing(address)}>Editar</Button>
              <Button size="sm" variant="outline" aria-label={`Eliminar ${address.address}`} disabled={saving} onClick={() => handleDelete(address)}>Eliminar</Button>
              {!address.isDefault && (
                <Button size="sm" variant="outline" disabled={saving} onClick={() => run(addressService.update(address.id, { ...address, isDefault: true }), 'Dirección predeterminada actualizada')}>
                  Usar por defecto
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Button icon={<FiPlus />} onClick={() => setEditing({})}>Agregar dirección</Button>
    </div>
  );
};

export default AddressesTab;
