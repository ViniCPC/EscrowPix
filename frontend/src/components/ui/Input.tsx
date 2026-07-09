import type { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label: string;
}

export function Input({ className, error, id, label, ...props }: InputProps) {
  const inputId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, '-');
  const messageId = `${inputId}-error`;

  return (
    <label className="block text-sm font-medium text-ink" htmlFor={inputId}>
      <span>{label}</span>
      <input
        aria-describedby={error ? messageId : undefined}
        aria-invalid={Boolean(error)}
        className={cn(
          'mt-1.5 h-10 w-full rounded-md border bg-[#0b1020]/80 px-3 text-sm text-ink shadow-panel outline-none transition placeholder:text-muted/60 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
          error ? 'border-risk-600' : 'border-border',
          className,
        )}
        id={inputId}
        {...props}
      />
      {error ? (
        <span className="mt-1.5 block text-xs font-medium text-risk-700" id={messageId}>
          {error}
        </span>
      ) : null}
    </label>
  );
}
