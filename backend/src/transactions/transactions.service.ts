import { Injectable } from '@nestjs/common';
import {
  TransactionStatus,
  TransactionType,
  Prisma,
} from 'generated/prisma/client';
import type { Account, LedgerEntry, Transaction } from 'generated/prisma/client';
import {
  LedgerEntryInput,
  LedgerService,
} from '../ledger/ledger.service';
import { PrismaService } from '../prisma/prisma.server';

export type TransactionWithLedger = Transaction & {
  entries: Array<LedgerEntry & { account: Account }>;
};

interface CreateTransactionWithLedgerInput {
  idempotencyKey: string;
  contractId: string;
  type: TransactionType;
  status?: TransactionStatus;
  amount: string;
  currency: string;
  metadata?: Prisma.InputJsonValue;
  ledgerEntries?: LedgerEntryInput[];
  onCreate?: (tx: Prisma.TransactionClient) => Promise<void>;
}

const TRANSACTION_INCLUDE = {
  entries: {
    include: {
      account: true,
    },
    orderBy: {
      createdAt: 'asc',
    },
  },
} as const;

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledgerService: LedgerService,
  ) {}

  async createTransactionWithLedger(
    input: CreateTransactionWithLedgerInput,
  ): Promise<TransactionWithLedger> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingTransaction = await tx.transaction.findUnique({
          where: {
            idempotencyKey: input.idempotencyKey,
          },
          include: TRANSACTION_INCLUDE,
        });

        if (existingTransaction) {
          return existingTransaction;
        }

        await input.onCreate?.(tx);

        const transaction = await tx.transaction.create({
          data: {
            idempotencyKey: input.idempotencyKey,
            contractId: input.contractId,
            type: input.type,
            status: input.status ?? TransactionStatus.COMPLETED,
            amount: input.amount,
            currency: input.currency,
            metadata: input.metadata,
          },
          include: TRANSACTION_INCLUDE,
        });

        await this.ledgerService.createEntries(
          tx,
          transaction.id,
          input.ledgerEntries ?? [],
        );

        return tx.transaction.findUniqueOrThrow({
          where: {
            id: transaction.id,
          },
          include: TRANSACTION_INCLUDE,
        });
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        return this.findByIdempotencyKey(input.idempotencyKey);
      }

      throw error;
    }
  }

  private async findByIdempotencyKey(idempotencyKey: string) {
    return this.prisma.transaction.findUniqueOrThrow({
      where: {
        idempotencyKey,
      },
      include: TRANSACTION_INCLUDE,
    });
  }

  private isUniqueConstraintError(error: unknown) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
