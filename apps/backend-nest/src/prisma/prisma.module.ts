import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global() // @Global katkhelli PrismaService t-chaf f ga3 l-modules bla mat-importiha kolla mra
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}