import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FiShoppingBag, FiHeart, FiShare2, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { productService } from '../../services/api';
import ProductCard from '../../components/product/ProductCard';
import Button from '../../components/ui/Button';
import QuantityStepper from '../../components/ui/QuantityStepper';
import { ProductDetailSkeleton } from '../../components/ui/SkeletonLoader';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice, getDiscount } from '../../utils/pricing';
import toast from 'react-hot-toast';

const buildGalleryImages = (images = []) => {
  const sourceImages = Array.isArray(images) && images.length > 0 ? images : ['/placeholder.svg'];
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
         setQuantity(1);

         const response = await productService.getBySlug(slug);
         setProduct(response.data.data.product);
         setRelatedProducts(response.data.data.related);
       } catch (error) {
         console.error('Error fetching product:', error);
         toast.error(error.response?.status === 404 ? 'Este producto ya no está disponible' : 'No pudimos cargar el producto');
         navigate('/shop', { replace: true });
       } finally {
         setLoading(false);
       }
     };

     if (slug) fetchProduct();
   }, [slug, navigate]);

  const handleAddToCart = () => {
    const added = addItem(product, quantity);
    if (added) toast.success(`${added} × ${product.name} en tu carrito`);
    else toast.error('Ya tienes en el carrito todas las unidades disponibles');
  };

  const handleBuyNow = () => {
    // Si no hay sesión, /checkout pide iniciarla y regresa aquí mismo
    addItem(product, quantity);
    navigate('/checkout');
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
        shareLink = `https://api.whatsapp.com/send?text=${encodedText}`;
        break;
      }
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`;
        break;
      case 'x':
        shareLink = `https://x.com/intent/tweet?text=${encodeURIComponent(product.name)}&url=${encodedUrl}`;
        break;
      default:
        return;
    }

    window.open(shareLink, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="container-custom py-8 md:py-12">
        <ProductDetailSkeleton />
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const discount = getDiscount(product);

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
    <div className="container-custom py-8">
      <nav aria-label="Ruta" className="flex flex-wrap items-center gap-2 mb-6 text-sm muted">
        <Link to="/shop" className="hover:underline underline-offset-4">Productos</Link>
        {product.category && (
          <>
            <span aria-hidden>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:underline underline-offset-4">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">
          {/* Images */}
          <div className="space-y-4 min-w-0">
            {/* Main Image */}
            <div
              className="relative aspect-square rounded-lg overflow-hidden bg-dark-100 dark:bg-dark-900"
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 btn-icon !rounded-full bg-white/90 dark:bg-dark-950/80"
                  >
                    <FiChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={goToNextImage}
                    aria-label="Imagen siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 btn-icon !rounded-full bg-white/90 dark:bg-dark-950/80"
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
                    aria-label={`Ver imagen ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    onClick={() => setSelectedImage(index)}
                    className={`shrink-0 w-20 md:w-24 aspect-square rounded-lg overflow-hidden border-2 transition-colors snap-start ${
                      selectedImage === index
                        ? 'border-primary-600'
                        : '!border-transparent'
                    }`}
                  >
                    <img
                      src={image}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h1 className="heading-2">{product.name}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 tabular-nums">
                <span className="text-3xl font-bold">{formatPrice(product.price)}</span>
                {discount > 0 && (
                  <>
                    <span className="text-lg muted">
                      <span className="sr-only">Antes </span>
                      <s>{formatPrice(product.comparePrice)}</s>
                    </span>
                    <span className="price-tag">-{discount}%</span>
                  </>
                )}
              </div>
              <p className="text-sm muted mt-1">Más IVA (16%)</p>
            </div>

            <p className="text-lg leading-relaxed max-w-prose whitespace-pre-line">{product.description}</p>

            {product.stock > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <QuantityStepper value={quantity} max={product.stock} onChange={setQuantity} label={product.name} />
                  <span className={product.stock <= 5 ? 'font-medium text-accent-700 dark:text-accent-400' : 'muted'}>
                    {product.stock <= 5 ? `Solo ${product.stock === 1 ? 'queda 1' : `quedan ${product.stock}`}` : 'Disponible'}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Button size="lg" icon={<FiShoppingBag />} onClick={handleAddToCart}>Agregar al carrito</Button>
                  <Button size="lg" variant="outline" onClick={handleBuyNow}>Comprar ahora</Button>
                </div>
              </div>
            ) : (
              <p className="font-semibold text-red-600 dark:text-red-400">Agotado. Guárdalo en favoritos para encontrarlo después.</p>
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
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-16 md:mt-24">
            <h2 className="heading-2 mb-8">También te puede gustar</h2>
            <div className="product-grid">
              {relatedProducts.map((related) => (
                <ProductCard key={related.id} product={related} />
              ))}
            </div>
          </section>
        )}
      </>
    </div>
  );
};

export default Product;
