'use client';

import { useState, useEffect } from 'react';
import { FiX, FiUpload, FiImage, FiPlus } from 'react-icons/fi';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';
import api, { categoryService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { isAdminRole } from '../../utils/roles';
import toast from 'react-hot-toast';

const ProductForm = ({ product, categories, onSubmit, onClose, onCategoryCreated }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    price: '',
    comparePrice: '',
    sku: '',
    stock: '',
    categoryId: '',
    images: [],
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // Función para generar slug a partir del nombre
  const generateSlug = (text) => {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Quitar acentos
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '') // Remover caracteres especiales
      .replace(/\s+/g, '-') // Espacios por guiones
      .replace(/-+/g, '-') // Guiones múltiples por uno solo
      .replace(/^-+|-+$/g, ''); // Remover guiones al inicio/final
  };

  // Inicializar formulario con datos del producto si existe
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        slug: product.slug || '',
        description: product.description || '',
        price: product.price?.toString() || '',
        comparePrice: product.comparePrice?.toString() || '',
        sku: product.sku || '',
        stock: product.stock?.toString() || '',
        categoryId: product.categoryId || '',
        images: product.images || [],
      });
    } else {
      // Reset form for new product
      setFormData({
        name: '',
        slug: '',
        description: '',
        price: '',
        comparePrice: '',
        sku: '',
        stock: '',
        categoryId: '',
        images: [],
      });
    }
    setErrors({});
  }, [product]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    // Auto-generar slug cuando cambia el nombre (solo si no está editando el slug directamente)
    if (name === 'name' && !product) {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        slug: generateSlug(value), // Auto-generar slug
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: newValue }));
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Función para subir múltiples imágenes
  const handleImageUpload = async (files) => {
    if (!files || files.length === 0) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const invalidFiles = Array.from(files).filter((file) => !allowedTypes.includes(file.type));
    const oversizedFiles = Array.from(files).filter((file) => file.size > 5 * 1024 * 1024);

    if (invalidFiles.length > 0) {
      setErrors(prev => ({ ...prev, images: 'Solo se permiten archivos de imagen (jpeg, jpg, png, gif, webp)' }));
      return;
    }

    if (oversizedFiles.length > 0) {
      setErrors(prev => ({ ...prev, images: 'Cada imagen debe ser menor a 5MB' }));
      return;
    }

    setUploadingImage(true);
    setErrors(prev => ({ ...prev, images: '' }));

    try {
      const formDataUpload = new FormData();
      Array.from(files).forEach((file) => {
        formDataUpload.append('images', file);
      });

      const response = await api.post('/upload/images', formDataUpload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...response.data.data.imageUrls],
        }));
      }
    } catch (error) {
      setErrors(prev => ({
        ...prev,
        images: error.response?.data?.message || 'Error al subir las imágenes'
      }));
    } finally {
      setUploadingImage(false);
    }
  };

  // Manejador para cambio de archivo
  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleImageUpload(files);
      e.target.value = '';
    }
  };

  // Crear nueva categoría
  const handleCreateCategory = async () => {
    if (!newCategory.trim()) return;

    try {
      await categoryService.create({
        name: newCategory.trim(),
        slug: generateSlug(newCategory),
        description: '',
      });
      setNewCategory('');
      if (onCategoryCreated) onCategoryCreated();
      toast.success('Categoría creada exitosamente');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear categoría');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es requerido';
    } else if (formData.name.length < 2) {
      newErrors.name = 'El nombre debe tener al menos 2 caracteres';
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'El slug es requerido';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
      newErrors.slug = 'El slug solo puede contener letras minúsculas, números y guiones';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'La descripción es requerida';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'La descripción debe tener al menos 10 caracteres';
    }

    if (!formData.price) {
      newErrors.price = 'El precio es requerido';
    } else if (isNaN(formData.price) || parseFloat(formData.price) <= 0) {
      newErrors.price = 'El precio debe ser un número positivo';
    }

    if (formData.comparePrice && (isNaN(formData.comparePrice) || parseFloat(formData.comparePrice) <= 0)) {
      newErrors.comparePrice = 'El precio comparativo debe ser un número positivo';
    }

    if (formData.comparePrice && parseFloat(formData.comparePrice) <= parseFloat(formData.price)) {
      newErrors.comparePrice = 'El precio comparativo debe ser mayor al precio actual';
    }

    if (!formData.sku.trim()) {
      newErrors.sku = 'El SKU es requerido';
    }

    if (!formData.stock) {
      newErrors.stock = 'El stock es requerido';
    } else if (isNaN(formData.stock) || parseInt(formData.stock) < 0) {
      newErrors.stock = 'El stock debe ser un número no negativo';
    }

    if (!formData.categoryId) {
      newErrors.categoryId = 'La categoría es requerida';
    }

    if (!formData.images || formData.images.length === 0) {
      newErrors.images = 'La imagen del producto es requerida';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const submitData = {
        ...formData,
        price: parseFloat(formData.price),
        comparePrice: formData.comparePrice ? parseFloat(formData.comparePrice) : null,
        stock: parseInt(formData.stock),
      };

      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={product ? 'Editar producto' : 'Agregar producto'} size="lg">
          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Nombre */}
              <Input
                label="Nombre del Producto"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ej: Nike Air Max 90"
                error={errors.name}
                required
              />

              {/* Slug (Auto-generado) */}
              <Input
                label="Slug (URL)"
                name="slug"
                value={formData.slug}
                onChange={handleChange}
                placeholder="ej-nike-air-max-90"
                error={errors.slug}
                required
              />

              {/* SKU */}
              <Input
                label="SKU"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                placeholder="Ej: NIK-AM90-001"
                error={errors.sku}
                required
              />

              {/* Precio */}
              <Input
                label="Precio"
                name="price"
                type="number"
                step="1"
                value={formData.price}
                onChange={handleChange}
                placeholder="0"
                error={errors.price}
                required
              />

              {/* Precio Comparativo */}
              <Input
                label="Precio Comparativo (Opcional)"
                name="comparePrice"
                type="number"
                step="1"
                value={formData.comparePrice}
                onChange={handleChange}
                placeholder="0"
                error={errors.comparePrice}
              />

              {/* Stock */}
              <Input
                label="Stock"
                name="stock"
                type="number"
                value={formData.stock}
                onChange={handleChange}
                placeholder="0"
                error={errors.stock}
                required
              />

              {/* Nueva Categoría: solo administradores */}
              {isAdminRole(user.role) && <div>
                <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
                  Agregar Nueva Categoría
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategory}
                    aria-label="Nombre de la nueva categoría"
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault(); // no enviar el formulario del producto
                      handleCreateCategory();
                    }}
                    placeholder="Nombre de la categoría"
                    className="input flex-1"
                  />
                  <Button
                    type="button"
                    onClick={handleCreateCategory}
                    icon={<FiPlus />}
                    size="sm"
                    disabled={!newCategory.trim()}
                  >
                    Agregar
                  </Button>
                </div>
              </div>}

              {/* Categoría */}
              <div>
                <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
                  Categoría
                </label>
                <select
                  aria-label="Categoría"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className={`input py-2 ${
                    errors.categoryId ? 'border-red-500' : 'border-dark-300'
                  }`}
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.categoryId}
                  </p>
                )}
              </div>

              {/* Imagen Upload */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
                  Imágenes del Producto
                </label>

                {/* Input de archivo */}
                <div className="relative">
                  <input
                    type="file"
                    aria-label="Subir imágenes del producto"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    multiple
                    onChange={handleFileChange}
                    disabled={uploadingImage}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className={`flex items-center justify-center w-full min-h-32 border-2 border-dashed rounded-lg transition-colors ${
                    formData.images && formData.images.length > 0
                      ? 'border-green-300 bg-green-50 dark:bg-green-900/10'
                      : 'border-dark-300 dark:border-dark-600 hover:border-primary-400'
                  }`}>
                    {uploadingImage ? (
                      <div className="text-center py-6">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                        <p className="text-sm text-dark-600 dark:text-dark-400">Subiendo imágenes...</p>
                      </div>
                    ) : formData.images && formData.images.length > 0 ? (
                      <div className="text-center py-4">
                        <FiImage className="mx-auto h-8 w-8 text-green-600 mb-2" />
                        <p className="text-sm text-green-600 dark:text-green-400">{formData.images.length} imagen(es) cargada(s)</p>
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <FiUpload className="mx-auto h-8 w-8 text-dark-400 mb-2" />
                        <p className="text-sm text-dark-600 dark:text-dark-400">
                          Haz clic para subir una o varias imágenes
                        </p>
                        <p className="text-xs text-dark-500 dark:text-dark-500 mt-1">
                          JPEG, PNG, GIF, WebP (máx. 5MB por imagen)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Preview de imágenes */}
                {formData.images && formData.images.length > 0 && !errors.images && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-dark-700 dark:text-dark-300">Vista previa:</p>
                      <span className="text-xs text-dark-500 dark:text-dark-400">{formData.images.length} imagen(es)</span>
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      {formData.images.map((image, index) => (
                        <div key={`${image}-${index}`} className="relative group">
                          <img
                            src={getImageUrl(image)}
                            alt={`Preview ${index + 1}`}
                            className="w-full aspect-square object-cover rounded-lg border border-dark-200 dark:border-dark-700"
                            onError={(e) => {
                              e.target.src = '/placeholder.svg';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({
                              ...prev,
                              images: prev.images.filter((_, imageIndex) => imageIndex !== index)
                            }))}
                            className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white "
                            aria-label="Eliminar imagen"
                          >
                            <FiX size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {errors.images && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.images}
                  </p>
                )}
              </div>

              {/* Descripción */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-dark-700 dark:text-dark-300 mb-2">
                  Descripción
                </label>
                <textarea
                  aria-label="Descripción"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className={`input py-2 resize-vertical ${
                    errors.description ? 'border-red-500' : 'border-dark-300'
                  }`}
                  placeholder="Describe el producto detalladamente..."
                  required
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-dark-200 dark:border-dark-800">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                isLoading={isSubmitting}
                icon={<FiUpload />}
              >
                {product ? 'Actualizar Producto' : 'Crear Producto'}
              </Button>
            </div>
          </form>
    </Modal>
  );
};

export default ProductForm;