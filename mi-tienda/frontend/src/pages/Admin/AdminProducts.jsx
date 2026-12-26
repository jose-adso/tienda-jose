'use client';

import { useState, useEffect } from 'react';
import { FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';
import { productService, categoryService } from '../../services/api';
import Button from '../../components/ui/Button';
import ProductForm from '../../components/admin/ProductForm';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/pricing';
import toast from 'react-hot-toast';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

   // Cargar productos y categorías
   const loadData = async () => {
     try {
       setLoading(true);
       const [productsRes, categoriesRes] = await Promise.all([
         productService.getAll({ page: currentPage, limit: 12 }),
         categoryService.getAll(),
       ]);

       setProducts(productsRes.data.data.products);
       setCategories(categoriesRes.data.data.categories);
       setTotal(productsRes.data.data.pagination.total);
       setTotalPages(productsRes.data.data.pagination.totalPages);
     } catch (error) {
       toast.error('Error al cargar los datos');
       console.error('Error loading data:', error);
     } finally {
       setLoading(false);
     }
   };

  useEffect(() => {
    loadData();
  }, [currentPage]);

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

  if (loading && products.length === 0) {
    return (
      <p className="muted">Cargando…</p>
    );
  }

  return (
    <>
      <div>
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h1 className="heading-2">Productos ({total})</h1>
          <Button onClick={handleCreateClick} icon={<FiPlus />}>
            Agregar producto
          </Button>
        </div>

        {/* Lista de Productos */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-50 dark:bg-dark-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Producto
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Precio
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">
                    Categoría
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-dark-900 divide-y divide-dark-200 dark:divide-dark-800">
{products.map((product) => {
  const imageUrl = product.images && product.images.length > 0 
    ? getImageUrl(product.images[0])
    : '/placeholder.svg';

  return (
    <tr key={product.id} className="hover:bg-dark-50 dark:hover:bg-dark-800/50">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="flex-shrink-0 h-12 w-12">
            <img
              className="h-12 w-12 rounded-lg object-cover"
              src={imageUrl}
              alt={product.name}
              onError={(e) => {
                e.target.src = '/placeholder.svg';
              }}
            />
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-dark-900 dark:text-white">
              {product.name}
            </div>
            <div className="text-sm text-dark-500 dark:text-dark-400">
              {product.sku && `SKU ${product.sku}`}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-dark-900 dark:text-white font-medium">
          {formatPrice(product.price)}
        </div>
        {product.comparePrice && (
          <div className="text-sm muted line-through">
            {formatPrice(product.comparePrice)}
          </div>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
          product.stock > 10
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : product.stock > 0
            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
        }`}>
          {product.stock}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-dark-500 dark:text-dark-400">
        {categories.find(cat => cat.id === product.categoryId)?.name || 'Sin categoría'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex justify-end space-x-2">
          <button
            onClick={() => handleEditClick(product)}
            aria-label={`Editar ${product.name}`}
            className="btn-icon"
          >
            <FiEdit size={18} />
          </button>
          <button
            onClick={() => handleDelete(product.id)}
            aria-label={`Eliminar ${product.name}`}
            className="btn-icon text-red-600 dark:text-red-400"
          >
            <FiTrash2 size={18} />
          </button>
        </div>
      </td>
    </tr>
  );
})}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="px-6 py-3 border-t border-dark-200 dark:border-dark-800 flex items-center justify-between">
              <div className="text-sm text-dark-700 dark:text-dark-300">
                Página {currentPage} de {totalPages}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Formulario Modal */}
        {showForm && (
          <ProductForm
            product={editingProduct}
            categories={categories}
            onSubmit={editingProduct ? handleUpdate : handleCreate}
            onClose={handleCloseForm}
            onCategoryCreated={() => loadData()}
          />
        )}
      </div>
    </>
  );
};

export default AdminProducts;
