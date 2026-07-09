import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  AccountType,
  ContractStatus,
  EntryDirection,
  TransactionType,
} from 'generated/prisma/client';
import type { Contract } from 'generated/prisma/client';
import { FxService } from '../fx/fx.service';
import { PayoutQueueService } from '../payout/payout-queue.service';
import { PrismaService } from '../prisma/prisma.server';
import { QUEUES } from '../queues/queues.constants';
import { TransactionsService } from '../transactions/transactions.service';
import { ProcessOnchainEventJobData } from './solana.types';

@Injectable()
@Processor(QUEUES.RECONCILIATION)
export class OnchainEventProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
    private readonly fxService: FxService,
    private readonly payoutQueueService: PayoutQueueService,
  ) {
    super();
  }

  async process(job: Job<ProcessOnchainEventJobData>) {
    const onchainEvent = await this.prisma.onchainEvent.findUnique({
      where: {
        id: job.data.onchainEventId,
      },
    });

    if (!onchainEvent) {
      throw new NotFoundException(
        `On-chain event ${job.data.onchainEventId} was not found`,
      );
    }

    if (onchainEvent.processedAt) {
      return {
        id: onchainEvent.id,
        status: 'already_processed',
      };
    }

    const contract = await this.findContract(onchainEvent.contractId);

    if (onchainEvent.eventType === 'deposit') {
      await this.processDeposit(onchainEvent, contract);
    } else if (onchainEvent.eventType === 'approve') {
      await this.processApprove(onchainEvent, contract);
    } else {
      throw new BadRequestException(
        `Unsupported on-chain event type ${onchainEvent.eventType}`,
      );
    }

    await this.prisma.onchainEvent.update({
      where: {
        id: onchainEvent.id,
      },
      data: {
        processedAt: new Date(),
      },
    });

    return {
      id: onchainEvent.id,
      status: 'processed',
    };
  }

  private async processDeposit(
    onchainEvent: {
      signature: string;
      payload: unknown;
    },
    contract: Contract,
  ) {
    const amountUsdc = this.getTokenAmount(onchainEvent.payload);

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `deposit:${contract.id}:${onchainEvent.signature}`,
      contractId: contract.id,
      type: TransactionType.DEPOSIT_CONFIRMED,
      amount: amountUsdc,
      currency: 'USDC',
      metadata: this.asMetadata(onchainEvent.payload),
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
          where: {
            id: contract.id,
          },
        });

        if (!currentContract) {
          throw new NotFoundException(`Contract ${contract.id} was not found`);
        }

        if (currentContract.status === ContractStatus.AWAITING_DEPOSIT) {
          await tx.contract.update({
            where: {
              id: contract.id,
            },
            data: {
              status: ContractStatus.FUNDED,
            },
          });
        }
      },
    });
  }

  private async processApprove(
    onchainEvent: {
      signature: string;
      payload: unknown;
    },
    contract: Contract,
  ) {
    const quote = this.fxService.convertUsdcToBrl(contract.amountUsdc.toString());

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `approve:${contract.id}:${onchainEvent.signature}`,
      contractId: contract.id,
      type: TransactionType.RELEASE_APPROVED,
      amount: contract.amountUsdc.toString(),
      currency: 'USDC',
      metadata: this.asMetadata(onchainEvent.payload),
      ledgerEntries: [],
      onCreate: async (tx) => {
        const currentContract = await tx.contract.findUnique({
          where: {
            id: contract.id,
          },
        });

        if (!currentContract) {
          throw new NotFoundException(`Contract ${contract.id} was not found`);
        }

        if (currentContract.status === ContractStatus.FUNDED) {
          await tx.contract.update({
            where: {
              id: contract.id,
            },
            data: {
              status: ContractStatus.APPROVED,
            },
          });
        } else if (
          currentContract.status !== ContractStatus.APPROVED &&
          currentContract.status !== ContractStatus.PAID
        ) {
          throw new BadRequestException(
            `Contract must be funded before on-chain approval. Current status: ${currentContract.status}`,
          );
        }
      },
    });

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `conversion:${contract.id}:${onchainEvent.signature}`,
      contractId: contract.id,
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
            id: contract.id,
          },
          data: {
            fxRate: quote.fxRate,
            amountBrl: quote.amountBrl,
          },
        });
      },
    });

    await this.payoutQueueService.addPayoutJob(contract.id);
  }

  private async findContract(contractId: string) {
    const contract = await this.prisma.contract.findFirst({
      where: {
        OR: [
          {
            id: contractId,
          },
          {
            onChainAddress: contractId,
          },
        ],
      },
    });

    if (!contract) {
      throw new NotFoundException(`Contract ${contractId} was not found`);
    }

    return contract;
  }

  private getTokenAmount(payload: unknown) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      !('amount' in payload) ||
      typeof payload.amount !== 'string'
    ) {
      throw new BadRequestException('On-chain deposit amount is missing');
    }

    return this.formatTokenAmount(payload.amount);
  }

  private formatTokenAmount(rawAmount: string) {
    const decimals = Number(process.env.SOLANA_USDC_DECIMALS ?? 6);
    const scale = Number.isInteger(decimals) && decimals >= 0 ? decimals : 6;
    const raw = BigInt(rawAmount);

    if (scale === 0) {
      return raw.toString();
    }

    const padded = raw.toString().padStart(scale + 1, '0');
    const whole = padded.slice(0, -scale);
    const decimal = padded.slice(-scale);

    return `${whole}.${decimal}`;
  }

  private asMetadata(payload: unknown) {
    return JSON.parse(JSON.stringify(payload));
  }
}
