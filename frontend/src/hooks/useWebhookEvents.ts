import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { WebhookEvent } from '../lib/webhooks';

export function useWebhookEvents(contractId?: string) {
  return useQuery({
    queryKey: ['webhook-events', contractId ?? 'all'],
    refetchInterval: 3000,
    queryFn: async () => {
      const response = await api.get<WebhookEvent[]>('/webhook-receiver/events', {
        params: contractId ? { contractId } : undefined,
      });
      return response.data;
    },
  });
}
