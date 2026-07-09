import { BadRequestException } from '@nestjs/common';
import {
  AccountType,
  EntryDirection,
} from 'generated/prisma/client';
import { LedgerService } from './ledger.service';

describe('LedgerService', () => {
  it('creates balanced double-entry ledger entries', async () => {
    const service = new LedgerService();
    const tx = {
      account: {
        upsert: jest.fn(({ create }) => ({
          id: `${create.type}:${create.ownerRef}:${create.currency}`,
          ...create,
        })),
      },
      ledgerEntry: {
        create: jest.fn(({ data }) => ({
          id: `entry:${data.accountId}`,
          ...data,
          createdAt: new Date('2026-07-09T12:00:00.000Z'),
          account: {
            id: data.accountId,
          },
        })),
      },
    };

    await service.createEntries(tx as never, 'transaction-1', [
      {
        account: {
          type: AccountType.ASSET,
          ownerRef: 'USDC_ESCROW',
          currency: 'USDC',
        },
        direction: EntryDirection.DEBIT,
        amount: '100.000000',
        currency: 'USDC',
      },
      {
        account: {
          type: AccountType.LIABILITY,
          ownerRef: 'CONTRACT_ESCROW',
          currency: 'USDC',
        },
        direction: EntryDirection.CREDIT,
        amount: '100.000000',
        currency: 'USDC',
      },
    ]);

    expect(tx.account.upsert).toHaveBeenCalledTimes(2);
    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(2);
  });

  it('rejects unbalanced ledger entries', async () => {
    const service = new LedgerService();

    await expect(
      service.createEntries({} as never, 'transaction-1', [
        {
          account: {
            type: AccountType.ASSET,
            ownerRef: 'USDC_ESCROW',
            currency: 'USDC',
          },
          direction: EntryDirection.DEBIT,
          amount: '100.000000',
          currency: 'USDC',
        },
        {
          account: {
            type: AccountType.LIABILITY,
            ownerRef: 'CONTRACT_ESCROW',
            currency: 'USDC',
          },
          direction: EntryDirection.CREDIT,
          amount: '99.000000',
          currency: 'USDC',
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
