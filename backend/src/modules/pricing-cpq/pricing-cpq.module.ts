import { Module } from '@nestjs/common';
import { PricingCpqController } from './pricing-cpq.controller';
import { PricingCpqService } from './pricing-cpq.service';

@Module({
  controllers: [PricingCpqController],
  providers: [PricingCpqService],
  exports: [PricingCpqService],
})
export class PricingCpqModule {}

