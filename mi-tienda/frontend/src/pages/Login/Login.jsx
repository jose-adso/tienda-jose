'use client';

import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiEye, FiEyeOff, FiUser, FiArrowRight } from 'react-icons/fi';
import { useAuthActions } from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';
import { getApiBaseUrl } from '../../utils/apiConfig';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading } = useAuthActions();

  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  // Check for Google OAuth callback parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    const token = urlParams.get('token');
    const refreshToken = urlParams.get('refreshToken');
    const error = urlParams.get('error');

    if (success && token && refreshToken) {
      // Google login successful - store tokens and redirect
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);

      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);

      navigate(from, { replace: true });
      toast.success('¡Bienvenido! Has iniciado sesión con Google.');
    } else if (error) {
      // Google login failed
      toast.error('Error al iniciar sesión con Google. Por favor, intenta de nuevo.');
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [navigate, from]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || loading) return;

    setIsSubmitting(true);

    try {
      const result = await login(formData.identifier, formData.password);
      if (result.success) {
        navigate(from, { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    const apiBaseUrl = getApiBaseUrl();
    const googleAuthUrl = apiBaseUrl
      ? `${apiBaseUrl}/api/auth/google`
      : '/api/auth/google';

    window.location.href = googleAuthUrl;
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 dark:from-dark-950 dark:via-dark-900 dark:to-dark-950 py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="heading-2 mb-2">Bienvenido de nuevo</h1>
          <p className="text-dark-600 dark:text-dark-400">
            Inicia sesión para acceder a tu cuenta
          </p>
        </div>

        {/* Form */}
        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Usuario o email"
              type="text"
              name="identifier"
              value={formData.identifier}
              onChange={handleChange}
              placeholder="joserojas o tu@email.com"
              icon={<FiUser />}
              required
              autoComplete="username"
            />

            <Input
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              icon={<FiLock />}
              required
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="rounded border-dark-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-dark-600 dark:text-dark-400">Recordarme</span>
              </label>
              <a href="#" className="text-primary-600 hover:text-primary-700">
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            <Button
              type="submit"
              fullWidth
              isLoading={loading || isSubmitting}
              disabled={loading || isSubmitting}
              size="lg"
              icon={<FiArrowRight />}
            >
              Iniciar Sesión
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dark-300 dark:border-dark-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white dark:bg-dark-900 text-dark-500">
                O continúa con
              </span>
            </div>
          </div>

          {/* Social Login */}
          <div className="space-y-3">
            <Button
              variant="outline"
              fullWidth
              onClick={handleGoogleLogin}
              disabled={!import.meta.env.VITE_GOOGLE_CLIENT_ID}
              icon={<img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />}
            >
              Continuar con Google
            </Button>
            {!import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <p className="text-sm text-dark-500 dark:text-dark-400 text-center">
                Google login no configurado
              </p>
            )}
          </div>

          {/* Register Link */}
          <p className="text-center mt-6 text-dark-600 dark:text-dark-400">
            ¿No tienes cuenta?{' '}
            <Link
              to="/register"
              state={{ from: location.state?.from }}
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              Regístrate gratis
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
