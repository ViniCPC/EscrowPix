import { ShieldCheck } from 'lucide-react';
import { useWebhookEvents } from '../../hooks/useWebhookEvents';
import { getErrorMessage } from '../../lib/errors';
import { Card, EmptyState, Spinner } from '../ui';
import { WebhookEventCard } from './WebhookEventCard';

interface WebhookFeedProps {
  contractId?: string;
}

export function WebhookFeed({ contractId }: WebhookFeedProps) {
  const eventsQuery = useWebhookEvents(contractId);

  if (eventsQuery.isLoading) {
    return (
      <Card className="flex min-h-36 items-center justify-center gap-3 text-muted">
        <Spinner />
        <span className="text-sm font-medium">Carregando webhooks</span>
      </Card>
    );
  }

  if (eventsQuery.isError) {
    return (
      <EmptyState
        icon={<ShieldCheck className="size-5" />}
        message={getErrorMessage(eventsQuery.error)}
        title="Nao foi possivel carregar webhooks"
      />
    );
  }

  if (!eventsQuery.data || eventsQuery.data.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="size-5" />}
        message="Quando o payout PIX for pago, o webhook assinado aparece aqui."
        title="Nenhum webhook recebido"
      />
    );
  }

  return (
    <div className="grid gap-4">
      {eventsQuery.data.map((event) => (
        <WebhookEventCard event={event} key={event.id} />
      ))}
    </div>
  );
}
