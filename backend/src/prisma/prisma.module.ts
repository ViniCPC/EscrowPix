import { Global, Module } from '@nestjs/common';

import { PrismaService } from './prisma.server';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
