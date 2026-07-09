import {
  AccountType,
  ContractStatus,
  EntryDirection,
  TransactionType,
} from 'generated/prisma/client';
import { OnchainEventProcessor } from './onchain-event.processor';

const now = new Date('2026-07-09T12:00:00.000Z');

const decimal = (value: string) => ({
  toString: () => value,
});

const buildContract = (overrides = {}) => ({
  id: 'contract-1',
  onChainAddress: 'EscrowPda',
  contractorName: 'Empresa X',
  freelancerName: 'Joao Freelancer',
  freelancerWallet: 'pix-key',
  amountUsdc: decimal('100.000000'),
  fxRate: null,
  amountBrl: null,
  status: ContractStatus.AWAITING_DEPOSIT,
  deadline: new Date('2026-07-20T23:59:59.000Z'),
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

describe('OnchainEventProcessor', () => {
  it('processes a deposit event into contract funding and ledger entries', async () => {
    const onchainEvent = {
      id: 'event-1',
      signature: 'signature-1',
      programId: 'program-1',
      eventType: 'deposit',
      contractId: 'contract-1',
      slot: 123n,
      payload: {
        event: 'deposit',
        contractId: 'contract-1',
        escrow: 'EscrowPda',
        amount: '100000000',
      },
      processedAt: null,
      createdAt: now,
    };
    const prisma = {
      onchainEvent: {
        findUnique: jest.fn().mockResolvedValue(onchainEvent),
        update: jest.fn(),
      },
      contract: {
        findFirst: jest.fn().mockResolvedValue(buildContract()),
      },
    };
    const transactionsService = {
      createTransactionWithLedger: jest.fn(),
    };
    const fxService = {
      convertUsdcToBrl: jest.fn(),
    };
    const payoutQueueService = {
      addPayoutJob: jest.fn(),
    };
    const processor = new OnchainEventProcessor(
      prisma as never,
      transactionsService as never,
      fxService as never,
      payoutQueueService as never,
    );

    const response = await processor.process({
      data: {
        onchainEventId: 'event-1',
      },
    } as never);

    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'deposit:contract-1:signature-1',
        type: TransactionType.DEPOSIT_CONFIRMED,
        amount: '100.000000',
        ledgerEntries: [
          expect.objectContaining({
            account: {
              type: AccountType.ASSET,
              ownerRef: 'USDC_ESCROW',
              currency: 'USDC',
            },
            direction: EntryDirection.DEBIT,
          }),
          expect.objectContaining({
            account: {
              type: AccountType.LIABILITY,
              ownerRef: 'CONTRACT_ESCROW',
              currency: 'USDC',
            },
            direction: EntryDirection.CREDIT,
          }),
        ],
      }),
    );
    expect(prisma.onchainEvent.update).toHaveBeenCalledWith({
      where: {
        id: 'event-1',
      },
      data: {
        processedAt: expect.any(Date),
      },
    });
    expect(response).toEqual({
      id: 'event-1',
      status: 'processed',
    });
  });

  it('processes approve events and queues payout', async () => {
    const prisma = {
      onchainEvent: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'event-2',
          signature: 'signature-2',
          eventType: 'approve',
          contractId: 'contract-1',
          payload: {
            event: 'approve',
            contractId: 'contract-1',
            escrow: 'EscrowPda',
            amount: '100000000',
          },
          processedAt: null,
        }),
        update: jest.fn(),
      },
      contract: {
        findFirst: jest
          .fn()
          .mockResolvedValue(buildContract({ status: ContractStatus.FUNDED })),
      },
    };
    const txContractUpdate = jest.fn();
    const transactionsService = {
      createTransactionWithLedger: jest.fn(async (input) => {
        await input.onCreate?.({
          contract: {
            findUnique: jest
              .fn()
              .mockResolvedValue(
                buildContract({ status: ContractStatus.FUNDED }),
              ),
            update: txContractUpdate,
          },
        });

        return {
          id: 'transaction-1',
        };
      }),
    };
    const fxService = {
      convertUsdcToBrl: jest.fn().mockReturnValue({
        amountUsdc: '100.000000',
        fxRate: '5.000000',
        amountBrl: '500.00',
      }),
    };
    const payoutQueueService = {
      addPayoutJob: jest.fn(),
    };
    const processor = new OnchainEventProcessor(
      prisma as never,
      transactionsService as never,
      fxService as never,
      payoutQueueService as never,
    );

    await processor.process({
      data: {
        onchainEventId: 'event-2',
      },
    } as never);

    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'approve:contract-1:signature-2',
        type: TransactionType.RELEASE_APPROVED,
      }),
    );
    expect(fxService.convertUsdcToBrl).toHaveBeenCalledWith('100.000000');
    expect(transactionsService.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'conversion:contract-1:signature-2',
        type: TransactionType.USDC_TO_BRL_CONVERSION,
        amount: '500.00',
        currency: 'BRL',
        metadata: {
          amountUsdc: '100.000000',
          fxRate: '5.000000',
          amountBrl: '500.00',
          source: 'mock-fixed-rate',
        },
      }),
    );
    expect(txContractUpdate).toHaveBeenCalledWith({
      where: {
        id: 'contract-1',
      },
      data: {
        status: ContractStatus.APPROVED,
      },
    });
    expect(txContractUpdate).toHaveBeenCalledWith({
      where: {
        id: 'contract-1',
      },
      data: {
        fxRate: '5.000000',
        amountBrl: '500.00',
      },
    });
    expect(payoutQueueService.addPayoutJob).toHaveBeenCalledWith('contract-1');
  });
});
