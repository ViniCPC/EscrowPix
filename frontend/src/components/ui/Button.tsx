import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[linear-gradient(100deg,#9945ff_0%,#14f195_100%)] text-[#07110d] shadow-glow hover:brightness-110 focus-visible:outline-brand-500',
  secondary:
    'border border-border bg-surface/80 text-ink hover:border-brand-500/70 hover:bg-brand-50/40 focus-visible:outline-brand-500',
  danger:
    'bg-risk-600 text-white hover:bg-risk-700 focus-visible:outline-risk-600',
};

export function Button({
  children,
  className,
  disabled,
  leadingIcon,
  loading = false,
  trailingIcon,
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold shadow-panel transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        className,
      )}
      disabled={disabled || loading}
      type={type}
      {...props}
    >
      {loading ? <Spinner className="size-4" /> : leadingIcon}
      <span>{children}</span>
      {!loading && trailingIcon}
    </button>
  );
}
