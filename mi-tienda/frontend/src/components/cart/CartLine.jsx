import { Link } from 'react-router-dom';
import { FiTrash2 } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { getImageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/pricing';
import QuantityStepper from '../ui/QuantityStepper';

const CartLine = ({ item }) => {
  const { removeItem, updateQuantity } = useCart();

  return (
    <li className="flex gap-4 py-5">
      <Link to={`/product/${item.slug}`} className="shrink-0" tabIndex={-1} aria-hidden>
        <img src={getImageUrl(item.image)} alt="" className="w-20 h-24 sm:w-24 sm:h-28 object-cover rounded-lg bg-dark-100 dark:bg-dark-800" />
      </Link>
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div className="flex justify-between gap-3">
          <Link to={`/product/${item.slug}`} className="font-semibold line-clamp-2 hover:underline underline-offset-4">
            {item.name}
          </Link>
          <p className="font-bold tabular-nums">{formatPrice(item.price * item.quantity)}</p>
        </div>
        <div className="flex items-center justify-between">
          <QuantityStepper value={item.quantity} max={item.stock} onChange={(quantity) => updateQuantity(item.id, quantity)} label={item.name} />
          <button type="button" className="btn-icon muted" onClick={() => removeItem(item.id)} aria-label={`Quitar ${item.name} del carrito`}>
            <FiTrash2 size={18} />
          </button>
        </div>
      </div>
    </li>
  );
};

export default CartLine;
