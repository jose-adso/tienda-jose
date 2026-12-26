import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button, { GoogleButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useAuthActions } from '../../hooks/useAuth';
import { getApiUrl } from '../../utils/apiConfig';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginWithTokens } = useAuth();
  const { login } = useAuthActions();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const from = location.state?.from || '/';

  // Regreso de Google: los tokens llegan en el fragmento de la URL
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const failed = new URLSearchParams(window.location.search).has('error');
    const accessToken = hash.get('token');
    if (!accessToken && !failed) return;

    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (failed) {
      setError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      return;
    }
    loginWithTokens({ accessToken, refreshToken: hash.get('refreshToken') }).then((user) => {
      if (user) {
        toast.success('Sesión iniciada con Google');
        navigate('/', { replace: true });
      } else {
        setError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { identifier, password } = Object.fromEntries(new FormData(e.currentTarget));
    setIsSubmitting(true);
    setError('');
    const result = await login(identifier, password);
    setIsSubmitting(false);
    if (result.success) navigate(from, { replace: true });
    else setError(result.error);
  };

  return (
    <div className="container-custom py-12 md:py-20">
      <div className="max-w-md mx-auto">
        <h1 className="heading-2 mb-8">Inicia sesión</h1>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Email o usuario" name="identifier" autoComplete="username" required />
          <Input label="Contraseña" name="password" type="password" autoComplete="current-password" required />
          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>Iniciar sesión</Button>
        </form>
        {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
          <GoogleButton
            fullWidth
            className="mt-3"
            onClick={() => {
              window.location.href = `${getApiUrl()}/auth/google`;
            }}
          />
        )}
        <p className="mt-6">
          ¿No tienes cuenta?{' '}
          <Link to="/register" state={{ from }} className="link">Crea una</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
