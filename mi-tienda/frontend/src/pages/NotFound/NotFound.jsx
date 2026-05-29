'use client';

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiHome, FiArrowLeft, FiSearch } from 'react-icons/fi';

const NotFound = () => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-white dark:bg-dark-950 px-4">
      <div className="text-center max-w-lg">
        {/* 404 Number */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <h1 className="text-9xl font-bold text-gradient leading-none">
            404
          </h1>
          <div className="w-full h-2 bg-gradient-to-r from-primary-600 to-accent-500 rounded-full mt-4" />
        </motion.div>

        {/* Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            ¡Página no encontrada!
          </h2>
          <p className="text-dark-600 dark:text-dark-400 mb-8 text-lg">
            La página que estás buscando no existe o ha sido movida.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/"
              className="btn-primary flex items-center justify-center gap-2 px-6 py-3"
            >
              <FiHome size={18} />
              Ir al inicio
            </Link>
            <button
              onClick={() => window.history.back()}
              className="btn-secondary flex items-center justify-center gap-2 px-6 py-3"
            >
              <FiArrowLeft size={18} />
              Volver atrás
            </button>
          </div>

          {/* Search */}
          <div className="mt-12 max-w-md mx-auto">
            <p className="text-sm text-dark-600 dark:text-dark-400 mb-3">
              O busca lo que necesitas:
            </p>
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar productos..."
                className="input pl-10 pr-4"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    window.location.href = `/shop?search=${encodeURIComponent(e.target.value)}`;
                  }
                }}
              />
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
            </div>
          </div>
        </motion.div>

        {/* Decorative elements */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.1 }}
          transition={{ delay: 0.5 }}
          className="fixed top-20 right-20 w-64 h-64 bg-primary-600 rounded-full blur-3xl pointer-events-none"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.1 }}
          transition={{ delay: 0.7 }}
          className="fixed bottom-20 left-20 w-64 h-64 bg-accent-500 rounded-full blur-3xl pointer-events-none"
        />
      </div>
    </div>
  );
};

export default NotFound;
