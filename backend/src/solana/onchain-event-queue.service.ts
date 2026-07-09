import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QUEUE_JOBS, QUEUES } from '../queues/queues.constants';
import { ProcessOnchainEventJobData } from './solana.types';

@Injectable()
export class OnchainEventQueueService {
  constructor(
    @InjectQueue(QUEUES.RECONCILIATION)
    private readonly queue: Queue<ProcessOnchainEventJobData>,
  ) {}

  async addProcessOnchainEventJob(onchainEventId: string) {
    return this.queue.add(
      QUEUE_JOBS.PROCESS_ONCHAIN_EVENT,
      { onchainEventId },
      {
        jobId: `process-onchain-event:${onchainEventId}`,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: false,
        removeOnFail: false,
      },
    );
  }
}
