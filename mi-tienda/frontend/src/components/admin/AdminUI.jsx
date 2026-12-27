import { useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import Button from '../ui/Button';

export const PageHeader = ({ title, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    {children}
  </div>
);

export const SearchBox = ({ label, onSearch }) => {
  const [value, setValue] = useState('');

  return (
    <form
      role="search"
      className="relative w-full sm:w-80"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(value.trim());
      }}
    >
      <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-500" aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        className="input pl-10"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (!e.target.value) onSearch(''); // la ✕ del navegador limpia la búsqueda
        }}
      />
    </form>
  );
};

export const Pagination = ({ pagination, onChange }) =>
  pagination?.totalPages > 1 && (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4 px-4 py-3 border-t">
      <span className="text-sm muted tabular-nums">Página {pagination.page} de {pagination.totalPages}</span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => onChange(pagination.page - 1)} disabled={!pagination.hasPrevPage}>Anterior</Button>
        <Button size="sm" variant="outline" onClick={() => onChange(pagination.page + 1)} disabled={!pagination.hasNextPage}>Siguiente</Button>
      </div>
    </nav>
  );

export const LoadError = ({ onRetry }) => (
  <div className="card p-8 text-center">
    <p className="mb-4">No pudimos cargar los datos. Revisa tu conexión e inténtalo de nuevo.</p>
    <Button onClick={onRetry}>Reintentar</Button>
  </div>
);

export const Th = ({ children, className = '' }) => (
  <th scope="col" className={`px-4 py-3 text-left text-sm font-semibold whitespace-nowrap ${className}`}>{children}</th>
);
