'use client';

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiShoppingCart,
  FiSearch,
  FiMenu,
  FiX,
  FiUser,
  FiHeart,
  FiSun,
  FiMoon,
  FiLogOut,
  FiSettings,
  FiPackage,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { isAdminRole, ROLES, getRoleLabel } from '../../utils/roles';

const Navbar = ({ isCartOpen, setIsCartOpen }) => {
  const { user, logout, switchRole, isAuthenticated } = useAuth();
  const { itemCount } = useCart();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Efecto para detectar scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = () => {
      setIsProfileOpen(false);
    };

    if (isProfileOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => document.removeEventListener('click', handleClickOutside);
  }, [isProfileOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsProfileOpen(false);
  };

  const handleRoleChange = async (e) => {
    const role = e.target.value;
    if (!role) return;
    await switchRole(role);
    window.location.reload();
  };

  const navLinks = [
    { name: 'Inicio', path: '/' },
    { name: 'Tienda', path: '/shop' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/90 dark:bg-dark-950/90 backdrop-blur-md shadow-lg'
          : 'bg-transparent'
      }`}
    >
      <nav className="container-custom">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="text-2xl md:text-3xl font-display font-bold text-gradient"
            >
              TIENDA
            </motion.div>
          </Link>

          {/* Nav Links - Desktop */}
          <div className="hidden lg:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="font-medium text-dark-700 dark:text-dark-300 hover:text-primary-600 dark:hover:text-primary-500 transition-colors duration-200"
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2 md:space-x-4">
            {/* Search */}
            <div className="relative">
              {searchOpen ? (
                <motion.form
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 200, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  onSubmit={handleSearch}
                  className="absolute right-0 flex items-center"
                >
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar..."
                    className="input pr-10 w-full"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="absolute right-3 text-dark-500 hover:text-dark-700"
                  >
                    <FiX size={18} />
                  </button>
                </motion.form>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                >
                  <FiSearch size={20} />
                </button>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
            >
              <AnimatePresence mode="wait">
                {darkMode ? (
                  <motion.div
                    key="sun"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                  >
                    <FiSun size={20} className="text-accent-500" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="moon"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                  >
                    <FiMoon size={20} />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

             {/* User Menu */}
             {isAuthenticated ? (
               <div className="relative">
                 <button
                   onClick={(e) => {
                     e.stopPropagation();
                     setIsProfileOpen(!isProfileOpen);
                   }}
                   className="flex items-center space-x-2 p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                 >
                   {user.avatar ? (
                     <img
                       src={user.avatar}
                       alt={user.name}
                       className="w-8 h-8 rounded-full object-cover"
                     />
                   ) : (
                     <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                       <span className="text-primary-600 dark:text-primary-400 font-medium">
                         {user.name.charAt(0).toUpperCase()}
                       </span>
                     </div>
                   )}
                   <span className="hidden md:inline font-medium">
                     {user.name.split(' ')[0]}
                   </span>
                 </button>

                 <AnimatePresence>
                   {isProfileOpen && (
                     <motion.div
                       initial={{ opacity: 0, y: -10 }}
                       animate={{ opacity: 1, y: 0 }}
                       exit={{ opacity: 0, y: -10 }}
                       className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-900 rounded-lg shadow-xl border border-dark-200 dark:border-dark-800 py-2"
                     >
                       <div className="px-4 py-2 border-b border-dark-200 dark:border-dark-800">
                         <p className="font-medium">{user.name}</p>
                         <p className="text-sm text-dark-500 dark:text-dark-400">
                           {user.email}
                         </p>
                       </div>

                       <Link
                         to="/profile"
                         onClick={() => setIsProfileOpen(false)}
                         className="flex items-center px-4 py-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                       >
                         <FiUser className="mr-3" />
                         Mi Perfil
                       </Link>

                       <Link
                         to="/orders"
                         onClick={() => setIsProfileOpen(false)}
                         className="flex items-center px-4 py-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                       >
                         <FiPackage className="mr-3" />
                         Mis Órdenes
                       </Link>

                      {isAdminRole(user?.role) && (
                        <Link
                          to="/admin/products"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center px-4 py-2 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors text-primary-600 dark:text-primary-400"
                        >
                          <FiSettings className="mr-3" />
                          Administración
                        </Link>
                      )}

                      {user?.role === 'SUPERADMIN' && (
                        <div className="px-4 py-2">
                          <label className="block text-xs font-medium text-dark-600 dark:text-dark-400 mb-1">
                            Cambiar rol activo
                          </label>
                          <select
                            defaultValue={user?.role}
                            onChange={handleRoleChange}
                            className="input w-full text-sm"
                          >
                            {ROLES.map((role) => (
                              <option key={role} value={role}>
                                {getRoleLabel(role)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                         <FiLogOut className="mr-3" />
                         Cerrar Sesión
                       </button>
                     </motion.div>
                   )}
                 </AnimatePresence>
               </div>
             ) : (
               <div className="flex items-center space-x-2">
                 <Link
                   to="/login"
                   className="btn-primary hidden md:flex items-center space-x-2"
                 >
                   <FiUser size={18} />
                   <span>Iniciar Sesión</span>
                 </Link>
                 <Link
                   to="/register"
                   className="btn-outline hidden md:flex ml-2 items-center space-x-2"
                 >
                   <FiUser size={18} />
                   <span>Crear Cuenta</span>
                 </Link>
               </div>
             )}

            {/* Cart */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
            >
              <FiShoppingCart size={20} />
              {itemCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center font-medium"
                >
                  {itemCount > 99 ? '99+' : itemCount}
                </motion.span>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
            >
              {isMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden overflow-hidden"
            >
              <div className="py-4 space-y-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMenuOpen(false)}
                    className="block py-2 px-4 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                  >
                    {link.name}
                  </Link>
                ))}

                {/* Mobile User Menu */}
                {isAuthenticated && (
                  <div className="border-t border-dark-200 dark:border-dark-700 mt-4 pt-4 space-y-2">
                    <Link
                      to="/profile"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center py-2 px-4 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      <FiUser className="mr-3" />
                      Mi Perfil
                    </Link>

                    <Link
                      to="/cart"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center py-2 px-4 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                    >
                      <FiShoppingCart className="mr-3" />
                      Carrito
                    </Link>

                  {isAdminRole(user?.role) && (
                        <Link
                          to="/admin/products"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center py-2 px-4 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors text-primary-600 dark:text-primary-400"
                        >
                          <FiSettings className="mr-3" />
                          Administración
                        </Link>
                      )}

                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center w-full py-2 px-4 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      <FiLogOut className="mr-3" />
                      Cerrar Sesión
                    </button>
                  </div>
                )}

                 {!isAuthenticated ? (
                   <div className="flex items-center justify-center btn-primary mt-4 space-x-2">
                     <Link
                       to="/login"
                       onClick={() => setIsMenuOpen(false)}
                       className="btn-primary"
                     >
                       <FiUser size={18} />
                       <span>Iniciar Sesión</span>
                     </Link>
                     <Link
                       to="/register"
                       onClick={() => setIsMenuOpen(false)}
                       className="btn-outline ml-2"
                     >
                       <FiUser size={18} />
                       <span>Crear Cuenta</span>
                     </Link>
                   </div>
                 ) : (
                   <div className="flex items-center justify-center btn-primary mt-4">
                     <Link
                       to="/profile"
                       onClick={() => setIsMenuOpen(false)}
                       className="btn-primary"
                     >
                       <FiUser className="mr-3" />
                       Mi Perfil
                     </Link>
                   </div>
                 )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};

export default Navbar;
