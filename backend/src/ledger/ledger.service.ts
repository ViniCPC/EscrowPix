import { BadRequestException, Injectable } from '@nestjs/common';
import { AccountType, EntryDirection, Prisma } from 'generated/prisma/client';
import type { Account, LedgerEntry } from 'generated/prisma/client';

export interface LedgerAccountInput {
  type: AccountType;
  ownerRef: string;
  currency: string;
}

export interface LedgerEntryInput {
  account: LedgerAccountInput;
  direction: EntryDirection;
  amount: string;
  currency: string;
}

@Injectable()
export class LedgerService {
  async createEntries(
    tx: Prisma.TransactionClient,
    transactionId: string,
    entries: LedgerEntryInput[],
  ) {
    if (entries.length === 0) {
      return [];
    }

    this.validateBalancedEntries(entries);

    const createdEntries: Array<LedgerEntry & { account: Account }> = [];

    for (const entry of entries) {
      const amount = this.normalizeAmount(entry.amount);
      const account = await tx.account.upsert({
        where: {
          type_ownerRef_currency: {
            type: entry.account.type,
            ownerRef: entry.account.ownerRef,
            currency: entry.account.currency,
          },
        },
        create: {
          type: entry.account.type,
          ownerRef: entry.account.ownerRef,
          currency: entry.account.currency,
        },
        update: {},
      });

      createdEntries.push(
        await tx.ledgerEntry.create({
          data: {
            transactionId,
            accountId: account.id,
            direction: entry.direction,
            amount,
            currency: entry.currency,
          },
          include: {
            account: true,
          },
        }),
      );
    }

    return createdEntries;
  }

  private validateBalancedEntries(entries: LedgerEntryInput[]) {
    const totalsByCurrency = new Map<string, bigint>();

    for (const entry of entries) {
      if (entry.account.currency !== entry.currency) {
        throw new BadRequestException('Ledger entry currency mismatch');
      }

      const amount = this.toMinorUnits(entry.amount);
      const currentTotal = totalsByCurrency.get(entry.currency) ?? 0n;
      const signedAmount =
        entry.direction === EntryDirection.DEBIT ? amount : -amount;

      totalsByCurrency.set(entry.currency, currentTotal + signedAmount);
    }

    for (const [currency, total] of totalsByCurrency.entries()) {
      if (total !== 0n) {
        throw new BadRequestException(
          `Ledger entries are not balanced for ${currency}`,
        );
      }
    }
  }

  private normalizeAmount(amount: string) {
    const minorUnits = this.toMinorUnits(amount);
    const raw = minorUnits.toString().padStart(7, '0');
    const whole = raw.slice(0, -6);
    const decimals = raw.slice(-6);

    return `${whole}.${decimals}`;
  }

  private toMinorUnits(amount: string) {
    if (!/^\d+(\.\d{1,6})?$/.test(amount)) {
      throw new BadRequestException('Ledger amount must have up to 6 decimals');
    }

    const [whole, decimal = ''] = amount.split('.');
    const minorUnits = BigInt(`${whole}${decimal.padEnd(6, '0')}`);

    if (minorUnits <= 0n) {
      throw new BadRequestException('Ledger amount must be greater than zero');
    }

    return minorUnits;
  }
}
