import { useState } from 'react';
import { ORDER_STATUS } from '../../utils/orders';
import { formatPrice } from '../../utils/pricing';
import { compact, getTicks } from './SalesChart';

const units = (count) => (count === 1 ? '1 unidad' : `${count} unidades`);

// `start` es AAAA-MM-DD: leerlo en UTC evita que se muestre el día anterior
const formatStart = (start, options) => new Date(start).toLocaleDateString('es-CO', { ...options, timeZone: 'UTC' }).replace('.', '');
const longDay = (start) => formatStart(start, { day: 'numeric', month: 'long' });

const PERIODS = {
  day: { name: 'día', axis: (start) => formatStart(start, { day: 'numeric', month: 'short' }), title: longDay, labelEvery: 7 },
  week: { name: 'semana', axis: (start) => formatStart(start, { day: 'numeric', month: 'short' }), title: (start) => `Semana del ${longDay(start)}`, labelEvery: 3 },
  month: { name: 'mes', axis: (start) => formatStart(start, { month: 'short' }), title: (start) => formatStart(start, { month: 'long', year: 'numeric' }), labelEvery: 1 },
};

// Ventas por día, semana o mes: `by` da el tamaño de cada barra
export const PeriodChart = ({ series, by }) => {
  const { name, axis, title, labelEvery } = PERIODS[by];
  const [active, setActive] = useState(null);
  const ticks = getTicks(Math.max(...series.map(({ sales }) => sales)));
  const top = ticks.at(-1) || 1;
  const point = series[active];

  const handleKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive(Math.min(series.length - 1, Math.max(0, (active ?? series.length - 1) + step)));
  };

  return (
    <>
      <div className="relative pt-3">
        <div
          role="img"
          tabIndex={0}
          aria-label={`Ventas por ${name}. Usa las flechas izquierda y derecha para recorrerlas.`}
          className="relative h-56 ml-14"
          onKeyDown={handleKey}
          onFocus={() => setActive((current) => current ?? series.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <div key={tick} className="absolute inset-x-0 border-t" style={{ bottom: `${(tick / top) * 100}%` }}>
              <span className="absolute right-full mr-2.5 -translate-y-1/2 text-xs muted tabular-nums">${compact.format(tick)}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex">
            {series.map(({ start, sales }, i) => (
              <div key={start} className="flex-1 flex items-end justify-center" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
                <div
                  className={`w-3/5 max-w-[44px] rounded-t transition-opacity bg-primary-600 dark:bg-primary-400 ${active === null || active === i ? '' : 'opacity-40'}`}
                  style={{ height: `${(sales / top) * 100}%` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex ml-14 mt-2" aria-hidden>
          {series.map(({ start }, i) => (
            // Se cuentan desde el final para que el periodo actual siempre tenga etiqueta
            <span key={start} className="flex-1 min-w-0 flex justify-center text-xs muted whitespace-nowrap">{(series.length - 1 - i) % labelEvery === 0 && axis(start)}</span>
          ))}
        </div>
        {point && (
          <div
            aria-live="polite"
            className="absolute top-0 z-10 pointer-events-none card px-3 py-2 shadow-lg whitespace-nowrap"
            style={active < series.length / 2 ? { left: `calc(3.5rem + (100% - 3.5rem) * ${(active + 0.85) / series.length})` } : { right: `calc((100% - 3.5rem) * ${1 - (active + 0.15) / series.length})` }}
          >
            <p className="font-bold">{formatPrice(point.sales)}</p>
            <p className="text-sm muted"><span className="inline-block first-letter:uppercase">{title(point.start)}</span>, {units(point.units)}</p>
          </div>
        )}
      </div>
      <details className="mt-3">
        <summary className="link cursor-pointer text-sm w-fit">Ver como tabla</summary>
        <div className="mt-3 max-h-64 overflow-y-auto" tabIndex={0} role="region" aria-label={`Tabla de ventas por ${name}`}>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b">
              <th scope="col" className="py-2 text-left capitalize">{name}</th>
              <th scope="col" className="py-2 text-right">Unidades</th>
              <th scope="col" className="py-2 text-right">Ventas</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {[...series].reverse().map((item) => (
              <tr key={item.start}>
                <td className="py-2"><span className="inline-block first-letter:uppercase">{title(item.start)}</span></td>
                <td className="py-2 text-right">{item.units}</td>
                <td className="py-2 text-right">{formatPrice(item.sales)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </details>
    </>
  );
};

// Una barra repartida por estado; la lista da nombre y cantidad, para no depender del color
export const StatusBreakdown = ({ byStatus }) => {
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  if (total === 0) return <p className="muted">Aún no hay envíos.</p>;

  return (
    <>
      <div className="flex gap-0.5 h-3 mb-4 rounded overflow-hidden" aria-hidden>
        {Object.entries(ORDER_STATUS).map(([key, { dot }]) => byStatus[key] > 0 && <div key={key} className={dot} style={{ flexGrow: byStatus[key], flexBasis: 0, minWidth: 3 }} />)}
      </div>
      <ul className="divide-y">
        {Object.entries(ORDER_STATUS).map(([key, { label, dot }]) => (
          <li key={key} className="flex items-center gap-2.5 py-2">
            <span className={`w-2 h-2 rounded-full ${dot}`} aria-hidden />
            {label}
            <span className="ml-auto font-semibold tabular-nums">{byStatus[key] ?? 0}</span>
            <span className="w-12 text-right text-sm muted tabular-nums">{Math.round(((byStatus[key] ?? 0) / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </>
  );
};

export const Bar = ({ value, max }) => (
  <div className="h-2 rounded-r bg-primary-600 dark:bg-primary-400" style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} aria-hidden />
);

// Tendencia de los últimos meses. Cada una usa su propia escala: muestra la forma, no el tamaño
export const Sparkline = ({ monthly }) => {
  const max = Math.max(...monthly.map(({ sales }) => sales)) || 1;
  const points = monthly.map(({ sales }, i) => `${2 + i * 18},${26 - (sales / max) * 24}`);
  return (
    <svg width="94" height="28" aria-hidden className="block">
      <polyline points={points.join(' ')} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-primary-600 dark:stroke-primary-400" />
    </svg>
  );
};

export const Avatar = ({ name, large = false }) => (
  <span className={`${large ? 'w-12 h-12 text-lg' : 'w-9 h-9 text-sm'} shrink-0 rounded-full bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200 font-semibold flex items-center justify-center`} aria-hidden>
    {name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase()}
  </span>
);

export const Tiles = ({ items }) => (
  <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
    {items.map(([label, value, note]) => (
      <div key={label} className="card p-5">
        <dt className="font-semibold">{label}</dt>
        <dd>
          <p className="text-2xl font-semibold mt-1">{value}</p>
          <p className="text-sm muted mt-1">{note}</p>
        </dd>
      </div>
    ))}
  </dl>
);

export const Table = ({ children }) => (
  <div className="relative overflow-x-auto">
    <table className="w-full min-w-[640px]">{children}</table>
  </div>
);

export const percent = (part, total) => (total > 0 ? `${((part / total) * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })}%` : '0%');
