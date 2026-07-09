import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({
  children,
  className,
  padded = true,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface/85 shadow-panel backdrop-blur',
        padded && 'p-5',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
