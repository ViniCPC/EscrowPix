import {
  ContractStatus,
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { PayoutProcessor } from './payout.processor';

const decimal = (value: string) => ({
  toString: () => value,
});

const buildContract = (overrides = {}) => ({
  id: 'contract-1',
  onChainAddress: null,
  contractorName: 'Empresa X',
  freelancerName: 'Joao Freelancer',
  freelancerWallet: 'pix-key',
  amountUsdc: decimal('100.000000'),
  fxRate: decimal('5.000000'),
  amountBrl: decimal('500.00'),
  status: ContractStatus.APPROVED,
  deadline: new Date('2026-07-20T23:59:59.000Z'),
  createdAt: new Date('2026-07-09T12:00:00.000Z'),
  updatedAt: new Date('2026-07-09T12:00:00.000Z'),
  ...overrides,
});

describe('PayoutProcessor', () => {
  it('creates payout transactions, sends PIX, and marks the contract as paid', async () => {
    const prisma = {
      contract: {
        findUnique: jest.fn().mockResolvedValue(buildContract()),
      },
    };
    const txContractUpdate = jest.fn();
    const transactionsService = {
      createTransactionWithLedger: jest.fn(async (input) => {
        if (input.onCreate) {
          await input.onCreate({
            contract: {
              update: txContractUpdate,
            },
          });
        }

        return {
          id: 'transaction-paid',
        };
      }),
    };
    const webhookQueueService = {
      addContractPaidWebhookJob: jest.fn(),
    };
    const pixProvider = {
      sendPix: jest.fn().mockResolvedValue({
        providerPaymentId: 'pix_mock_payout_contract-1',
        status: 'PAID',
      }),
    };
    const processor = new PayoutProcessor(
      prisma as never,
      transactionsService as never,
      webhookQueueService as never,
      pixProvider,
    );

    const response = await processor.process({
      id: 'payout:contract-1',
      data: {
        contractId: 'contract-1',
      },
    } as never);

    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'payout:contract-1:created',
        type: TransactionType.PIX_PAYOUT_CREATED,
        status: TransactionStatus.PROCESSING,
        amount: '500.00',
        currency: 'BRL',
      }),
    );
    expect(pixProvider.sendPix).toHaveBeenCalledWith({
      contractId: 'contract-1',
      amountBrl: 500,
      pixKey: 'pix-key',
      idempotencyKey: 'payout:contract-1',
    });
    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'payout:contract-1:paid',
        type: TransactionType.PIX_PAYOUT_PAID,
        status: TransactionStatus.COMPLETED,
        amount: '500.00',
        currency: 'BRL',
      }),
    );
    expect(txContractUpdate).toHaveBeenCalledWith({
      where: {
        id: 'contract-1',
      },
      data: {
        status: ContractStatus.PAID,
      },
    });
    expect(webhookQueueService.addContractPaidWebhookJob).toHaveBeenCalledWith({
      transactionId: 'transaction-paid',
      contractId: 'contract-1',
      amountBrl: 500,
      status: 'PAID',
    });
    expect(response).toEqual({
      contractId: 'contract-1',
      providerPaymentId: 'pix_mock_payout_contract-1',
      status: 'PAID',
    });
  });
});
