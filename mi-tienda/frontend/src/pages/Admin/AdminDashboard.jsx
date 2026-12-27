import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowDown, FiArrowUp, FiChevronRight } from 'react-icons/fi';
import { LoadError, PageHeader } from '../../components/admin/AdminUI';
import SalesChart from '../../components/admin/SalesChart';
import Button from '../../components/ui/Button';
import OrderStatusBadge from '../../components/ui/OrderStatusBadge';
import { statsService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/pricing';

const PERIODS = [7, 30, 90];
const OPEN_STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY'];

const Delta = ({ current, previous, days }) => {
  if (!previous) return <p className="text-sm muted">Sin datos de los {days} días anteriores</p>;
  const change = Math.round((current / previous - 1) * 100);
  const Icon = change < 0 ? FiArrowDown : FiArrowUp;

  return (
    <p className="text-sm muted">
      <span className={`font-semibold ${change < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-700 dark:text-green-400'}`}>
        {change !== 0 && <Icon size={14} className="inline mr-1 -mt-0.5" aria-hidden />}
        {change > 0 && '+'}{change}%
      </span>{' '}
      vs. {days} días anteriores
    </p>
  );
};

const Panel = ({ title, action, className = '', children }) => (
  <section className={`card p-5 ${className}`}>
    <div className="flex items-center justify-between gap-4 mb-4">
      <h2 className="font-semibold">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const AdminDashboard = () => {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    statsService
      .get(days, { signal: controller.signal })
      .then(({ data }) => {
        setStats(data.data);
        setStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'CanceledError') setStatus('error');
      });
    return () => controller.abort();
  }, [days, attempt]);

  const renderStats = () => {
    const { current, previous, daily, ordersByStatus, topProducts, lowStock } = stats;
    const tiles = [
      { label: 'Pedidos', key: 'orders', format: (value) => value },
      { label: 'Compra promedio', key: 'averageOrder', format: formatPrice },
      { label: 'Clientes nuevos', key: 'newCustomers', format: (value) => value },
    ];
    const maxSales = topProducts[0]?.sales;

    return (
      // Al cambiar de periodo se conserva lo anterior, atenuado, en vez de saltar
      <div className={`space-y-5 transition-opacity ${status === 'loading' ? 'opacity-50' : ''}`} aria-busy={status === 'loading'}>
        <section className="card grid xl:grid-cols-[1fr_260px]">
          <div className="p-5 min-w-0">
            <h2 className="font-semibold">Ventas</h2>
            <p className="text-4xl md:text-5xl font-semibold tracking-tight mt-1 mb-1">{formatPrice(current.sales)}</p>
            <Delta current={current.sales} previous={previous.sales} days={stats.days} />
            <div className="mt-5">
              {current.orders > 0 ? (
                <SalesChart daily={daily} />
              ) : (
                <p className="py-16 text-center muted">No hubo ventas en este periodo. Aparecerán aquí con el primer pedido.</p>
              )}
            </div>
          </div>
          <dl className="grid sm:grid-cols-3 xl:grid-cols-1 border-t xl:border-t-0 xl:border-l divide-y sm:divide-y-0 sm:divide-x xl:divide-x-0 xl:divide-y">
            {tiles.map(({ label, key, format }) => (
              <div key={key} className="p-5 flex flex-col justify-center">
                <dt className="font-semibold">{label}</dt>
                <dd>
                  <p className="text-2xl font-semibold my-1">{format(current[key])}</p>
                  <Delta current={current[key]} previous={previous[key]} days={stats.days} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="grid gap-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
          <Panel title="Más vendidos" className="lg:row-span-2">
            {topProducts.length === 0 && <p className="muted">Aún no hay ventas en este periodo.</p>}
            <ol className="space-y-5">
              {topProducts.map((product) => (
                <li key={product.id}>
                  <div className="flex justify-between gap-4">
                    <Link to={`/product/${product.slug}`} className="font-medium hover:underline underline-offset-4">{product.name}</Link>
                    <span className="font-semibold tabular-nums">{formatPrice(product.sales)}</span>
                  </div>
                  <div className="h-2 my-1.5 bg-primary-600 dark:bg-primary-400 rounded-r" style={{ width: `${(product.sales / maxSales) * 100}%` }} />
                  <p className="text-sm muted">{product.units === 1 ? '1 unidad' : `${product.units} unidades`}</p>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Pedidos por atender">
            <ul className="divide-y -my-2">
              {OPEN_STATUSES.map((key) => (
                <li key={key}>
                  <Link to={`/admin/orders?status=${key}`} className="flex items-center gap-3 min-h-[48px] group">
                    <OrderStatusBadge status={key} />
                    <span className="ml-auto text-lg font-semibold tabular-nums">{ordersByStatus[key] ?? 0}</span>
                    <FiChevronRight className="muted group-hover:translate-x-0.5 transition-transform" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Inventario bajo" action={<Link to="/admin/products" className="link text-sm">Ver productos</Link>}>
            {lowStock.count === 0 && <p className="muted">Todos los productos tienen más de 5 unidades.</p>}
            <ul className="divide-y -my-2">
              {lowStock.products.map((product) => (
                <li key={product.id} className="flex items-center gap-3 py-2">
                  <img src={getImageUrl(product.images[0])} alt="" className="w-10 h-10 rounded-md object-cover bg-dark-100 dark:bg-dark-800" />
                  <span className="flex-1 min-w-0 truncate">{product.name}</span>
                  <span className={`font-semibold ${product.stock === 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
                    {product.stock === 0 ? 'Agotado' : `${product.stock} en stock`}
                  </span>
                </li>
              ))}
            </ul>
            {lowStock.count > lowStock.products.length && <p className="muted text-sm mt-4">Y {lowStock.count - lowStock.products.length} más.</p>}
          </Panel>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Resumen">
        <div role="group" aria-label="Periodo" className="flex gap-2">
          {PERIODS.map((period) => (
            <Button key={period} size="sm" variant={days === period ? 'primary' : 'outline'} aria-pressed={days === period} onClick={() => setDays(period)}>
              {period} días
            </Button>
          ))}
        </div>
      </PageHeader>
      {status === 'error' && <LoadError onRetry={() => setAttempt(attempt + 1)} />}
      {status !== 'error' && (stats ? renderStats() : <div className="skeleton h-96" role="status" aria-label="Cargando resumen" />)}
    </>
  );
};

export default AdminDashboard;
