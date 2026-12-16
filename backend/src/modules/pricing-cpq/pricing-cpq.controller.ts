import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { PricingCpqService } from './pricing-cpq.service';

@Controller('api/v1/pricing-cpq')
export class PricingCpqController {
  constructor(private readonly pricingCpqService: PricingCpqService) {}

  @Get('templates')
  async getTemplates() {
    return this.pricingCpqService.getTemplates();
  }

  @Put('templates/:code')
  async updateTemplate(@Param('code') code: string, @Body() body: any) {
    return this.pricingCpqService.updateTemplate(code, body);
  }

  @Get('price-rules')
  async getPriceRules() {
    return this.pricingCpqService.getPriceRules();
  }

  @Post('price-rules')
  async upsertPriceRule(@Body() body: any) {
    return this.pricingCpqService.upsertPriceRule(body);
  }

  @Get('settings/:key')
  async getCompanySetting(@Param('key') key: string) {
    return this.pricingCpqService.getCompanySetting(key);
  }

  @Put('settings/:key')
  async saveCompanySetting(@Param('key') key: string, @Body() body: any) {
    return this.pricingCpqService.saveCompanySetting(key, body);
  }

  @Post('estimations')
  async saveOrderCostEstimation(@Body() body: any) {
    return this.pricingCpqService.saveOrderCostEstimation(body);
  }

  @Post('orders-workspace')
  async saveOrderFromWorkspace(@Body() body: any) {
    return this.pricingCpqService.saveOrderFromWorkspace(body);
  }
}
