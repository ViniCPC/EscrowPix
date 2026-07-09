import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

const redisPort = Number(process.env.REDIS_PORT ?? 6379);

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number.isFinite(redisPort) ? redisPort : 6379,
      },
    }),
  ],
  exports: [BullModule],
})
export class QueuesModule {}
