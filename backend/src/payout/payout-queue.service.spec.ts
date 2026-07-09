import { QUEUE_JOBS } from '../queues/queues.constants';
import { PayoutQueueService } from './payout-queue.service';

describe('PayoutQueueService', () => {
  it('adds payout jobs with a deterministic job id', async () => {
    const queue = {
      add: jest.fn().mockResolvedValue({ id: 'payout:contract-1' }),
    };
    const service = new PayoutQueueService(queue as never);

    await service.addPayoutJob('contract-1');

    expect(queue.add).toHaveBeenCalledWith(
      QUEUE_JOBS.PROCESS_PAYOUT,
      { contractId: 'contract-1' },
      expect.objectContaining({
        jobId: 'payout:contract-1',
        attempts: 3,
      }),
    );
  });
});
