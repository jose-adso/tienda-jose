'use client';

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiShoppingCart, FiHeart, FiEye } from 'react-icons/fi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { getImageUrl } from '../../utils/imageUrl';

const ProductCard = ({ product, index = 0 }) => {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
  };

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Link
        to={`/product/${product.slug}`}
        className="group block card overflow-hidden"
      >
         {/* Image Container */}
         <div className="relative aspect-square overflow-hidden bg-dark-100 dark:bg-dark-800">
           {Array.isArray(product.images) && product.images.length > 0 ? (
             <img
               src={getImageUrl(product.images[0])}
               alt={product.name}
               className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-110"
               loading="lazy"
             />
           ) : (
             <div className="w-full h-full flex items-center justify-center">
               <span className="text-dark-400">Sin imagen</span>
             </div>
           )}

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {discount > 0 && (
              <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded">
                -{discount}%
              </span>
            )}
            {product.stock === 0 && (
              <span className="px-2 py-1 bg-dark-800 text-white text-xs font-bold rounded">
                Agotado
              </span>
            )}
            {product.stock > 0 && product.stock <= 5 && (
              <span className="px-2 py-1 bg-orange-500 text-white text-xs font-bold rounded">
                Pocas unidades
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="p-2 bg-white dark:bg-dark-900 rounded-full shadow-lg hover:bg-primary-50 dark:hover:bg-primary-900 transition-colors"
            >
              <FiHeart size={16} />
            </button>
            <button
              onClick={handleAddToCart}
              className="p-2 bg-white dark:bg-dark-900 rounded-full shadow-lg hover:bg-primary-50 dark:hover:bg-primary-900 transition-colors"
              disabled={product.stock === 0}
            >
              <FiShoppingCart size={16} />
            </button>
          </div>

          {/* Quick View Overlay */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-3 bg-white dark:bg-dark-900 px-6 py-3 rounded-full shadow-lg"
            >
              <FiEye size={18} />
              <span className="font-medium">Vista Rápida</span>
            </motion.div>
          </div>
        </div>

        {/* Info */}
        <div className="p-4 space-y-2">
          {product.category && (
            <p className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wider">
              {product.category.name}
            </p>
          )}

          <h3 className="font-semibold text-dark-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {product.name}
          </h3>

          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
              ${product.price.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </span>
            {product.comparePrice && (
              <span className="text-sm text-dark-500 line-through">
                ${product.comparePrice.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default ProductCard;
