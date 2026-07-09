import {
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { TransactionsService } from './transactions.service';

const now = new Date('2026-07-09T12:00:00.000Z');

const buildTransaction = (overrides = {}) => ({
  id: 'transaction-1',
  idempotencyKey: 'deposit:contract-1:mock-deposit',
  contractId: 'contract-1',
  type: TransactionType.DEPOSIT_CONFIRMED,
  status: TransactionStatus.COMPLETED,
  amount: {
    toString: () => '100.000000',
  },
  currency: 'USDC',
  metadata: {},
  createdAt: now,
  updatedAt: now,
  entries: [],
  ...overrides,
});

describe('TransactionsService', () => {
  it('does not duplicate ledger entries for the same idempotency key', async () => {
    const transactions = new Map<string, ReturnType<typeof buildTransaction>>();
    const tx = {
      transaction: {
        findUnique: jest.fn(({ where }) => {
          return (
            [...transactions.values()].find(
              (transaction) =>
                transaction.idempotencyKey === where.idempotencyKey,
            ) ?? null
          );
        }),
        create: jest.fn(({ data }) => {
          const transaction = buildTransaction(data);
          transactions.set(transaction.id, transaction);
          return transaction;
        }),
        findUniqueOrThrow: jest.fn(({ where }) => {
          const transaction = transactions.get(where.id);

          if (!transaction) {
            throw new Error('Transaction not found');
          }

          return transaction;
        }),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback) => callback(tx)),
      transaction: {
        findUniqueOrThrow: jest.fn(),
      },
    };
    const ledgerService = {
      createEntries: jest.fn(),
    };
    const service = new TransactionsService(
      prisma as never,
      ledgerService as never,
    );
    const input = {
      idempotencyKey: 'deposit:contract-1:mock-deposit',
      contractId: 'contract-1',
      type: TransactionType.DEPOSIT_CONFIRMED,
      amount: '100.000000',
      currency: 'USDC',
      ledgerEntries: [],
    };

    await service.createTransactionWithLedger(input);
    await service.createTransactionWithLedger(input);

    expect(tx.transaction.create).toHaveBeenCalledTimes(1);
    expect(ledgerService.createEntries).toHaveBeenCalledTimes(1);
  });
});
