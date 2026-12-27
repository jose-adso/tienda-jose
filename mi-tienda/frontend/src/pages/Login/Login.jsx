import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button, { GoogleButton } from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useAuthActions } from '../../hooks/useAuth';

const GOOGLE_ERRORS = {
  google_account_exists: 'Ya tienes una cuenta con ese email. Entra con tu contraseña.',
  google_not_configured: 'El inicio de sesión con Google aún no está disponible.',
};
const GOOGLE_FAILED = 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';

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
    const failed = new URLSearchParams(window.location.search).get('error');
    const accessToken = hash.get('token');
    if (!accessToken && !failed) return;

    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (failed) {
      setError(GOOGLE_ERRORS[failed] ?? GOOGLE_FAILED);
      return;
    }
    loginWithTokens({ accessToken, refreshToken: hash.get('refreshToken') }).then((user) => {
      if (user) {
        toast.success('Sesión iniciada con Google');
        navigate(JSON.parse(sessionStorage.getItem('returnTo')) || '/', { replace: true });
        sessionStorage.removeItem('returnTo');
      } else {
        setError(GOOGLE_FAILED);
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
        <div className="mt-3"><GoogleButton from={from} /></div>
        <p className="mt-6">
          ¿No tienes cuenta?{' '}
          <Link to="/register" state={{ from }} className="link">Crea una</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
