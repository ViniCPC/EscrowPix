import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ContractsModule } from './contracts/contracts.module';
import { SolanaModule } from './solana/solana.module';

@Module({
  imports: [ContractsModule, SolanaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
