import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowRight } from 'react-icons/fi';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton } from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';
import { categoryService, productService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { FREE_SHIPPING_OVER, formatPrice, getDiscount } from '../../utils/pricing';

const benefits = [
  { title: 'Envío gratis', text: `En compras mayores a ${formatPrice(FREE_SHIPPING_OVER)}` },
  { title: 'Pagas al recibir', text: 'Sin tarjeta y sin anticipos' },
  { title: 'Cancela en línea', text: 'Mientras tu pedido siga pendiente' },
];

const Home = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('loading');

  const load = async () => {
    setStatus('loading');
    try {
      const [productsRes, categoriesRes] = await Promise.all([productService.getAll({ limit: 24 }), categoryService.getAll()]);
      setProducts(productsRes.data.data.products);
      setCategories(categoriesRes.data.data.categories);
      setStatus('ready');
    } catch (error) {
      console.error('Error cargando la portada:', error);
      setStatus('error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  // En portada, el producto disponible con mayor descuento
  const featured = products
    .filter((product) => product.stock > 0 && product.images.length > 0)
    .reduce((best, product) => (!best || getDiscount(product) > getDiscount(best) ? product : best), null);

  // Cada categoría se ilustra con uno de sus propios productos
  const categoryTiles = categories.flatMap((category) => {
    const sample = products.find((product) => product.categoryId === category.id && product.images.length > 0);
    return sample ? [{ ...category, image: sample.images[0] }] : [];
  });

  return (
    <>
      <section className="bg-primary-900 text-white">
        <div className="container-custom grid lg:grid-cols-2 lg:min-h-[600px]">
          <div className="flex flex-col justify-center py-12 lg:py-20 lg:pr-12">
            <h1 className="heading-1">Calzado, ropa y accesorios que sí vas a usar.</h1>
            <p className="mt-5 text-lg text-primary-100 max-w-md">
              Compra en línea y paga cuando lo tengas en las manos.
            </p>
            <div className="mt-8">
              <Link to="/shop" className="btn !min-h-[52px] !px-7 text-lg bg-white text-dark-950 hover:bg-primary-100">
                Ver productos
                <FiArrowRight />
              </Link>
            </div>
          </div>

          <div className="relative min-h-[340px] -mx-4 sm:mx-0 lg:-mr-8 bg-primary-800">
            {featured && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="absolute inset-0">
                <Link to={`/product/${featured.slug}`} className="block h-full group">
                  <img src={getImageUrl(featured.images[0])} alt="" className="w-full h-full object-cover" />
                  <span className="price-tag absolute bottom-6 right-0 !block !pl-9 !pr-6 !py-4 !text-base">
                    <span className="block font-semibold group-hover:underline underline-offset-4">{featured.name}</span>
                    <span className="block text-2xl">{formatPrice(featured.price)}</span>
                    {getDiscount(featured) > 0 && (
                      <span className="block text-sm font-medium">
                        Antes <s>{formatPrice(featured.comparePrice)}</s>
                      </span>
                    )}
                  </span>
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Ventajas" className="border-b">
        <ul className="container-custom grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x">
          {benefits.map(({ title, text }) => (
            <li key={title} className="py-5 sm:px-6 sm:first:pl-0">
              <p className="font-semibold">{title}</p>
              <p className="muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-custom pt-14 md:pt-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <h2 className="heading-2">Recién llegados</h2>
          <Link to="/shop" className="link shrink-0">Ver todo</Link>
        </div>
        {status === 'loading' && <ProductGridSkeleton count={8} />}
        {status === 'error' && (
          <div className="card p-8 text-center">
            <p className="mb-4">No pudimos cargar los productos. Revisa tu conexión e inténtalo de nuevo.</p>
            <Button onClick={load}>Reintentar</Button>
          </div>
        )}
        {status === 'ready' &&
          (products.length > 0 ? (
            <div className="product-grid">
              {products.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="muted">Aún no hay productos publicados.</p>
          ))}
      </section>

      {categoryTiles.length > 0 && (
        <section className="container-custom pt-16 md:pt-24">
          <h2 className="heading-2 mb-8">Compra por categoría</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {categoryTiles.map(({ id, slug, name, image, _count }) => (
              <Link key={id} to={`/shop?category=${slug}`} className="group">
                <div className="aspect-square overflow-hidden rounded-lg bg-dark-100 dark:bg-dark-900">
                  <img src={getImageUrl(image)} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
                </div>
                <h3 className="heading-3 mt-3 group-hover:underline underline-offset-4">{name}</h3>
                <p className="muted">{_count.products === 1 ? '1 producto' : `${_count.products} productos`}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default Home;
