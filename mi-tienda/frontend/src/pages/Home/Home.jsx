'use client';

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useAnimation } from 'framer-motion';
import { FiArrowRight, FiShoppingBag, FiTruck, FiHeadphones, FiShield } from 'react-icons/fi';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton, ProductGridSkeleton } from '../../components/ui/SkeletonLoader';
import { productService } from '../../services/api';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const controls = useAnimation();

   useEffect(() => {
     const fetchFeatured = async () => {
       try {
         const response = await productService.getAll({ limit: 8 });
         setFeaturedProducts(response.data.data.products);
       } catch (error) {
         console.error('Error fetching featured products:', error);
       } finally {
         setLoading(false);
       }
     };

     fetchFeatured();
   }, []);

  useEffect(() => {
    controls.start((i) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.1,
        duration: 0.5,
      },
    }));
  }, [controls]);

  const features = [
    {
      icon: <FiTruck size={32} />,
      title: 'Envío Gratis',
      description: 'En pedidos mayores a $1000',
    },
    {
      icon: <FiShield size={32} />,
      title: 'Compra Segura',
      description: 'Pagos 100% protegidos',
    },
    {
      icon: <FiHeadphones size={32} />,
      title: 'Soporte 24/7',
      description: 'Asistencia disponible',
    },
    {
      icon: <FiShoppingBag size={32} />,
      title: 'Devoluciones Fáciles',
      description: '30 días para devoluciones',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-900/90 via-primary-800/80 to-primary-700/70" />
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920')] bg-cover bg-center opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white dark:to-dark-950" />
        </div>

        {/* Content */}
        <div className="relative z-10 container-custom text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="heading-1 text-white mb-6">
              Descubre el Estilo que<br />
              <span className="text-gradient">Te Define</span>
            </h1>
            <p className="text-xl md:text-2xl text-white/90 max-w-2xl mx-auto mb-8">
              Novedades exclusivas y las mejores marcas en un solo lugar.
              Tu guardarropa perfecto comienza aquí.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/shop"
                className="btn-primary bg-white text-dark-900 hover:bg-dark-100 text-lg px-8 py-4"
              >
                Explorar Colección
                <FiArrowRight className="ml-2" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="btn-outline border-white text-white hover:bg-white hover:text-dark-900 text-lg px-8 py-4"
                >
                  Crear Cuenta
                </Link>
              )}
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-6 h-10 border-2 border-white/50 rounded-full flex items-start justify-center"
          >
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="w-1.5 h-1.5 bg-white rounded-full mt-2"
            />
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-16 bg-white dark:bg-dark-900">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center space-y-4"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="text-dark-600 dark:text-dark-400">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-white to-dark-50 dark:from-dark-900 dark:to-dark-950">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className="heading-2 mb-2">Productos Destacados</h2>
              <p className="text-dark-600 dark:text-dark-400">
                Descubre nuestra selección de productos más populares
              </p>
            </div>
            <Link
              to="/shop"
              className="btn-outline mt-4 md:mt-0 group"
            >
              Ver todo
              <FiArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 stagger-child">
              {featuredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 md:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-accent-500 opacity-90" />
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920')] bg-cover mix-blend-overlay opacity-30" />

        <div className="relative z-10 container-custom text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <h2 className="heading-2 text-white">
              Ofertas Especiales
            </h2>
            <p className="text-xl text-white/90">
              Aprovecha hasta un 50% de descuento en productos seleccionados.
              Por tiempo limitado.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center px-8 py-4 bg-white text-primary-600 font-semibold rounded-full hover:bg-dark-100 transition-colors"
            >
              Ver Ofertas
              <FiArrowRight className="ml-2" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 md:py-24 bg-white dark:bg-dark-900">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="heading-2 mb-2">Comprar por Categoría</h2>
            <p className="text-dark-600 dark:text-dark-400 max-w-2xl mx-auto">
              Explora nuestras categorías y encuentra exactamente lo que buscas
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {['hombre', 'mujer', 'accesorios', 'calzado'].map((category, index) => (
              <motion.div
                key={category}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Link
                  to={`/shop?category=${category}`}
                  className="group relative aspect-square rounded-2xl overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent z-10" />
                  <img
                    src={`https://source.unsplash.com/random/400x400?${category}`}
                    alt={category}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
                    <h3 className="text-xl font-semibold text-white capitalize">
                      {category}
                    </h3>
                    <p className="text-white/80 text-sm">
                      Ver productos
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-16 md:py-24 bg-dark-900 text-white">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <h2 className="heading-2">Suscríbete y Ahorra</h2>
            <p className="text-dark-300">
              Recibe 10% de descuento en tu primera compra al suscribirte a nuestro newsletter.
            </p>
            <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Tu email"
                className="input flex-1 bg-dark-800 border-dark-700 text-white placeholder-dark-500"
              />
              <Button type="submit">Suscribirse</Button>
            </form>
            <p className="text-sm text-dark-500">
              Al suscribirte aceptas nuestra política de privacidad.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
