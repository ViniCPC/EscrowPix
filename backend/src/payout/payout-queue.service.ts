import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QUEUE_JOBS, QUEUES } from '../queues/queues.constants';
import { PayoutJobData } from './payout.types';

@Injectable()
export class PayoutQueueService {
  constructor(
    @InjectQueue(QUEUES.PAYOUT)
    private readonly payoutQueue: Queue<PayoutJobData>,
  ) {}

  async addPayoutJob(contractId: string) {
    return this.payoutQueue.add(
      QUEUE_JOBS.PROCESS_PAYOUT,
      { contractId },
      {
        jobId: `payout:${contractId}`,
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
