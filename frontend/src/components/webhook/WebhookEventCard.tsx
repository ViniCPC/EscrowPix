import { CheckCircle2, XCircle } from 'lucide-react';
import type { WebhookEvent } from '../../lib/webhooks';
import { Badge, Card, Timestamp } from '../ui';

interface WebhookEventCardProps {
  event: WebhookEvent;
}

export function WebhookEventCard({ event }: WebhookEventCardProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">{event.event}</p>
          <p className="mt-1 text-xs text-muted">
            <Timestamp value={event.createdAt} />
          </p>
        </div>
        <Badge variant={event.signatureValid ? 'success' : 'danger'}>
          <span className="inline-flex items-center gap-1">
            {event.signatureValid ? (
              <CheckCircle2 className="size-3.5" />
            ) : (
              <XCircle className="size-3.5" />
            )}
            {event.signatureValid ? 'assinatura valida' : 'assinatura invalida'}
          </span>
        </Badge>
      </div>

      <pre className="max-h-56 overflow-auto rounded-md border border-brand-500/20 bg-[#050712] p-3 text-xs leading-relaxed text-[#dfffee]">
        {JSON.stringify(event.payload, null, 2)}
      </pre>

      <div className="space-y-1 text-xs text-muted">
        <p className="truncate">signature: {event.signature}</p>
        <p>timestamp: {event.timestampHeader}</p>
      </div>
    </Card>
  );
}
