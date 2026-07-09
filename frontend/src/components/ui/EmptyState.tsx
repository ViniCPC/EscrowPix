import type { ReactNode } from 'react';

interface EmptyStateProps {
  action?: ReactNode;
  icon: ReactNode;
  message: string;
  title?: string;
}

export function EmptyState({ action, icon, message, title }: EmptyStateProps) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-brand-500/30 bg-surface/70 px-6 py-10 text-center shadow-panel">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-500 ring-1 ring-brand-500/25">
        {icon}
      </div>
      {title ? <p className="text-sm font-semibold text-ink">{title}</p> : null}
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
