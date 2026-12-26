import { FiMinus, FiPlus } from 'react-icons/fi';

const QuantityStepper = ({ value, min = 1, max = Infinity, onChange, label }) => (
  <div className="inline-flex items-center rounded-lg border border-dark-300 dark:border-dark-700" role="group" aria-label={`Cantidad de ${label}`}>
    <button type="button" className="btn-icon" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Quitar uno">
      <FiMinus size={16} />
    </button>
    <span className="w-8 text-center font-medium tabular-nums" aria-live="polite">{value}</span>
    <button type="button" className="btn-icon" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Agregar uno">
      <FiPlus size={16} />
    </button>
  </div>
);

export default QuantityStepper;
