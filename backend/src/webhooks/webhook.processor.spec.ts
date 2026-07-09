import {
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { WebhookProcessor } from './webhook.processor';

describe('WebhookProcessor', () => {
  it('sends a contract paid webhook and records WEBHOOK_SENT', async () => {
    const webhookService = {
      buildContractPaidPayload: jest.fn(() => ({
        event: 'contract.paid',
        contractId: 'contract-1',
        amountBrl: 500,
        status: 'PAID',
      })),
      sendContractPaidWebhook: jest.fn().mockResolvedValue({
        url: 'http://localhost:3000/webhook-receiver',
        signature: 'sha256=signature',
        timestamp: '1783632000',
        statusCode: 201,
      }),
    };
    const transactionsService = {
      createTransactionWithLedger: jest.fn(),
    };
    const processor = new WebhookProcessor(
      webhookService as never,
      transactionsService as never,
    );

    const response = await processor.process({
      data: {
        transactionId: 'transaction-paid',
        contractId: 'contract-1',
        amountBrl: 500,
        status: 'PAID',
      },
    } as never);

    expect(webhookService.sendContractPaidWebhook).toHaveBeenCalledWith({
      event: 'contract.paid',
      contractId: 'contract-1',
      amountBrl: 500,
      status: 'PAID',
    });
    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'webhook:transaction-paid',
        contractId: 'contract-1',
        type: TransactionType.WEBHOOK_SENT,
        status: TransactionStatus.COMPLETED,
        amount: '500.00',
        currency: 'BRL',
      }),
    );
    expect(response).toEqual({
      contractId: 'contract-1',
      event: 'contract.paid',
      status: 'SENT',
    });
  });
});
