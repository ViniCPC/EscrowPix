import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-white/[0.08] text-muted ring-white/[0.12]',
  info: 'bg-solana-purple/15 text-[#caa8ff] ring-solana-purple/35',
  success: 'bg-brand-50 text-brand-500 ring-brand-500/35',
  warning: 'bg-solana-magenta/15 text-[#ff9df2] ring-solana-magenta/35',
  danger: 'bg-risk-50 text-risk-600 ring-risk-600/35',
};

export function Badge({
  children,
  className,
  variant = 'neutral',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
