export interface ContractPaidWebhookPayload extends Record<string, string | number> {
  event: 'contract.paid';
  contractId: string;
  amountBrl: number;
  status: 'PAID';
}

export interface WebhookJobData {
  transactionId: string;
  contractId: string;
  amountBrl: number;
  status: 'PAID';
}
