import { Processor, WorkerHost } from '@nestjs/bullmq';
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Job } from 'bullmq';
import {
  ContractStatus,
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { PrismaService } from '../prisma/prisma.server';
import { QUEUES } from '../queues/queues.constants';
import { TransactionsService } from '../transactions/transactions.service';
import { WebhookQueueService } from '../webhooks/webhook-queue.service';
import { PIX_PROVIDER } from './pix-provider.interface';
import type { PixProvider } from './pix-provider.interface';
import { PayoutJobData } from './payout.types';

@Injectable()
@Processor(QUEUES.PAYOUT)
export class PayoutProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
    private readonly webhookQueueService: WebhookQueueService,
    @Inject(PIX_PROVIDER)
    private readonly pixProvider: PixProvider,
  ) {
    super();
  }

  async process(job: Job<PayoutJobData>) {
    const { contractId } = job.data;
    const contract = await this.prisma.contract.findUnique({
      where: {
        id: contractId,
      },
    });

    if (!contract) {
      throw new NotFoundException(`Contract ${contractId} was not found`);
    }

    if (contract.status === ContractStatus.PAID) {
      return {
        contractId,
        status: ContractStatus.PAID,
      };
    }

    if (contract.status !== ContractStatus.APPROVED) {
      throw new BadRequestException(
        `Contract must be approved before payout. Current status: ${contract.status}`,
      );
    }

    const amountBrl = this.getPayoutAmountBrl(contract);
    const pixKey = contract.freelancerWallet;
    const payoutIdempotencyKey = `payout:${contractId}`;

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `${payoutIdempotencyKey}:created`,
      contractId,
      type: TransactionType.PIX_PAYOUT_CREATED,
      status: TransactionStatus.PROCESSING,
      amount: amountBrl.toFixed(2),
      currency: 'BRL',
      metadata: {
        jobId: job.id,
        pixKey,
      },
      ledgerEntries: [],
    });

    const pixResult = await this.pixProvider.sendPix({
      contractId,
      amountBrl,
      pixKey,
      idempotencyKey: payoutIdempotencyKey,
    });

    if (pixResult.status !== 'PAID') {
      throw new BadRequestException(`PIX payout failed for contract ${contractId}`);
    }

    const paidTransaction =
      await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `${payoutIdempotencyKey}:paid`,
      contractId,
      type: TransactionType.PIX_PAYOUT_PAID,
      status: TransactionStatus.COMPLETED,
      amount: amountBrl.toFixed(2),
      currency: 'BRL',
      metadata: pixResult,
      ledgerEntries: [],
      onCreate: async (tx) => {
        await tx.contract.update({
          where: {
            id: contractId,
          },
          data: {
            status: ContractStatus.PAID,
          },
        });
      },
    });

    await this.webhookQueueService.addContractPaidWebhookJob({
      transactionId: paidTransaction.id,
      contractId,
      amountBrl,
      status: pixResult.status,
    });

    return {
      contractId,
      providerPaymentId: pixResult.providerPaymentId,
      status: pixResult.status,
    };
  }

  private getPayoutAmountBrl(contract: {
    amountBrl: { toString(): string } | null;
  }) {
    if (!contract.amountBrl) {
      throw new BadRequestException(
        'Contract BRL amount must be calculated before payout',
      );
    }

    const amount = Number(contract.amountBrl.toString());

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Contract payout amount must be positive');
    }

    return amount;
  }
}
