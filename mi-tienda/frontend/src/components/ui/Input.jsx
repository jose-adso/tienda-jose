'use client';

import { forwardRef, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import clsx from 'clsx';

const Input = forwardRef(
  (
    {
      label,
      error,
      icon,
      type = 'text',
      className = '',
      wrapperClassName = '',
      showPassword: externalShowPassword,
      setShowPassword: externalSetShowPassword,
      ...props
    },
    ref
  ) => {
    const [internalShowPassword, setInternalShowPassword] = useState(false);
    const showPassword = externalShowPassword !== undefined ? externalShowPassword : internalShowPassword;
    const setShowPassword = externalSetShowPassword || setInternalShowPassword;

    const isPassword = type === 'password';

    return (
      <div className={clsx('space-y-1.5', wrapperClassName)}>
        {label && (
          <label className="block text-sm font-medium text-dark-700 dark:text-dark-300">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            type={isPassword && showPassword ? 'text' : type}
            className={clsx(
              'input',
              icon && 'pl-10',
              isPassword && 'pr-10',
              error && 'border-red-500 focus:ring-red-500 focus:border-red-500',
              className
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-500 hover:text-dark-700"
            >
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          )}
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
