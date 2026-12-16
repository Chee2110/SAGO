import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL database successfully.');
    } catch (error) {
      this.logger.warn(
        `Database at localhost:5434 is not reachable yet (${error instanceof Error ? error.message.split('\n').pop() : 'offline'}). Running in standalone/fallback mode.`
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
