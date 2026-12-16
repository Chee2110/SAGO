import { Controller, Get, Post, Param, Query, Body, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { ConfirmPickListDto } from './dto/inventory.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleCode } from '@prisma/client';

@Controller('api/v1/inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async findAll(
    @Query('warehouseCode') warehouseCode?: string,
    @Query('search') search?: string,
  ) {
    return this.inventoryService.findAll(warehouseCode, search);
  }

  @Get('stats')
  async getStats() {
    return this.inventoryService.getStats();
  }

  @Get('pick-list')
  async getPickList() {
    return this.inventoryService.getPickList();
  }

  @Post('pick-list/:orderId/confirm')
  @Roles(RoleCode.ADM, RoleCode.WHS)
  async confirmPick(
    @Param('orderId') orderId: string,
    @Body() dto: ConfirmPickListDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.inventoryService.confirmPick(orderId, userId, dto?.notes);
  }
}
