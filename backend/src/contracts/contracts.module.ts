import { Module } from '@nestjs/common';
import { FxModule } from '../fx/fx.module';
import { PayoutModule } from '../payout/payout.module';
import { PrismaModule } from '../prisma/prisma.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';

@Module({
  imports: [FxModule, PayoutModule, PrismaModule, TransactionsModule],
  controllers: [ContractsController],
  providers: [ContractsService],
})
export class ContractsModule {}
