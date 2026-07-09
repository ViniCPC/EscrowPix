import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { FxModule } from '../fx/fx.module';
import { PayoutModule } from '../payout/payout.module';
import { PrismaModule } from '../prisma/prisma.module';
import { QUEUES } from '../queues/queues.constants';
import { QueuesModule } from '../queues/queues.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { OnchainEventProcessor } from './onchain-event.processor';
import { OnchainEventQueueService } from './onchain-event-queue.service';
import { SolanaService } from './solana.service';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: isTest
    ? [FxModule, PrismaModule]
    : [
        FxModule,
        PayoutModule,
        PrismaModule,
        QueuesModule,
        TransactionsModule,
        BullModule.registerQueue({
          name: QUEUES.RECONCILIATION,
        }),
      ],
  providers: [
    SolanaService,
    ...(isTest
      ? [
          {
            provide: OnchainEventQueueService,
            useValue: {
              addProcessOnchainEventJob: async (onchainEventId: string) => ({
                id: `process-onchain-event:${onchainEventId}`,
              }),
            },
          },
        ]
      : [OnchainEventQueueService, OnchainEventProcessor]),
  ],
  exports: [SolanaService],
})
export class SolanaModule {}
