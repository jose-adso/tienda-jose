import { useState, useEffect } from 'react';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';
import { productService, categoryService } from '../../services/api';
import { LoadError, PageHeader, Pagination, SearchBox, Th } from '../../components/admin/AdminUI';
import Button from '../../components/ui/Button';
import ProductForm from '../../components/admin/ProductForm';
import { useAuth } from '../../context/AuthContext';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/pricing';
import { isAdminRole } from '../../utils/roles';
import toast from 'react-hot-toast';

const AdminProducts = () => {
  const { user } = useAuth();
  const seesAll = isAdminRole(user.role); // un vendedor solo gestiona los suyos
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);

   // Cargar productos y categorías
   const loadData = async () => {
     try {
       setLoading(true);
       const [productsRes, categoriesRes] = await Promise.all([
         (seesAll ? productService.getAll : productService.getMine)({ page: currentPage, limit: 12, search: search || undefined }),
         categoryService.getAll(),
       ]);

       setProducts(productsRes.data.data.products);
       setCategories(categoriesRes.data.data.categories);
       setPagination(productsRes.data.data.pagination);
       setError(false);
     } catch (err) {
       console.error('Error loading data:', err);
       setError(true);
     } finally {
       setLoading(false);
     }
   };

  useEffect(() => {
    loadData();
  }, [currentPage, search]);

  // Crear producto
  const handleCreate = async (productData) => {
    try {
      await productService.create(productData);
      toast.success('Producto creado exitosamente');
      setShowForm(false);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear producto');
    }
  };

  // Actualizar producto
  const handleUpdate = async (productData) => {
    try {
      await productService.update(editingProduct.id, productData);
      toast.success('Producto actualizado exitosamente');
      setShowForm(false);
      setEditingProduct(null);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al actualizar producto');
    }
  };

  // Eliminar producto
  const handleDelete = async (productId) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      return;
    }

    try {
      await productService.delete(productId);
      toast.success('Producto eliminado exitosamente');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al eliminar producto');
    }
  };

  // Abrir formulario para crear
  const handleCreateClick = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  // Abrir formulario para editar
  const handleEditClick = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  // Cerrar formulario
  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  return (
    <>
      <PageHeader title={seesAll ? 'Productos' : 'Mis productos'}>
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <SearchBox
            label="Buscar productos"
            onSearch={(value) => {
              setSearch(value);
              setCurrentPage(1);
            }}
          />
          <Button onClick={handleCreateClick} icon={<FiPlus />}>
            Agregar producto
          </Button>
        </div>
      </PageHeader>

      {error && <LoadError onRetry={loadData} />}
      {!pagination && !error && <div className="skeleton h-96" role="status" aria-label="Cargando productos" />}
      {pagination && !error && products.length === 0 && (
        <p className="card p-10 text-center muted">{search ? 'Ningún producto coincide con la búsqueda.' : 'Aún no hay productos. Agrega el primero.'}</p>
      )}

      {!error && products.length > 0 && (
        <div className={`card overflow-hidden transition-opacity ${loading ? 'opacity-50' : ''}`}>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-dark-50 dark:bg-dark-950 border-b">
                <tr>
                  <Th>Producto</Th>
                  <Th>Categoría</Th>
                  <Th className="!text-right">Precio</Th>
                  <Th>Stock</Th>
                  {!seesAll && <Th className="!text-right">Vendidos</Th>}
                  <Th className="!text-right">Acciones</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={getImageUrl(product.images[0])} alt="" className="h-12 w-12 rounded-md object-cover bg-dark-100 dark:bg-dark-800" />
                        <div>
                          <p className="font-semibold">{product.name}</p>
                          {product.sku && <p className="text-sm muted">{product.sku}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{product.category?.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <p className="font-semibold">{formatPrice(product.price)}</p>
                      {product.comparePrice && <p className="text-sm muted"><span className="sr-only">Antes </span><s>{formatPrice(product.comparePrice)}</s></p>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {product.stock === 0 ? (
                        <span className="font-semibold text-red-600 dark:text-red-400">Agotado</span>
                      ) : (
                        <>
                          <span className="tabular-nums">{product.stock}</span>
                          {product.stock <= 5 && <span className="ml-2 text-sm font-medium text-accent-700 dark:text-accent-400">Bajo</span>}
                        </>
                      )}
                    </td>
                    {!seesAll && (
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        <p className="font-semibold">{product.unitsSold === 1 ? '1 unidad' : `${product.unitsSold} unidades`}</p>
                        <p className="text-sm muted">{formatPrice(product.revenue)}</p>
                      </td>
                    )}
                    <td className="px-2 py-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => handleEditClick(product)} aria-label={`Editar ${product.name}`} className="btn-icon">
                        <FiEdit size={18} />
                      </button>
                      <button type="button" onClick={() => handleDelete(product.id)} aria-label={`Eliminar ${product.name}`} className="btn-icon text-red-600 dark:text-red-400">
                        <FiTrash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onChange={setCurrentPage} />
        </div>
      )}

      {showForm && (
        <ProductForm
          product={editingProduct}
          categories={categories}
          onSubmit={editingProduct ? handleUpdate : handleCreate}
          onClose={handleCloseForm}
          onCategoryCreated={() => loadData()}
        />
      )}
    </>
  );
};

export default AdminProducts;
