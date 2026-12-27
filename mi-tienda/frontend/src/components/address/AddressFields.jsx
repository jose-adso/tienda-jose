import { useId } from 'react';
import { DEPARTMENTS } from '../../utils/departments';
import Input from '../ui/Input';

// Campos no controlados: el formulario que los contiene los lee con FormData
const AddressFields = ({ defaults = {}, withName = true }) => {
  const id = useId();

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {withName && <Input label="Quién recibe" name="name" defaultValue={defaults.name} autoComplete="name" maxLength={200} wrapperClassName="sm:col-span-2" required />}
      <Input label="Dirección de residencia" name="address" defaultValue={defaults.address} autoComplete="street-address" maxLength={200} wrapperClassName="sm:col-span-2" required />
      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">Departamento</label>
        <select id={id} name="department" defaultValue={defaults.department ?? ''} autoComplete="address-level1" className="input" required>
          <option value="" disabled>Elige uno</option>
          {DEPARTMENTS.map((department) => (
            <option key={department}>{department}</option>
          ))}
        </select>
      </div>
      <Input label="Municipio" name="city" defaultValue={defaults.city} autoComplete="address-level2" maxLength={200} required />
    </div>
  );
};

export default AddressFields;
