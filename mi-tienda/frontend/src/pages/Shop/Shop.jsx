'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiFilter, FiGrid, FiList, FiX } from 'react-icons/fi';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton, ProductGridSkeleton } from '../../components/ui/SkeletonLoader';
import { useFavorites } from '../../context/FavoritesContext';
import { productService, categoryService } from '../../services/api';
import Button from '../../components/ui/Button';

const Shop = () => {
  const retryTimeoutRef = useRef(null);
  const { favorites } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Paginación y filtros
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filtros
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || ''
  );
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get('search') || ''
  );
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [priceRange, setPriceRange] = useState({
    min: searchParams.get('minPrice') || '',
    max: searchParams.get('maxPrice') || '',
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const favoriteIds = new Set(favorites.map((favorite) => favorite.id));
  const displayedProducts = products.filter((product) =>
    !showFavoritesOnly || favoriteIds.has(product.id)
  );

  // Cargar categorías
  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      try {
        const response = await categoryService.getAll({ signal: controller.signal });
        setCategories(response.data.data.categories);
      } catch (error) {
        if (error.name === 'CanceledError') {
          return;
        }
        console.error('Error fetching categories:', error);
      }
    };

    fetchCategories();

    return () => controller.abort();
  }, []);

  // Cargar productos
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async (retryCount = 0) => {
      const isInitialLoad = products.length === 0;

      try {
        // Solo mostrar loading en la carga inicial
        if (isInitialLoad) {
          setLoading(true);
        }

        const params = {
          page: currentPage,
          limit: 12,
          category: selectedCategory || undefined,
          search: searchQuery || undefined,
          sortBy,
          minPrice: priceRange.min || undefined,
          maxPrice: priceRange.max || undefined,
        };

        const response = await productService.getAll(params, { signal: controller.signal });
        console.log('Productos obtenidos:', response.data.data.products.length);
        setProducts(response.data.data.products);
        setTotalPages(response.data.data.pagination.totalPages);
        setTotal(response.data.data.pagination.total);
      } catch (error) {
        if (error.name === 'CanceledError') {
          return;
        }
        console.error('Error fetching products:', error);

        const status = error.response?.status;
        const shouldRetry = retryCount < 3 && status !== 429;

        if (shouldRetry) {
          const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.log(`Reintentando en ${delay}ms... (${retryCount + 1}/3)`);
          retryTimeoutRef.current = setTimeout(() => {
            retryTimeoutRef.current = null;
            fetchProducts(retryCount + 1);
          }, delay);
          return;
        }

        if (status === 429) {
          console.warn('Se evitó reintentar por rate limit (429).');
        }

        // Si hay error y es la carga inicial, mostrar mensaje de error
        if (isInitialLoad) {
          setProducts([]);
        }
        // Si ya había productos, mantenerlos visibles
      } finally {
        setLoading(false);
      }
    };

    retryTimeoutRef.current && clearTimeout(retryTimeoutRef.current);
    retryTimeoutRef.current = null;
    fetchProducts();

    return () => {
      controller.abort();

      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, [currentPage, selectedCategory, searchQuery, sortBy, priceRange.min, priceRange.max]);

  // Actualizar URL cuando cambian los filtros
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category', selectedCategory);
    if (searchQuery) params.set('search', searchQuery);
    if (sortBy !== 'createdAt') params.set('sortBy', sortBy);
    if (priceRange.min) params.set('minPrice', priceRange.min);
    if (priceRange.max) params.set('maxPrice', priceRange.max);
    if (currentPage > 1) params.set('page', currentPage.toString());

    setSearchParams(params, { replace: true });
  }, [selectedCategory, searchQuery, sortBy, priceRange, currentPage, setSearchParams]);

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSearchQuery('');
    setSortBy('createdAt');
    setPriceRange({ min: '', max: '' });
    setShowFavoritesOnly(false);
    setCurrentPage(1);
  };

  const hasActiveFilters = selectedCategory || searchQuery || priceRange.min || priceRange.max || showFavoritesOnly;

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 py-16">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="heading-2 text-white mb-2">Tienda</h1>
            <p className="text-primary-200">
              {displayedProducts.length} de {total} productos encontrados
            </p>
          </motion.div>
        </div>
      </div>

      <div className="container-custom py-8">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          {/* Mobile filter button */}
          <Button
            variant="secondary"
            icon={<FiFilter />}
            onClick={() => setShowFilters(true)}
            className="lg:hidden"
          >
            Filtros
          </Button>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar productos..."
                className="input pl-10 pr-4"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500">
                🔍
              </span>
            </div>
          </form>

          {/* Sort & View */}
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className="input py-2 w-auto"
            >
              <option value="createdAt">Más recientes</option>
              <option value="price">Precio: menor primero</option>
              <option value="name">Nombre A-Z</option>
            </select>

            <div className="hidden sm:flex items-center border border-dark-300 dark:border-dark-700 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'bg-white dark:bg-dark-800'}`}
              >
                <FiGrid />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'bg-white dark:bg-dark-800'}`}
              >
                <FiList />
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sidebar Filters - Desktop */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg">Filtros</h3>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary-600 hover:text-primary-700"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {/* Favorites */}
              <div>
                <h4 className="font-medium mb-3">Mis favoritos</h4>
                <button
                  type="button"
                  onClick={() => setShowFavoritesOnly((current) => !current)}
                  className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    showFavoritesOnly
                      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                      : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                  }`}
                >
                  Ver solo favoritos
                </button>
              </div>

              {/* Categories */}
              <div>
                <h4 className="font-medium mb-3">Categorías</h4>
                <div className="space-y-2">
                  <button
                    onClick={() => handleCategoryChange('')}
                    className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      !selectedCategory
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                    }`}
                  >
                    Todas las categorías
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => handleCategoryChange(category.slug)}
                      className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedCategory === category.slug
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                          : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                      }`}
                    >
                      {category.name}
                      <span className="text-dark-500 float-right">
                        ({category._count.products})
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <h4 className="font-medium mb-3">Rango de Precio</h4>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={priceRange.min}
                    onChange={(e) =>
                      setPriceRange({ ...priceRange, min: e.target.value })
                    }
                    placeholder="Min"
                    className="input py-2 w-full"
                  />
                  <span className="text-dark-500">-</span>
                  <input
                    type="number"
                    value={priceRange.max}
                    onChange={(e) =>
                      setPriceRange({ ...priceRange, max: e.target.value })
                    }
                    placeholder="Max"
                    className="input py-2 w-full"
                  />
                </div>
              </div>
            </div>
          </aside>

          {/* Products Grid */}
          <main className="flex-1">
            {loading ? (
              <ProductGridSkeleton count={12} />
            ) : displayedProducts.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-xl text-dark-500 mb-4">
                  {hasActiveFilters ? 'No se encontraron productos con los filtros aplicados' : 'No se encontraron productos'}
                </p>
                {hasActiveFilters && (
                  <Button onClick={clearFilters}>Limpiar filtros</Button>
                )}
              </div>
            ) : (
              <>
                <div
                  className={
                    viewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
                      : 'space-y-4'
                  }
                >
                  {displayedProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={index}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-12">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 rounded-lg border border-dark-300 dark:border-dark-700 disabled:opacity-50 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      Anterior
                    </button>

                    <div className="flex gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                              currentPage === pageNum
                                ? 'bg-primary-600 text-white'
                                : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 rounded-lg border border-dark-300 dark:border-dark-700 disabled:opacity-50 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      Siguiente
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-full bg-white dark:bg-dark-900 shadow-xl">
            <div className="p-4 border-b border-dark-200 dark:border-dark-800 flex justify-between items-center">
              <h2 className="text-lg font-semibold">Filtros</h2>
              <button
                onClick={() => setShowFilters(false)}
                className="p-2 hover:bg-dark-100 dark:hover:bg-dark-800 rounded-lg"
              >
                <FiX size={20} />
              </button>
            </div>
            <div className="p-4 space-y-6 overflow-y-auto h-full pb-20">
              {/* Favorites */}
              <div>
                <h4 className="font-medium mb-3">Mis favoritos</h4>
                <button
                  type="button"
                  onClick={() => setShowFavoritesOnly((current) => !current)}
                  className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    showFavoritesOnly
                      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                      : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                  }`}
                >
                  Ver solo favoritos
                </button>
              </div>

              {/* Categories */}
              <div>
                <h4 className="font-medium mb-3">Categorías</h4>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      handleCategoryChange('');
                      setShowFilters(false);
                    }}
                    className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      !selectedCategory
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                    }`}
                  >
                    Todas las categorías
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        handleCategoryChange(category.slug);
                        setShowFilters(false);
                      }}
                      className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedCategory === category.slug
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                          : 'hover:bg-dark-100 dark:hover:bg-dark-800'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <h4 className="font-medium mb-3">Rango de Precio</h4>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={priceRange.min}
                    onChange={(e) =>
                      setPriceRange({ ...priceRange, min: e.target.value })
                    }
                    placeholder="Min"
                    className="input py-2 w-full"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    value={priceRange.max}
                    onChange={(e) =>
                      setPriceRange({ ...priceRange, max: e.target.value })
                    }
                    placeholder="Max"
                    className="input py-2 w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Shop;
