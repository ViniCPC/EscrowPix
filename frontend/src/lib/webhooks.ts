export interface WebhookEvent {
  id: string;
  event: string;
  contractId: string | null;
  payload: unknown;
  signature: string;
  timestampHeader: string;
  signatureValid: boolean;
  createdAt: string;
}
