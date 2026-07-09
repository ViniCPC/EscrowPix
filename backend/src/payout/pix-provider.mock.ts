import { Injectable } from '@nestjs/common';
import { PixProvider } from './pix-provider.interface';

@Injectable()
export class PixProviderMock implements PixProvider {
  async sendPix(input: {
    contractId: string;
    amountBrl: number;
    pixKey: string;
    idempotencyKey: string;
  }) {
    await this.waitForMockDelay();

    return {
      providerPaymentId: `pix_mock_${this.sanitize(input.idempotencyKey)}`,
      status: 'PAID' as const,
    };
  }

  private async waitForMockDelay() {
    const defaultDelay = process.env.NODE_ENV === 'test' ? 0 : 2000;
    const delayMs = Number(process.env.PIX_MOCK_DELAY_MS ?? defaultDelay);

    if (!Number.isFinite(delayMs) || delayMs <= 0) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  private sanitize(value: string) {
    return value.replace(/[^a-zA-Z0-9_-]/g, '_');
  }
}
