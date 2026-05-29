'use client';

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiEye, FiEyeOff, FiUser, FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import { useAuthActions } from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

// Password requirements validation
const validatePasswordRequirements = (password) => {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };
};

// Password match validation
const validatePasswordMatch = (password, confirmPassword) => {
  if (!confirmPassword) return null; // No mostrar nada si no hay confirmación
  return password === confirmPassword;
};

// Password requirements component
const PasswordRequirements = ({ password }) => {
  const requirements = validatePasswordRequirements(password);

  const requirementItems = [
    { key: 'length', text: 'Mínimo 8 caracteres', met: requirements.length },
    { key: 'uppercase', text: 'Al menos una letra mayúscula', met: requirements.uppercase },
    { key: 'special', text: 'Al menos un carácter especial', met: requirements.special },
  ];

  return (
    <div className="mt-2 space-y-1">
      {requirementItems.map((req) => (
        <div
          key={req.key}
          className={`flex items-center gap-2 text-sm transition-colors ${
            req.met ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
          }`}
        >
          {req.met ? (
            <FiCheck size={14} className="flex-shrink-0" />
          ) : (
            <FiX size={14} className="flex-shrink-0" />
          )}
          <span>{req.text}</span>
        </div>
      ))}
    </div>
  );
};

// Password match indicator component
const PasswordMatchIndicator = ({ password, confirmPassword }) => {
  const isMatch = validatePasswordMatch(password, confirmPassword);

  if (isMatch === null) return null; // No mostrar nada si no hay confirmación

  return (
    <div className={`flex items-center gap-2 text-sm mt-2 transition-colors ${
      isMatch ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'
    }`}>
      {isMatch ? (
        <FiCheck size={14} className="flex-shrink-0" />
      ) : (
        <FiX size={14} className="flex-shrink-0" />
      )}
      <span>{isMatch ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden'}</span>
    </div>
  );
};

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, loading } = useAuthActions();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const from = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear error on change
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es requerido';
    } else if (formData.name.length < 2) {
      newErrors.name = 'El nombre debe tener al menos 2 caracteres';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else {
      const requirements = validatePasswordRequirements(formData.password);
      if (!requirements.length || !requirements.uppercase || !requirements.special) {
        newErrors.password = 'La contraseña no cumple con los requisitos mínimos';
      }
    }

    if (formData.confirmPassword && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const result = await register({
      name: formData.name,
      email: formData.email,
      password: formData.password,
    });

    if (result.success) {
      navigate(from, { replace: true });
    }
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
          <h1 className="heading-2 mb-2">Crear cuenta</h1>
          <p className="text-dark-600 dark:text-dark-400">
            Únete a nosotros y comienza a comprar
          </p>
        </div>

        {/* Form */}
        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Nombre completo"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Tu nombre"
              icon={<FiUser />}
              error={errors.name}
              required
            />

            <Input
              label="Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="tu@email.com"
              icon={<FiMail />}
              error={errors.email}
              required
              autoComplete="email"
            />

            <div>
              <Input
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Crea una contraseña segura"
                icon={<FiLock />}
                error={errors.password}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                required
                autoComplete="new-password"
              />
              {formData.password && <PasswordRequirements password={formData.password} />}
            </div>

            <div>
              <Input
                label="Confirmar contraseña"
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repite tu contraseña"
                icon={<FiLock />}
                error={errors.confirmPassword}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                required
                autoComplete="new-password"
              />
              {formData.confirmPassword && (
                <PasswordMatchIndicator
                  password={formData.password}
                  confirmPassword={formData.confirmPassword}
                />
              )}
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                required
                className="mt-1 rounded border-dark-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-dark-600 dark:text-dark-400">
                Acepto los{' '}
                <a href="#" className="text-primary-600 hover:underline">
                  términos de servicio
                </a>{' '}
                y la{' '}
                <a href="#" className="text-primary-600 hover:underline">
                  política de privacidad
                </a>
              </span>
            </label>

            <Button
              type="submit"
              fullWidth
              isLoading={loading}
              size="lg"
              icon={<FiArrowRight />}
            >
              Crear Cuenta
            </Button>
          </form>

          {/* Login Link */}
          <p className="text-center mt-6 text-dark-600 dark:text-dark-400">
            ¿Ya tienes cuenta?{' '}
            <Link
              to="/login"
              state={{ from: location.state?.from }}
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
