import { Link } from 'react-router-dom';
import { FiHeart, FiShoppingBag } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice, getDiscount } from '../../utils/pricing';

const ProductCard = ({ product }) => {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product.id);
  const discount = getDiscount(product);
  const soldOut = product.stock === 0;

  const handleAddToCart = () => {
    if (addItem(product, 1)) toast.success(`${product.name} agregado al carrito`);
    else toast.error('Ya tienes en el carrito todas las unidades disponibles');
  };

  // Los botones van fuera del enlace: anidarlos no es HTML válido y rompe el teclado
  return (
    <article className="group relative">
      <Link to={`/product/${product.slug}`} className="block rounded-lg">
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-dark-100 dark:bg-dark-900">
          <img
            src={getImageUrl(product.images?.[0])}
            alt=""
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] ${soldOut ? 'opacity-50 grayscale' : ''}`}
          />
          {discount > 0 && !soldOut && <span className="price-tag absolute top-3 left-3">-{discount}%</span>}
          {soldOut && <span className="absolute top-3 left-3 px-2 py-0.5 bg-dark-950 text-white text-sm font-semibold">Agotado</span>}
        </div>

        <div className="pt-3 pr-12">
          <h3 className="font-semibold leading-snug line-clamp-2 group-hover:underline underline-offset-4">{product.name}</h3>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className={`font-bold ${discount > 0 ? 'sale-price' : ''}`}>{formatPrice(product.price)}</span>
            {discount > 0 && (
              <span className="text-sm muted">
                <span className="sr-only">Antes </span>
                <s>{formatPrice(product.comparePrice)}</s>
              </span>
            )}
          </p>
          {product.stock > 0 && product.stock <= 5 && (
            <p className="mt-1 text-sm font-medium text-accent-700 dark:text-accent-400">
              {product.stock === 1 ? 'Queda 1' : `Quedan ${product.stock}`}
            </p>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => toggleFavorite(product)}
        aria-pressed={favorite}
        aria-label={`Guardar ${product.name} en favoritos`}
        className="absolute top-2 right-2 btn-icon !rounded-full bg-white/90 dark:bg-dark-950/80"
      >
        <FiHeart size={18} className={favorite ? 'fill-red-500 text-red-500' : ''} />
      </button>

      {!soldOut && (
        <button type="button" onClick={handleAddToCart} aria-label={`Agregar ${product.name} al carrito`} className="absolute bottom-0 right-0 btn-icon self-end">
          <FiShoppingBag size={20} />
        </button>
      )}
    </article>
  );
};

export default ProductCard;
