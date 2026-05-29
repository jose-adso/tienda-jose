'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus, FiEdit, FiTrash2, FiPackage } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { productService, categoryService } from '../../services/api';
import Button from '../../components/ui/Button';
import ProductForm from '../../components/admin/ProductForm';
import { getImageUrl } from '../../utils/imageUrl';
import toast from 'react-hot-toast';

const AdminProducts = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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
      toast.error('Error al eliminar producto');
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

  // Verificar si el usuario es admin
  if (user?.role !== 'ADMIN') {
    return (
      <div className="flex items-center justify-center pt-32 pb-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Acceso Denegado</h2>
          <p className="text-dark-600 dark:text-dark-400">
            No tienes permisos para acceder a esta página.
          </p>
        </div>
      </div>
    );
  }

  if (loading && products.length === 0) {
    return (
      <div className="flex items-center justify-center pt-32 pb-16">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-dark-950 pt-32 pb-8">
      <div className="container-custom">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-dark-900 dark:text-white mb-2">
              Gestión de Productos
            </h1>
            <p className="text-dark-600 dark:text-dark-400">
              Administra el catálogo de productos de la tienda
            </p>
          </div>
          <Button onClick={handleCreateClick} icon={<FiPlus />}>
            Agregar Producto
          </Button>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center">
              <FiPackage className="text-2xl text-primary-600 mr-3" />
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Total Productos</p>
                <p className="text-2xl font-bold">{products.length}</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mr-3">
                <span className="text-green-600 font-bold">A</span>
              </div>
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Categorías</p>
                <p className="text-2xl font-bold">{categories.length}</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mr-3">
                <span className="text-blue-600 font-bold">P</span>
              </div>
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Página Actual</p>
                <p className="text-2xl font-bold">{currentPage}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Productos */}
        <div className="card">
          <div className="p-6 border-b border-dark-200 dark:border-dark-800">
            <h2 className="text-xl font-semibold">Productos ({products.length})</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-50 dark:bg-dark-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">
                    Producto
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">
                    Precio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">
                    Categoría
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-dark-500 dark:text-dark-400 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-dark-900 divide-y divide-dark-200 dark:divide-dark-800">
{products.map((product) => {
  const imageUrl = product.images && product.images.length > 0 
    ? getImageUrl(product.images[0])
    : '/placeholder.jpg';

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
                e.target.src = '/placeholder.jpg';
              }}
            />
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-dark-900 dark:text-white">
              {product.name}
            </div>
            <div className="text-sm text-dark-500 dark:text-dark-400">
              SKU: {product.sku}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-dark-900 dark:text-white font-medium">
          ${product.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
        </div>
        {product.comparePrice && (
          <div className="text-sm text-red-600 line-through">
            ${product.comparePrice.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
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
            className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300"
          >
            <FiEdit size={18} />
          </button>
          <button
            onClick={() => handleDelete(product.id)}
            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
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
    </div>
  );
};

export default AdminProducts;