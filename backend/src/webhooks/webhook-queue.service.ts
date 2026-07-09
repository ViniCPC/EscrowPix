import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QUEUE_JOBS, QUEUES } from '../queues/queues.constants';
import { WebhookJobData } from './webhooks.types';

@Injectable()
export class WebhookQueueService {
  constructor(
    @InjectQueue(QUEUES.WEBHOOKS)
    private readonly webhookQueue: Queue<WebhookJobData>,
  ) {}

  async addContractPaidWebhookJob(input: WebhookJobData) {
    return this.webhookQueue.add(QUEUE_JOBS.PROCESS_WEBHOOK, input, {
      jobId: `webhook:contract-paid:${input.contractId}`,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: false,
      removeOnFail: false,
    });
  }
}
