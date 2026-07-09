export interface ParsedOnchainEvent {
  signature: string;
  programId: string;
  eventType: 'deposit' | 'approve';
  contractId: string;
  slot: bigint;
  payload: {
    event: string;
    contractId: string;
    escrow?: string;
    amount?: string;
  };
}

export interface ProcessOnchainEventJobData {
  onchainEventId: string;
}
