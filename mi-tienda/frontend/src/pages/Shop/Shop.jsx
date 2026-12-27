import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSliders } from 'react-icons/fi';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton } from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { useFavorites } from '../../context/FavoritesContext';
import { categoryService, productService } from '../../services/api';

const sortOptions = {
  newest: { label: 'Más recientes', params: { sortBy: 'createdAt', order: 'desc' } },
  'price-asc': { label: 'Precio: menor a mayor', params: { sortBy: 'price', order: 'asc' } },
  'price-desc': { label: 'Precio: mayor a menor', params: { sortBy: 'price', order: 'desc' } },
  name: { label: 'Nombre: A a Z', params: { sortBy: 'name', order: 'asc' } },
};

const gridClass = 'grid grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10';

const Filters = ({ categories, filters, setFilters }) => {
  const options = [{ id: 'all', slug: '', name: 'Todas' }, ...categories];

  const handlePrice = (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setFilters({ minPrice: data.get('minPrice'), maxPrice: data.get('maxPrice') });
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-semibold mb-2">Categoría</h2>
        <ul>
          {options.map(({ id, slug, name, _count }) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={filters.category === slug}
                onClick={() => setFilters({ category: slug })}
                className={`w-full min-h-[44px] px-3 -mx-3 flex items-center justify-between rounded-lg text-left hover:bg-dark-100 dark:hover:bg-dark-900 ${
                  filters.category === slug ? 'font-semibold bg-dark-100 dark:bg-dark-900' : ''
                }`}
              >
                {name}
                {_count && <span className="muted font-normal tabular-nums">{_count.products}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* `key` reinicia los campos cuando se limpian los filtros */}
      <form onSubmit={handlePrice} key={`${filters.minPrice}-${filters.maxPrice}`}>
        <h2 className="font-semibold mb-3">Precio</h2>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <Input label="Mínimo" name="minPrice" type="number" min="0" defaultValue={filters.minPrice} />
          <Input label="Máximo" name="maxPrice" type="number" min="0" defaultValue={filters.maxPrice} />
        </div>
        <Button type="submit" variant="secondary" fullWidth>Aplicar precio</Button>
      </form>

      <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
        <input
          type="checkbox"
          checked={filters.favorites}
          onChange={(e) => setFilters({ favorites: e.target.checked ? '1' : '' })}
          className="w-5 h-5 accent-dark-950 dark:accent-white"
        />
        Solo mis favoritos
      </label>
    </div>
  );
};

const Shop = () => {
  const { favorites } = useFavorites();
  // La URL es la única fuente de los filtros: así funcionan los enlaces, "atrás" y compartir
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ products: [], pagination: { total: 0, totalPages: 1 } });
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const get = (key) => searchParams.get(key) || '';
  const filters = {
    category: get('category'),
    search: get('search'),
    minPrice: get('minPrice'),
    maxPrice: get('maxPrice'),
    favorites: get('favorites') === '1',
  };
  const sort = sortOptions[get('sort')] ? get('sort') : 'newest';
  const page = Math.max(1, parseInt(get('page'), 10) || 1);

  const setFilters = (changes) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setSearchParams(next);
  };

  useEffect(() => {
    categoryService
      .getAll()
      .then(({ data }) => setCategories(data.data.categories))
      .catch((error) => console.error('Error cargando categorías:', error));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    productService
      .getAll(
        {
          page,
          limit: 12,
          category: filters.category || undefined,
          search: filters.search || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          ...sortOptions[sort].params,
        },
        { signal: controller.signal }
      )
      .then(({ data }) => {
        setResult(data.data);
        setStatus('ready');
      })
      .catch((error) => {
        if (error.name !== 'CanceledError') setStatus('error');
      });
    return () => controller.abort();
  }, [page, sort, attempt, filters.category, filters.search, filters.minPrice, filters.maxPrice]);

  const products = filters.favorites ? favorites : result.products;
  const total = filters.favorites ? favorites.length : result.pagination.total;
  const isReady = filters.favorites || status === 'ready';
  const hasFilters = Object.values(filters).some(Boolean);
  const categoryName = categories.find((category) => category.slug === filters.category)?.name;

  let title = categoryName || 'Todos los productos';
  if (filters.search) title = `Resultados para “${filters.search}”`;
  if (filters.favorites) title = 'Mis favoritos';

  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', nextPage);
    setSearchParams(next);
    window.scrollTo(0, 0);
  };

  return (
    <div className="container-custom py-8 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="heading-2">{title}</h1>
          <p className="muted mt-1" aria-live="polite">
            {isReady ? (total === 1 ? '1 producto' : `${total} productos`) : 'Cargando…'}
            {hasFilters && (
              <button type="button" onClick={() => setSearchParams({})} className="link ml-3">
                Quitar filtros
              </button>
            )}
          </p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <Button variant="outline" icon={<FiSliders />} onClick={() => setShowFilters(true)} className="lg:!hidden flex-1">
            Filtros
          </Button>
          <select aria-label="Ordenar por" value={sort} onChange={(e) => setFilters({ sort: e.target.value })} className="input flex-1 sm:w-56">
            {Object.entries(sortOptions).map(([value, { label }]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-10">
        <aside className="hidden lg:block w-60 shrink-0" aria-label="Filtros">
          <Filters categories={categories} filters={filters} setFilters={setFilters} />
        </aside>

        <div className="flex-1 min-w-0">
          {!isReady && status === 'loading' && <ProductGridSkeleton count={9} className={gridClass} />}
          {!isReady && status === 'error' && (
            <div className="card p-8 text-center">
              <p className="mb-4">No pudimos cargar los productos. Revisa tu conexión e inténtalo de nuevo.</p>
              <Button onClick={() => setAttempt(attempt + 1)}>Reintentar</Button>
            </div>
          )}
          {isReady && products.length === 0 && (
            <div className="card p-10 text-center">
              <p className="mb-4">
                {filters.favorites ? 'Guarda productos con el corazón y aparecerán aquí.' : 'Ningún producto coincide con estos filtros.'}
              </p>
              <Button onClick={() => setSearchParams({})}>Ver todos los productos</Button>
            </div>
          )}
          {isReady && products.length > 0 && (
            <div className={gridClass}>
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {isReady && !filters.favorites && result.pagination.totalPages > 1 && (
            <nav aria-label="Paginación" className="flex items-center justify-center gap-4 mt-12">
              <Button variant="outline" onClick={() => changePage(page - 1)} disabled={page <= 1}>Anterior</Button>
              <span className="tabular-nums">Página {page} de {result.pagination.totalPages}</span>
              <Button variant="outline" onClick={() => changePage(page + 1)} disabled={page >= result.pagination.totalPages}>Siguiente</Button>
            </nav>
          )}
        </div>
      </div>

      <Modal isOpen={showFilters} onClose={() => setShowFilters(false)} title="Filtros">
        <Filters categories={categories} filters={filters} setFilters={setFilters} />
        <Button fullWidth className="mt-6" onClick={() => setShowFilters(false)}>Ver resultados</Button>
      </Modal>
    </div>
  );
};

export default Shop;
