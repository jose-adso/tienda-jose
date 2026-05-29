'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMinus, FiPlus, FiShoppingCart, FiHeart, FiShare2, FiCheck, FiTruck, FiRefreshCw, FiShield, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { productService } from '../../services/api';
import Button from '../../components/ui/Button';
import { ProductDetailSkeleton } from '../../components/ui/SkeletonLoader';
import { getImageUrl } from '../../utils/imageUrl';
import toast from 'react-hot-toast';

const buildGalleryImages = (images = []) => {
  const sourceImages = Array.isArray(images) && images.length > 0 ? images : ['/placeholder.jpg'];
  return sourceImages.map((image) => getImageUrl(image));
};

const copyTextToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  textArea.style.top = '0';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(textArea);
  }
};

const Product = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const touchStartX = useRef(null);

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showShareOptions, setShowShareOptions] = useState(false);

   useEffect(() => {
     const fetchProduct = async () => {
       try {
         setLoading(true);
         setProduct(null);
         setRelatedProducts([]);
         setSelectedImage(0);
         window.scrollTo({ top: 0, behavior: 'smooth' });

         const response = await productService.getBySlug(slug);
         setProduct(response.data.data.product);
         setRelatedProducts(response.data.data.related);
       } catch (error) {
         console.error('Error fetching product:', error);
         toast.error('Producto no encontrado');
         navigate('/shop');
       } finally {
         setLoading(false);
       }
     };

     if (slug) fetchProduct();
   }, [slug, navigate]);

  const handleAddToCart = () => {
    if (product) {
      addItem(product, quantity);
      toast.success(`${quantity} x ${product.name} agregado al carrito`);
    }
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast.error('Debes iniciar sesión para comprar');
      navigate('/login', { state: { from: `/product/${slug}` } });
      return;
    }
    if (product) {
      addItem(product, quantity);
      navigate('/checkout');
    }
  };

  const handleToggleFavorite = () => {
    if (!product) return;

    const nextIsFavorite = !isFavorite(product.id);
    toggleFavorite(product);

    if (nextIsFavorite) {
      toast.success('Producto agregado a favoritos');
    } else {
      toast.success('Producto eliminado de favoritos');
    }
  };

  const handleShare = () => {
    if (!product) return;

    setShowShareOptions((currentValue) => !currentValue);
  };

  const handleSocialShare = async (platform) => {
    if (!product) return;

    const shareUrl = window.location.href;
    const mensaje = `Mira este producto: ${product.name}\n\n${shareUrl}`;
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(mensaje);

    setShowShareOptions(false);

    if (platform === 'copy') {
      try {
        await copyTextToClipboard(shareUrl);
        toast.success('Enlace copiado al portapapeles');
      } catch (clipboardError) {
        toast.error('No se pudo copiar el enlace automáticamente');
        window.prompt('Copia este enlace manualmente:', shareUrl);
      }
      return;
    }

    let shareLink = '';

    switch (platform) {
      case 'whatsapp': {
        shareLink = `https://api.whatsapp.com/send?text=${shareUrl}`;
        break;
      }
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`;
        break;
      case 'x':
        shareLink = `https://x.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
        break;
      default:
        return;
    }

    window.open(shareLink, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-dark-950">
        <div className="container-custom py-8">
          <ProductDetailSkeleton />
        </div>
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  const processedImages = buildGalleryImages(product.images);

  const goToPreviousImage = () => {
    setSelectedImage((currentIndex) =>
      currentIndex === 0 ? processedImages.length - 1 : currentIndex - 1
    );
  };

  const goToNextImage = () => {
    setSelectedImage((currentIndex) =>
      currentIndex === processedImages.length - 1 ? 0 : currentIndex + 1
    );
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) {
      return;
    }

    const touchEndX = event.changedTouches[0]?.clientX ?? null;
    if (touchEndX === null) {
      touchStartX.current = null;
      return;
    }

    const swipeDistance = touchStartX.current - touchEndX;
    if (Math.abs(swipeDistance) > 30) {
      if (swipeDistance > 0) {
        goToNextImage();
      } else {
        goToPreviousImage();
      }
    }

    touchStartX.current = null;
  };

  return (
    <div className="min-h-screen bg-white dark:bg-dark-950">
      {/* Breadcrumb */}
      <div className="bg-dark-50 dark:bg-dark-900 py-4">
        <div className="container-custom">
          <nav className="flex items-center gap-2 text-sm">
            <a href="/" className="hover:text-primary-600 transition-colors">
              Inicio
            </a>
            <span>/</span>
            <a href="/shop" className="hover:text-primary-600 transition-colors">
              Tienda
            </a>
            <span>/</span>
            {product.category && (
              <>
                <a
                  href={`/shop?category=${product.category.slug}`}
                  className="hover:text-primary-600 transition-colors"
                >
                  {product.category.name}
                </a>
                <span>/</span>
              </>
            )}
            <span className="text-dark-600 dark:text-dark-400 truncate max-w-xs">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      <div className="container-custom py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Images */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {/* Main Image */}
            <div
              className="relative aspect-square rounded-2xl overflow-hidden bg-dark-100 dark:bg-dark-800"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={processedImages[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />

              {processedImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goToPreviousImage}
                    aria-label="Imagen anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-dark-900 shadow-lg backdrop-blur transition hover:bg-white dark:bg-dark-900/80 dark:text-white dark:hover:bg-dark-900"
                  >
                    <FiChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={goToNextImage}
                    aria-label="Imagen siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-dark-900 shadow-lg backdrop-blur transition hover:bg-white dark:bg-dark-900/80 dark:text-white dark:hover:bg-dark-900"
                  >
                    <FiChevronRight size={18} />
                  </button>
                  <div className="absolute bottom-3 right-3 rounded-full bg-dark-900/70 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                    {selectedImage + 1} / {processedImages.length}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {processedImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2">
                {processedImages.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`shrink-0 w-20 md:w-24 aspect-square rounded-lg overflow-hidden border-2 transition-colors snap-start ${
                      selectedImage === index
                        ? 'border-primary-600'
                        : 'border-transparent hover:border-dark-300 dark:hover:border-dark-700'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Product Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Category */}
            {product.category && (
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="inline-block text-sm font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wider hover:underline"
              >
                {product.category.name}
              </Link>
            )}

            {/* Title */}
            <h1 className="heading-2">{product.name}</h1>

            {/* Price */}
            <div className="flex items-baseline gap-4">
              <span className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                ${product.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </span>
              {product.comparePrice && (
                <>
                  <span className="text-xl text-dark-500 line-through">
                    ${product.comparePrice.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </span>
                  <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm font-semibold rounded">
                    -{discount}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Description */}
            <p className="text-dark-600 dark:text-dark-400 leading-relaxed">
              {product.description}
            </p>

            {/* Stock Status */}
            {product.stock > 0 ? (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <FiCheck />
                <span>
                  {product.stock <= 5
                    ? `Solo quedan ${product.stock} unidades`
                    : 'En stock'}
                </span>
              </div>
            ) : (
              <div className="text-red-600 dark:text-red-400">
                <FiX className="inline mr-2" />
                Agotado
              </div>
            )}

            {/* Quantity & Add to Cart */}
            {product.stock > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <span className="font-medium">Cantidad:</span>
                  <div className="flex items-center border border-dark-300 dark:border-dark-700 rounded-lg">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="p-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      <FiMinus />
                    </button>
                    <span className="w-12 text-center font-medium">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="p-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      <FiPlus />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    icon={<FiShoppingCart />}
                    onClick={handleAddToCart}
                    className="flex-1"
                  >
                    Agregar al Carrito
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={handleBuyNow}
                    className="flex-1"
                  >
                    Comprar Ahora
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-4 border-t border-dark-200 dark:border-dark-800">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  className={`flex items-center gap-2 transition-colors ${
                    isFavorite(product.id)
                      ? 'text-red-500'
                      : 'text-dark-600 dark:text-dark-400 hover:text-primary-600 dark:hover:text-primary-400'
                  }`}
                  aria-pressed={isFavorite(product.id)}
                >
                  <FiHeart style={{ fill: isFavorite(product.id) ? 'currentColor' : 'none' }} />
                  <span>{isFavorite(product.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-expanded={showShareOptions}
                  className="flex items-center gap-2 text-dark-600 dark:text-dark-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  <FiShare2 />
                  <span>Compartir</span>
                </button>
              </div>

              {showShareOptions && (
                <div className="flex flex-wrap gap-2 rounded-xl border border-dark-200 bg-white p-2 shadow-sm dark:border-dark-700 dark:bg-dark-900">
                  <button
                    type="button"
                    onClick={() => handleSocialShare('whatsapp')}
                    className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-500"
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialShare('facebook')}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                  >
                    Facebook
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialShare('x')}
                    className="rounded-lg bg-dark-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-dark-700 dark:bg-dark-700 dark:hover:bg-dark-600"
                  >
                    X
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialShare('copy')}
                    className="rounded-lg border border-dark-300 px-3 py-2 text-sm font-medium text-dark-700 transition hover:bg-dark-50 dark:border-dark-600 dark:text-dark-200 dark:hover:bg-dark-800"
                  >
                    Copiar enlace
                  </button>
                </div>
              )}
            </div>

            {/* Benefits */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-dark-200 dark:border-dark-800">
              <div className="text-center">
                <FiTruck className="mx-auto mb-2 text-primary-600" size={24} />
                <p className="text-xs text-dark-600 dark:text-dark-400">Envío gratis</p>
              </div>
              <div className="text-center">
                <FiRefreshCw className="mx-auto mb-2 text-primary-600" size={24} />
                <p className="text-xs text-dark-600 dark:text-dark-400">30 días devolución</p>
              </div>
              <div className="text-center">
                <FiShield className="mx-auto mb-2 text-primary-600" size={24} />
                <p className="text-xs text-dark-600 dark:text-dark-400">Compra segura</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="heading-2 mb-8">Productos Relacionados</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    to={`/product/${product.slug}`}
                    className="card overflow-hidden group"
                  >
                    <div className="aspect-square overflow-hidden bg-dark-100 dark:bg-dark-800">
                      <img
                        src={getImageUrl(product.images?.[0]) || '/placeholder.jpg'}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="font-medium text-dark-900 dark:text-white line-clamp-2">
                        {product.name}
                      </h3>
                      <p className="text-primary-600 dark:text-primary-400 font-semibold mt-1">
                        ${product.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Product;
