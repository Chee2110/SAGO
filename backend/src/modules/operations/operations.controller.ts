import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OperationsService } from './operations.service';

@Controller('api/v1')
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @Get('technical/drawings')
  async getDrawings() {
    return this.operationsService.getDrawings();
  }

  @Patch('technical/drawings/:id/approve')
  async approveDrawing(@Param('id') id: string) {
    return this.operationsService.approveDrawing(id);
  }

  @Get('manufacturing/orders')
  async getManufacturingOrders() {
    return this.operationsService.getManufacturingOrders();
  }

  @Post('manufacturing/orders')
  async createManufacturingOrder(@Body() body: any) {
    return this.operationsService.createManufacturingOrder(body);
  }

  @Patch('manufacturing/orders/:id')
  async updateMoProgress(@Param('id') id: string, @Body() body: any) {
    return this.operationsService.updateMoProgress(id, body);
  }

  @Patch('manufacturing/orders/:id/progress')
  async updateMoProgressAlias(@Param('id') id: string, @Body() body: any) {
    return this.operationsService.updateMoProgress(id, body);
  }

  @Get('maintenance/machines')
  async getMachines() {
    return this.operationsService.getMachines();
  }

  @Get('procurement/suppliers')
  async getSuppliers() {
    return this.operationsService.getSuppliers();
  }

  @Get('procurement/requests')
  async getPurchaseRequests() {
    return this.operationsService.getPurchaseRequests();
  }

  @Post('procurement/requests')
  async createPurchaseRequest(@Body() body: any) {
    return this.operationsService.createPurchaseRequest(body);
  }

  @Get('procurement/orders')
  async getPurchaseOrders() {
    return this.operationsService.getPurchaseOrders();
  }

  @Post('procurement/orders')
  async createPurchaseOrder(@Body() body: any) {
    return this.operationsService.createPurchaseOrder(body);
  }

  @Get('quality/inspections')
  async getQualityInspections() {
    return this.operationsService.getQualityInspections();
  }

  @Post('quality/inspections')
  async createQualityInspection(@Body() body: any) {
    return this.operationsService.createQualityInspection(body);
  }

  @Get('quality/verify/:lotNumber')
  async verifyLotQuality(@Param('lotNumber') lotNumber: string) {
    return this.operationsService.verifyLotQuality(lotNumber);
  }

  @Get('reverse-logistics/rma')
  async getRmaRequests() {
    return this.operationsService.getRmaRequests();
  }

  @Post('reverse-logistics/rma')
  async createRmaRequest(@Body() body: any) {
    return this.operationsService.createRmaRequest(body);
  }

  @Get('audit-logs')
  async getAuditLogs(@Query('limit') limit?: string) {
    return this.operationsService.getAuditLogs(Number(limit) || 50);
  }

  @Get('notifications')
  async getNotifications() {
    return this.operationsService.getNotifications();
  }

  @Patch('notifications/:id/read')
  async markNotificationRead(@Param('id') id: string) {
    return this.operationsService.markNotificationRead(id);
  }

  @Get('reports/summary')
  async getExecutiveSummary() {
    return this.operationsService.getExecutiveSummary();
  }
}

