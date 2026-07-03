import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

// @Global() means we only import PrismaModule once in AppModule,
// and every other module can inject PrismaService without re-importing it.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
