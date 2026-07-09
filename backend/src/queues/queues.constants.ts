export const QUEUES = {
  PAYOUT: 'payout',
  WEBHOOKS: 'webhooks',
  RECONCILIATION: 'reconciliation',
} as const;

export const QUEUE_JOBS = {
  PROCESS_PAYOUT: 'process-payout',
  PROCESS_WEBHOOK: 'process-webhook',
  PROCESS_ONCHAIN_EVENT: 'process-onchain-event',
} as const;
