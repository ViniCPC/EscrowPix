export interface PixProvider {
  sendPix(input: {
    contractId: string;
    amountBrl: number;
    pixKey: string;
    idempotencyKey: string;
  }): Promise<{
    providerPaymentId: string;
    status: 'PAID' | 'FAILED';
  }>;
}

export const PIX_PROVIDER = Symbol('PIX_PROVIDER');
