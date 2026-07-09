import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { QUEUES } from '../queues/queues.constants';
import { TransactionsService } from '../transactions/transactions.service';
import { WebhookService } from './webhook.service';
import { WebhookJobData } from './webhooks.types';

@Injectable()
@Processor(QUEUES.WEBHOOKS)
export class WebhookProcessor extends WorkerHost {
  constructor(
    private readonly webhookService: WebhookService,
    private readonly transactionsService: TransactionsService,
  ) {
    super();
  }

  async process(job: Job<WebhookJobData>) {
    const payload = this.webhookService.buildContractPaidPayload({
      contractId: job.data.contractId,
      amountBrl: job.data.amountBrl,
      status: job.data.status,
    });

    const result = await this.webhookService.sendContractPaidWebhook(payload);

    await this.transactionsService.createTransactionWithLedger({
      idempotencyKey: `webhook:${job.data.transactionId}`,
      contractId: job.data.contractId,
      type: TransactionType.WEBHOOK_SENT,
      status: TransactionStatus.COMPLETED,
      amount: job.data.amountBrl.toFixed(2),
      currency: 'BRL',
      metadata: {
        event: payload.event,
        url: result.url,
        signature: result.signature,
        timestamp: result.timestamp,
        statusCode: result.statusCode,
      },
      ledgerEntries: [],
    });

    return {
      contractId: job.data.contractId,
      event: payload.event,
      status: 'SENT',
    };
  }
}
