import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEdit, FiMessageCircle, FiPlus, FiShoppingBag, FiTrash2, FiTruck, FiX } from 'react-icons/fi';
import { Delta, LoadError, Pagination, Panel, Th } from '../../components/admin/AdminUI';
import { Avatar, Bar, PeriodChart, StatusBreakdown, Table, Tiles, percent } from '../../components/admin/SellerCharts';
import Button from '../../components/ui/Button';
import { statsService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { formatDate, formatDateTime } from '../../utils/orders';
import { formatPrice } from '../../utils/pricing';

const PERIOD_LABELS = { 1: 'Hoy', 7: 'Últimos 7 días', 30: 'Últimos 30 días' };
const VIEWS = [['day', 'Diarias'], ['week', 'Semanales'], ['month', 'Mensuales']];
const ACTIVITY_ICONS = { PUBLISHED: FiPlus, EDITED: FiEdit, DELETED: FiTrash2, SALE: FiShoppingBag, CANCELLED: FiX, SHIPPING: FiTruck, REPLY: FiMessageCircle };

const TopProducts = ({ products }) => (
  <Panel title="Más vendidos">
    {products.length === 0 && <p className="muted">Aún no hay ventas.</p>}
    <ol className="space-y-4">
      {products.map((product) => (
        <li key={product.id}>
          <div className="flex justify-between gap-4 mb-1.5">
            <Link to={`/product/${product.slug}`} className="font-medium hover:underline underline-offset-4">{product.name}</Link>
            <span className="tabular-nums whitespace-nowrap"><span className="text-sm muted mr-3">{product.units} u.</span><span className="font-semibold">{formatPrice(product.sales)}</span></span>
          </div>
          <Bar value={product.sales} max={products[0].sales} />
        </li>
      ))}
    </ol>
  </Panel>
);

const RANGES = [['', 'Todo'], ['30', 'Último mes'], ['7', 'Última semana'], ['1', 'Hoy']];

const SellerProducts = ({ id }) => {
  const [days, setDays] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    statsService
      .getSellerProducts(id, { page, days: days || undefined }, { signal: controller.signal })
      .then((response) => {
        setData(response.data.data);
        setError(false);
      })
      .catch((err) => err.name !== 'CanceledError' && setError(true));
    return () => controller.abort();
  }, [id, page, days, attempt]);

  const renderList = () => {
    if (!data) return <div className="skeleton h-72" role="status" aria-label="Cargando productos" />;
    if (data.products.length === 0) return <p className="card p-10 text-center muted">{days ? 'No publicó productos en este periodo.' : 'Aún no ha publicado productos.'}</p>;
    return (
    <div className="card overflow-hidden">
      <Table>
        <thead className="bg-dark-50 dark:bg-dark-950 border-b">
          <tr>
            <Th>Producto</Th>
            <Th>Publicado</Th>
            <Th className="!text-right">Precio</Th>
            <Th className="!text-right">Stock</Th>
            <Th className="!text-right">Unidades vendidas</Th>
            <Th className="!text-right">Ventas</Th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.products.map((product) => (
            <tr key={product.id}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3 min-w-[220px]">
                  <img src={getImageUrl(product.images[0])} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover bg-dark-100 dark:bg-dark-800" />
                  <Link to={`/product/${product.slug}`} className="font-semibold hover:underline underline-offset-4">{product.name}</Link>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(product.createdAt)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatPrice(product.price)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{product.stock}</td>
              <td className="px-4 py-3 text-right tabular-nums">{product.unitsSold}</td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatPrice(product.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Pagination pagination={data.pagination} onChange={setPage} />
    </div>
  );
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-bold">Lo que ha publicado</h2>
        <div role="group" aria-label="Publicado en" className="flex flex-wrap gap-2">
          {RANGES.map(([value, label]) => (
            <Button
              key={label}
              size="sm"
              variant={days === value ? 'primary' : 'outline'}
              aria-pressed={days === value}
              onClick={() => {
                setDays(value);
                setPage(1);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {error ? <LoadError onRetry={() => setAttempt(attempt + 1)} /> : renderList()}
    </section>
  );
};

const Activity = ({ id }) => {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    statsService
      .getSellerActivity(id, { page }, { signal: controller.signal })
      .then((response) => {
        setData(response.data.data);
        setError(false);
      })
      .catch((err) => err.name !== 'CanceledError' && setError(true));
    return () => controller.abort();
  }, [id, page, attempt]);

  if (error) return <LoadError onRetry={() => setAttempt(attempt + 1)} />;

  return (
    <section className="card overflow-hidden">
      <h2 className="font-semibold px-5 pt-5 pb-2">Novedades</h2>
      {!data && <p className="px-5 pb-5 muted">Cargando novedades…</p>}
      {data?.activities.length === 0 && <p className="px-5 pb-5 muted">Aún no hay novedades. Aquí verás lo que publique, venda, envíe y responda.</p>}
      <ul className="divide-y">
        {data?.activities.map(({ id: activityId, type, text, createdAt }) => {
          const Icon = ACTIVITY_ICONS[type];
          return (
            <li key={activityId} className="flex items-start gap-3 px-5 py-3">
              <span className="w-8 h-8 shrink-0 rounded-full bg-dark-100 dark:bg-dark-800 flex items-center justify-center" aria-hidden>{Icon && <Icon size={15} />}</span>
              <div className="min-w-0">
                <p>{text}</p>
                <p className="text-sm muted">{formatDateTime(createdAt)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </section>
  );
};

const SellerDetail = ({ seller, rank, sellers, storeRevenue }) => {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(false);
  const [by, setBy] = useState('day');

  const load = () =>
    statsService
      .getSeller(seller.id)
      .then(({ data }) => {
        setDetail(data.data);
        setError(false);
      })
      .catch(() => setError(true));

  useEffect(() => {
    load();
  }, [seller.id]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar name={seller.name} large />
        <div>
          <h2 className="text-xl font-bold">{seller.name}</h2>
          <Link to="?" className="link">Ver todos los vendedores</Link>
        </div>
      </div>

      <Tiles
        items={[
          ['Ventas', formatPrice(seller.revenue), `${percent(seller.revenue, storeRevenue)} de todas las ventas`],
          ['Unidades vendidas', seller.unitsSold, 'Desde que empezó'],
          ['Productos publicados', seller.products, 'Ahora en el catálogo'],
          ['Puesto en ventas', `${rank} de ${sellers}`, 'Entre todos los vendedores'],
        ]}
      />

      {error && <LoadError onRetry={load} />}
      {!detail && !error && <div className="skeleton h-96" role="status" aria-label="Cargando estadísticas" />}
      {detail && (
        <>
          <dl className="card grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
            {detail.periods.map(({ days, sales, units, previousSales, published }) => (
              <div key={days} className="p-5">
                <dt className="font-semibold">{PERIOD_LABELS[days]}</dt>
                <dd>
                  <p className="text-2xl font-semibold my-1">{formatPrice(sales)}</p>
                  <Delta current={sales} previous={previousSales} days={days} />
                  <p className="text-sm mt-2">{units === 1 ? '1 unidad vendida' : `${units} unidades vendidas`}, {published === 1 ? '1 producto publicado' : `${published} productos publicados`}</p>
                </dd>
              </div>
            ))}
          </dl>
          <Panel
            title="Ventas"
            action={
              <div role="group" aria-label="Agrupar ventas" className="flex flex-wrap justify-end gap-2">
                {VIEWS.map(([key, label]) => (
                  <Button key={key} size="sm" variant={by === key ? 'primary' : 'outline'} aria-pressed={by === key} onClick={() => setBy(key)}>{label}</Button>
                ))}
              </div>
            }
          >
            <PeriodChart key={by} series={detail.series[by]} by={by} />
          </Panel>
        </>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <TopProducts products={seller.topProducts} />
        <Panel title="Estado de los envíos"><StatusBreakdown byStatus={seller.byStatus} /></Panel>
      </div>
      <SellerProducts id={seller.id} />
      <Activity id={seller.id} />
    </div>
  );
};

export default SellerDetail;
