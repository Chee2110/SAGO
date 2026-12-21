import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { OperationsService } from './operations.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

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

  @Get('datasets')
  async listDatasets() {
    return this.operationsService.listDatasets();
  }

  @Get('datasets/:key')
  async getDataset(@Param('key') key: string) {
    return this.operationsService.getDataset(key);
  }

  @Put('datasets/:key')
  async putDataset(@Param('key') key: string, @Body() body: any) {
    return this.operationsService.putDataset(key, body);
  }

  // Per-user AI chat history (isolated strictly by JWT req.user.id)
  @UseGuards(JwtAuthGuard)
  @Get('chat-sessions')
  async listChatSessions(@Req() req: any) {
    return this.operationsService.listChatSessions(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('chat-sessions')
  async saveChatSession(@Req() req: any, @Body() body: any) {
    return this.operationsService.upsertChatSession(req.user.id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Put('chat-sessions/:sessionId')
  async updateChatSession(
    @Req() req: any,
    @Param('sessionId') sessionId: string,
    @Body() body: any,
  ) {
    return this.operationsService.upsertChatSession(req.user.id, { ...body, id: sessionId });
  }

  @UseGuards(JwtAuthGuard)
  @Delete('chat-sessions/:sessionId')
  async deleteChatSession(@Req() req: any, @Param('sessionId') sessionId: string) {
    return this.operationsService.deleteChatSession(req.user.id, sessionId);
  }
}

