import { QUEUE_JOBS } from '../queues/queues.constants';
import { WebhookQueueService } from './webhook-queue.service';

describe('WebhookQueueService', () => {
  it('adds contract paid webhook jobs with a deterministic job id', async () => {
    const queue = {
      add: jest.fn().mockResolvedValue({
        id: 'webhook:contract-paid:contract-1',
      }),
    };
    const service = new WebhookQueueService(queue as never);

    await service.addContractPaidWebhookJob({
      transactionId: 'transaction-paid',
      contractId: 'contract-1',
      amountBrl: 500,
      status: 'PAID',
    });

    expect(queue.add).toHaveBeenCalledWith(
      QUEUE_JOBS.PROCESS_WEBHOOK,
      {
        transactionId: 'transaction-paid',
        contractId: 'contract-1',
        amountBrl: 500,
        status: 'PAID',
      },
      expect.objectContaining({
        jobId: 'webhook:contract-paid:contract-1',
        attempts: 3,
      }),
    );
  });
});
