import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  AccountType,
  ContractStatus,
  EntryDirection,
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import type {
  Account,
  Contract,
  LedgerEntry,
  Transaction,
} from 'generated/prisma/client';
import { FxService } from '../fx/fx.service';
import { PayoutQueueService } from '../payout/payout-queue.service';
import { PrismaService } from '../prisma/prisma.server';
import { TransactionsService } from '../transactions/transactions.service';
import { CreateContractDto } from './dto/create-contract.dto';

type TransactionForResponse = Transaction & {
  entries?: Array<LedgerEntry & { account: Account }>;
};

type ContractWithTransactions = Contract & {
  transactions: TransactionForResponse[];
};

const CONTRACT_INCLUDE = {
  transactions: {
    include: {
      entries: {
        include: {
          account: true,
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  },
} as const;

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
    private readonly payoutQueueService: PayoutQueueService,
    private readonly fxService: FxService,
  ) {}

  async create(createContractDto: CreateContractDto) {
    const amountUsdc = createContractDto.amountUsdc.toFixed(6);

    const contract = await this.prisma.contract.create({
      data: {
        contractorName: createContractDto.contractorName,
        freelancerName: createContractDto.freelancerName,
        freelancerWallet: createContractDto.freelancerWallet,
        amountUsdc,
        deadline: createContractDto.deadline,
        status: ContractStatus.AWAITING_DEPOSIT,
        transactions: {
          create: {
            idempotencyKey: `contract-created:${randomUUID()}`,
            type: TransactionType.CONTRACT_CREATED,
            status: TransactionStatus.COMPLETED,
            amount: amountUsdc,
            currency: 'USDC',
            metadata: {
              contractorName: createContractDto.contractorName,
              freelancerName: createContractDto.freelancerName,
              freelancerWallet: createContractDto.freelancerWallet,
              deadline: createContractDto.deadline.toISOString(),
            },
          },
        },
      },
      include: CONTRACT_INCLUDE,
    });

    return this.toContractResponse(contract);
  }

  async list() {
    const contracts = await this.prisma.contract.findMany({
      include: CONTRACT_INCLUDE,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return contracts.map((contract) => this.toContractResponse(contract));
  }

  async findById(id: string) {
    const contract = await this.findContractOrThrow(id);
    return this.toContractResponse(contract);
  }

  async mockDeposit(id: string) {
    if (process.env.ENABLE_MOCK_DEPOSIT !== 'true') {
      throw new NotFoundException('Mock deposit endpoint is disabled');
    }

    const contract = await this.findContractOrThrow(id);
    const amountUsdc = contract.amountUsdc.toString();

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `deposit:${id}:mock-deposit`,
      contractId: id,
      type: TransactionType.DEPOSIT_CONFIRMED,
      amount: amountUsdc,
      currency: 'USDC',
      metadata: {
        source: 'mock-deposit',
      },
      ledgerEntries: [
        {
          account: {
            type: AccountType.ASSET,
            ownerRef: 'USDC_ESCROW',
            currency: 'USDC',
          },
          direction: EntryDirection.DEBIT,
          amount: amountUsdc,
          currency: 'USDC',
        },
        {
          account: {
            type: AccountType.LIABILITY,
            ownerRef: 'CONTRACT_ESCROW',
            currency: 'USDC',
          },
          direction: EntryDirection.CREDIT,
          amount: amountUsdc,
          currency: 'USDC',
        },
      ],
      onCreate: async (tx) => {
        const currentContract = await tx.contract.findUnique({
          where: { id },
        });

        if (!currentContract) {
          throw new NotFoundException(`Contract ${id} was not found`);
        }

        if (currentContract.status !== ContractStatus.AWAITING_DEPOSIT) {
          throw new BadRequestException(
            `Contract cannot receive a deposit from status ${currentContract.status}`,
          );
        }

        await tx.contract.update({
          where: { id },
          data: {
            status: ContractStatus.FUNDED,
          },
        });
      },
    });

    return this.findById(id);
  }

  async approve(id: string) {
    const contract = await this.findContractOrThrow(id);

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `approve:${id}`,
      contractId: id,
      type: TransactionType.RELEASE_APPROVED,
      amount: contract.amountUsdc.toString(),
      currency: 'USDC',
      metadata: {
        payout: 'pending',
      },
      ledgerEntries: [],
      onCreate: async (tx) => {
        const currentContract = await tx.contract.findUnique({
          where: { id },
        });

        if (!currentContract) {
          throw new NotFoundException(`Contract ${id} was not found`);
        }

        if (currentContract.status !== ContractStatus.FUNDED) {
          throw new BadRequestException(
            `Contract must be funded before approval. Current status: ${currentContract.status}`,
          );
        }

        await tx.contract.update({
          where: { id },
          data: {
            status: ContractStatus.APPROVED,
          },
        });
      },
    });

    await this.createUsdcToBrlConversion({
      contractId: id,
      amountUsdc: contract.amountUsdc.toString(),
      idempotencyKey: `conversion:${id}`,
    });

    await this.payoutQueueService.addPayoutJob(id);

    return this.findById(id);
  }

  private async createUsdcToBrlConversion(input: {
    contractId: string;
    amountUsdc: string;
    idempotencyKey: string;
  }) {
    const quote = this.fxService.convertUsdcToBrl(input.amountUsdc);

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: input.idempotencyKey,
      contractId: input.contractId,
      type: TransactionType.USDC_TO_BRL_CONVERSION,
      amount: quote.amountBrl,
      currency: 'BRL',
      metadata: {
        amountUsdc: quote.amountUsdc,
        fxRate: quote.fxRate,
        amountBrl: quote.amountBrl,
        source: 'mock-fixed-rate',
      },
      ledgerEntries: [],
      onCreate: async (tx) => {
        await tx.contract.update({
          where: {
            id: input.contractId,
          },
          data: {
            fxRate: quote.fxRate,
            amountBrl: quote.amountBrl,
          },
        });
      },
    });
  }

  private async findContractOrThrow(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: CONTRACT_INCLUDE,
    });

    if (!contract) {
      throw new NotFoundException(`Contract ${id} was not found`);
    }

    return contract;
  }

  private toContractResponse(contract: ContractWithTransactions) {
    return {
      id: contract.id,
      contractorName: contract.contractorName,
      freelancerName: contract.freelancerName,
      freelancerWallet: contract.freelancerWallet,
      amountUsdc: contract.amountUsdc.toString(),
      fxRate: contract.fxRate?.toString() ?? null,
      amountBrl: contract.amountBrl?.toString() ?? null,
      status: contract.status,
      deadline: contract.deadline.toISOString(),
      createdAt: contract.createdAt.toISOString(),
      updatedAt: contract.updatedAt.toISOString(),
      transactions: contract.transactions.map((transaction) => ({
        id: transaction.id,
        type: transaction.type,
        status: transaction.status,
        amount: transaction.amount.toString(),
        currency: transaction.currency,
        metadata: transaction.metadata,
        createdAt: transaction.createdAt.toISOString(),
        updatedAt: transaction.updatedAt.toISOString(),
        entries: (transaction.entries ?? []).map((entry) => ({
          id: entry.id,
          account: {
            id: entry.account.id,
            type: entry.account.type,
            ownerRef: entry.account.ownerRef,
            currency: entry.account.currency,
          },
          direction: entry.direction,
          amount: entry.amount.toString(),
          currency: entry.currency,
          createdAt: entry.createdAt.toISOString(),
        })),
      })),
    };
  }
}
