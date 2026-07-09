import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { QUEUES } from '../queues/queues.constants';
import { QueuesModule } from '../queues/queues.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { PIX_PROVIDER } from './pix-provider.interface';
import { PixProviderMock } from './pix-provider.mock';
import { PayoutProcessor } from './payout.processor';
import { PayoutQueueService } from './payout-queue.service';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: isTest
    ? [WebhooksModule]
    : [
        PrismaModule,
        QueuesModule,
        TransactionsModule,
        WebhooksModule,
        BullModule.registerQueue({
          name: QUEUES.PAYOUT,
        }),
      ],
  providers: [
    {
      provide: PIX_PROVIDER,
      useClass: PixProviderMock,
    },
    ...(isTest
      ? [
          {
            provide: PayoutQueueService,
            useValue: {
              addPayoutJob: async (contractId: string) => ({
                id: `payout:${contractId}`,
              }),
            },
          },
        ]
      : [PayoutQueueService, PayoutProcessor]),
  ],
  exports: [PayoutQueueService],
})
export class PayoutModule {}
