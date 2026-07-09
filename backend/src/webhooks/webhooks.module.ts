import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { QUEUES } from '../queues/queues.constants';
import { QueuesModule } from '../queues/queues.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { WebhookReceiverController } from './webhook-receiver.controller';
import { WebhookProcessor } from './webhook.processor';
import { WebhookQueueService } from './webhook-queue.service';
import { WebhookService } from './webhook.service';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: isTest
    ? [PrismaModule]
    : [
        PrismaModule,
        QueuesModule,
        TransactionsModule,
        BullModule.registerQueue({
          name: QUEUES.WEBHOOKS,
        }),
      ],
  controllers: [WebhookReceiverController],
  providers: [
    WebhookService,
    ...(isTest
      ? [
          {
            provide: WebhookQueueService,
            useValue: {
              addContractPaidWebhookJob: async (input: {
                contractId: string;
              }) => ({
                id: `webhook:contract-paid:${input.contractId}`,
              }),
            },
          },
        ]
      : [WebhookQueueService, WebhookProcessor]),
  ],
  exports: [WebhookQueueService, WebhookService],
})
export class WebhooksModule {}
