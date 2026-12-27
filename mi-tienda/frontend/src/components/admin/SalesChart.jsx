import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../../utils/pricing';

const HEIGHT = 240;
const PAD = { top: 12, right: 12, bottom: 28, left: 52 };

export const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });

// `date` es AAAA-MM-DD: leerlo en UTC evita que se muestre el día anterior
const formatDay = (date, options = { day: 'numeric', month: 'short' }) =>
  new Date(date).toLocaleDateString('es-CO', { ...options, timeZone: 'UTC' });

// Escala con marcas redondas: 1, 2 o 5 × 10ⁿ
export const getTicks = (max) => {
  if (max <= 0) return [0];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((factor) => factor * power >= rough) * power;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
};

const SalesChart = ({ daily }) => {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Al cambiar de periodo, el día señalado puede no existir
  useEffect(() => setActive(null), [daily.length]);

  const ticks = getTicks(Math.max(...daily.map((day) => day.sales)));
  const top = ticks.at(-1) || 1;
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const baseline = HEIGHT - PAD.bottom;
  const x = (i) => PAD.left + (i / (daily.length - 1)) * plotWidth;
  const y = (value) => baseline - (value / top) * (baseline - PAD.top);

  const line = daily.map((day, i) => `${i ? 'L' : 'M'}${x(i)},${y(day.sales)}`).join('');
  const labelEvery = Math.ceil(daily.length / Math.max(2, Math.floor(plotWidth / 80)));
  const point = active === null ? null : daily[active];

  const handlePointer = (e) => {
    const { left } = e.currentTarget.getBoundingClientRect();
    const index = Math.round(((e.clientX - left - PAD.left) / plotWidth) * (daily.length - 1));
    setActive(Math.min(daily.length - 1, Math.max(0, index)));
  };

  const handleKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive(Math.min(daily.length - 1, Math.max(0, (active ?? daily.length - 1) + step)));
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label="Ventas por día. Usa las flechas izquierda y derecha para recorrer los días."
            className="block touch-pan-y"
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive((current) => current ?? daily.length - 1)}
            onBlur={() => setActive(null)}
            onKeyDown={handleKey}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-dark-200 dark:stroke-dark-800" />
                <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-dark-600 dark:fill-dark-400 text-xs tabular-nums">
                  ${compact.format(tick)}
                </text>
              </g>
            ))}
            {daily.map((day, i) =>
              // Se cuentan desde hoy para que la última fecha siempre tenga etiqueta
              (daily.length - 1 - i) % labelEvery === 0 && x(i) >= PAD.left + 16 ? (
                <text key={day.date} x={x(i)} y={HEIGHT - 8} textAnchor={i === daily.length - 1 ? 'end' : 'middle'} className="fill-dark-600 dark:fill-dark-400 text-xs">
                  {formatDay(day.date)}
                </text>
              ) : null
            )}
            <path d={`${line}L${x(daily.length - 1)},${baseline}L${x(0)},${baseline}Z`} className="fill-primary-600/10 dark:fill-primary-400/10" />
            <path d={line} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-primary-600 dark:stroke-primary-400" />
            {point && (
              <>
                <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={baseline} className="stroke-dark-400" />
                <circle cx={x(active)} cy={y(point.sales)} r="5" strokeWidth="2" className="fill-primary-600 dark:fill-primary-400 stroke-white dark:stroke-dark-900" />
              </>
            )}
          </svg>
        )}
        {point && (
          <div
            aria-live="polite"
            className="absolute top-0 pointer-events-none card px-3 py-2 shadow-lg whitespace-nowrap"
            style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
          >
            <p className="font-bold">{formatPrice(point.sales)}</p>
            <p className="text-sm muted">
              {formatDay(point.date, { weekday: 'short', day: 'numeric', month: 'short' })}, {point.orders === 1 ? '1 pedido' : `${point.orders} pedidos`}
            </p>
          </div>
        )}
      </div>

      <details className="mt-3">
        <summary className="link cursor-pointer text-sm w-fit">Ver como tabla</summary>
        <div className="mt-3 max-h-64 overflow-y-auto" tabIndex={0} role="region" aria-label="Tabla de ventas por día">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b">
                <th scope="col" className="py-2 text-left">Día</th>
                <th scope="col" className="py-2 text-right">Pedidos</th>
                <th scope="col" className="py-2 text-right">Ventas</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[...daily].reverse().map((day) => (
                <tr key={day.date}>
                  <td className="py-2">{formatDay(day.date)}</td>
                  <td className="py-2 text-right">{day.orders}</td>
                  <td className="py-2 text-right">{formatPrice(day.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
};

export default SalesChart;
