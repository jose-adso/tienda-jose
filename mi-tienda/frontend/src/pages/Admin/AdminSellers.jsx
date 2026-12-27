import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoadError, PageHeader, Panel, Th } from '../../components/admin/AdminUI';
import { Avatar, Bar, PeriodChart, Sparkline, StatusBreakdown, Table, Tiles, percent } from '../../components/admin/SellerCharts';
import { statsService } from '../../services/api';
import { formatPrice } from '../../utils/pricing';
import SellerDetail from './SellerDetail';

const sumOf = (list, key) => list.reduce((sum, item) => sum + item[key], 0);

// Todos los vendedores como si fueran uno, para los gráficos generales
const combine = (sellers) => ({
  monthly: sellers[0].monthly.map(({ start }, i) => ({ start, sales: sumOf(sellers.map(({ monthly }) => monthly[i]), 'sales'), units: sumOf(sellers.map(({ monthly }) => monthly[i]), 'units') })),
  byStatus: sellers.reduce((all, { byStatus }) => {
    for (const [status, count] of Object.entries(byStatus)) all[status] = (all[status] ?? 0) + count;
    return all;
  }, {}),
});

const Ranking = ({ sellers, revenue }) => (
  <div className="card overflow-hidden">
    <Table>
      <thead className="bg-dark-50 dark:bg-dark-950 border-b">
        <tr>
          <Th>Vendedor</Th>
          <Th className="!text-right">Publicados</Th>
          <Th className="!text-right">Unidades</Th>
          <Th>Últimos 6 meses</Th>
          <Th className="w-2/5">Ventas</Th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {sellers.map((seller) => (
          <tr key={seller.id}>
            <td className="px-4 py-3">
              <Link to={`?seller=${seller.id}`} className="flex items-center gap-3 font-semibold hover:underline underline-offset-4">
                <Avatar name={seller.name} />
                {seller.name}
              </Link>
            </td>
            <td className="px-4 py-3 text-right tabular-nums">{seller.products}</td>
            <td className="px-4 py-3 text-right tabular-nums">{seller.unitsSold}</td>
            <td className="px-4 py-3"><Sparkline monthly={seller.monthly} /></td>
            <td className="px-4 py-3">
              <p className="flex justify-between gap-4 mb-1.5 tabular-nums">
                <span className="font-semibold">{formatPrice(seller.revenue)}</span>
                <span className="text-sm muted">{percent(seller.revenue, revenue)}</span>
              </p>
              <Bar value={seller.revenue} max={sellers[0].revenue} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  </div>
);

const AdminSellers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sellers, setSellers] = useState(null);
  const [error, setError] = useState(false);
  const selected = sellers?.find(({ id }) => id === searchParams.get('seller'));

  const [revenue, unitsSold, products] = ['revenue', 'unitsSold', 'products'].map((key) => sumOf(sellers ?? [], key));

  const all = sellers?.length > 0 && combine(sellers);

  const load = () =>
    statsService
      .getSellers()
      .then(({ data }) => {
        setSellers(data.data.sellers);
        setError(false);
      })
      .catch(() => setError(true));

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <PageHeader title="Vendedores">
        {sellers && (
          <select aria-label="Filtrar por vendedor" className="input sm:!w-72" value={selected?.id ?? ''} onChange={(e) => setSearchParams(e.target.value ? { seller: e.target.value } : {})}>
            <option value="">Todos los vendedores</option>
            {sellers.map(({ id, name }) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        )}
      </PageHeader>
      <p className="muted mb-5">Las ventas suman todos los pedidos no cancelados, sin IVA ni envío. El mes actual va hasta hoy.</p>

      {error && <LoadError onRetry={load} />}
      {!sellers && !error && <div className="skeleton h-96" role="status" aria-label="Cargando vendedores" />}
      {sellers?.length === 0 && <p className="card p-10 text-center muted">Aún no hay vendedores. Asigna ese rol en Usuarios.</p>}

      {selected && <SellerDetail key={selected.id} seller={selected} rank={sellers.indexOf(selected) + 1} sellers={sellers.length} storeRevenue={revenue} />}

      {!selected && sellers?.length > 0 && (
        <div className="space-y-5">
          <Tiles
            items={[
              ['Ventas', formatPrice(revenue), 'De todos los vendedores'],
              ['Unidades vendidas', unitsSold, `De ${products} productos publicados`],
              ['Vendedores', sellers.length, `${sellers.filter((seller) => seller.unitsSold > 0).length} con ventas`],
              ['Primero en ventas', sellers[0].name, `${percent(sellers[0].revenue, revenue)} del total`],
            ]}
          />
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <Panel title="Ventas por mes" className="min-w-0"><PeriodChart series={all.monthly} by="month" /></Panel>
            <Panel title="Estado de los envíos"><StatusBreakdown byStatus={all.byStatus} /></Panel>
          </div>
          <Ranking sellers={sellers} revenue={revenue} />
        </div>
      )}
    </>
  );
};

export default AdminSellers;
