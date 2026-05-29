'use client';

import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { FcGoogle } from 'react-icons/fc';
import clsx from 'clsx';

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled = false,
      className = '',
      icon,
      fullWidth = false,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary:
        'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 focus:ring-primary-500',
      secondary:
        'bg-dark-100 text-dark-900 hover:bg-dark-200 active:bg-dark-300 dark:bg-dark-800 dark:text-white dark:hover:bg-dark-700 focus:ring-dark-500',
      outline:
        'border-2 border-primary-600 text-primary-600 hover:bg-primary-600 hover:text-white focus:ring-primary-500',
      ghost:
        'text-dark-700 hover:bg-dark-100 dark:text-dark-300 dark:hover:bg-dark-800 focus:ring-dark-500',
      danger:
        'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-lg focus:ring-red-500',
      success:
        'bg-green-600 text-white hover:bg-green-700 active:bg-green-800 shadow-lg focus:ring-green-500',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-5 py-2.5 text-base gap-2',
      lg: 'px-7 py-3.5 text-lg gap-2.5',
    };

    return (
      <motion.button
        whileTap={{ scale: 0.98 }}
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <>
            {icon && <span className="text-lg">{icon}</span>}
            {children}
          </>
        )}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

export default Button;

export const GoogleButton = ({ children, ...props }) => (
  <Button variant="outline" icon={<FcGoogle size={20} />} {...props}>
    {children || 'Continuar con Google'}
  </Button>
);
