import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import PasswordRequirements from '../../components/ui/PasswordRequirements';
import { useAuthActions } from '../../hooks/useAuth';
import { isStrongPassword } from '../../utils/password';

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuthActions();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const from = location.state?.from || '/';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '', form: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password, confirmPassword } = formData;

    const newErrors = {};
    if (!isStrongPassword(password)) newErrors.password = 'La contraseña aún no cumple los requisitos';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    const result = await register({ name, email, password });
    setIsSubmitting(false);
    if (result.success) navigate(from, { replace: true });
    else setErrors({ form: result.error });
  };

  const field = (name) => ({ name, value: formData[name], onChange: handleChange, error: errors[name], required: true });

  return (
    <div className="container-custom py-12 md:py-20">
      <div className="max-w-md mx-auto">
        <h1 className="heading-2 mb-8">Crea tu cuenta</h1>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Nombre completo" autoComplete="name" minLength={2} maxLength={100} {...field('name')} />
          <Input label="Email" type="email" autoComplete="email" {...field('email')} />
          <div>
            <Input label="Contraseña" type="password" autoComplete="new-password" maxLength={72} {...field('password')} />
            <PasswordRequirements password={formData.password} />
          </div>
          <Input label="Repite la contraseña" type="password" autoComplete="new-password" maxLength={72} {...field('confirmPassword')} />
          {errors.form && <p role="alert" className="text-red-600 dark:text-red-400">{errors.form}</p>}
          <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>Crear cuenta</Button>
        </form>
        <p className="mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" state={{ from }} className="link">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
