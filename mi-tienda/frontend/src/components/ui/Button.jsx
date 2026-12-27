import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { FcGoogle } from 'react-icons/fc';
import { getApiUrl } from '../../utils/apiConfig';
import clsx from 'clsx';

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  outline: 'btn-outline',
  danger: 'btn-danger',
};

const sizes = {
  sm: '!min-h-[36px] !px-3 text-sm',
  md: '',
  lg: '!min-h-[52px] !px-7 text-lg',
};

// Con `to` se comporta como enlace interno; sin él, como botón
const Button = forwardRef(
  ({ children, variant = 'primary', size = 'md', isLoading = false, disabled = false, className, icon, fullWidth = false, to, ...props }, ref) => {
    const classes = clsx(variants[variant], sizes[size], fullWidth && 'w-full', className);

    if (to) {
      return (
        <Link ref={ref} to={to} className={classes} {...props}>
          {icon}
          {children}
        </Link>
      );
    }

    return (
      <button ref={ref} type="button" disabled={disabled || isLoading} aria-busy={isLoading} className={classes} {...props}>
        {isLoading ? <span className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" /> : icon}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;

// Solo aparece si Google está configurado. `from` es la página a la que volver tras identificarse
export const GoogleButton = ({ from }) =>
  import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
    <Button
      variant="outline"
      fullWidth
      size="lg"
      icon={<FcGoogle size={20} />}
      onClick={() => {
        sessionStorage.setItem('returnTo', JSON.stringify(from));
        window.location.href = `${getApiUrl()}/auth/google`;
      }}
    >
      Continuar con Google
    </Button>
  ) : null;
