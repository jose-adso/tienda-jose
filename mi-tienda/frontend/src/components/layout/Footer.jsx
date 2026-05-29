import { Link } from 'react-router-dom';
import { FiInstagram, FiTwitter, FiFacebook, FiYoutube } from 'react-icons/fi';

const Footer = () => {
  return (
    <footer className="bg-dark-900 text-white">
      <div className="container-custom py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <h3 className="text-2xl font-display font-bold text-gradient">
                TIENDA
              </h3>
            </Link>
            <p className="text-dark-400 leading-relaxed">
              Tu destino para productos de alta calidad. Ofrecemos lo mejor en moda, tecnología y estilo de vida.
            </p>
            <div className="flex space-x-4">
              <a
                href="#"
                className="p-2 rounded-lg bg-dark-800 hover:bg-primary-600 transition-all duration-200"
              >
                <FiInstagram size={18} />
              </a>
              <a
                href="#"
                className="p-2 rounded-lg bg-dark-800 hover:bg-primary-600 transition-all duration-200"
              >
                <FiTwitter size={18} />
              </a>
              <a
                href="#"
                className="p-2 rounded-lg bg-dark-800 hover:bg-primary-600 transition-all duration-200"
              >
                <FiFacebook size={18} />
              </a>
              <a
                href="#"
                className="p-2 rounded-lg bg-dark-800 hover:bg-primary-600 transition-all duration-200"
              >
                <FiYoutube size={18} />
              </a>
            </div>
          </div>

          {/* Tienda */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Tienda</h4>
            <ul className="space-y-3">
              <li>
                <Link
                  to="/shop"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Todos los Productos
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=hombre"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Hombre
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=mujer"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Mujer
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=accesorios"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Accesorios
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=calzado"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Calzado
                </Link>
              </li>
            </ul>
          </div>

          {/* Soporte */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Soporte</h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="#"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Contacto
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Envíos
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Devoluciones
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Preguntas Frecuentes
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-dark-400 hover:text-white transition-colors"
                >
                  Términos y Condiciones
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-lg font-semibold mb-4">
              Suscríbete a nuestro Newsletter
            </h4>
            <p className="text-dark-400 mb-4">
              Recibe las últimas noticias y ofertas exclusivas.
            </p>
            <form className="space-y-3">
              <input
                type="email"
                placeholder="Tu email"
                className="input bg-dark-800 border-dark-700 text-white placeholder-dark-500"
              />
              <button
                type="submit"
                className="btn-primary w-full"
              >
                Suscribirse
              </button>
            </form>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-dark-800 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-dark-500 text-sm text-center md:text-left">
            &copy; {new Date().getFullYear()} Tienda Moderna. Todos los derechos reservados.
          </p>
          <div className="flex space-x-6 text-sm">
            <a
              href="#"
              className="text-dark-500 hover:text-white transition-colors"
            >
              Política de Privacidad
            </a>
            <a
              href="#"
              className="text-dark-500 hover:text-white transition-colors"
            >
              Términos de Servicio
            </a>
            <a
              href="#"
              className="text-dark-500 hover:text-white transition-colors"
            >
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
