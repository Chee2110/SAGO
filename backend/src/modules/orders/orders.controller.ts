import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  QueryOrderDto,
  UpdateOrderStatusDto,
  MergeOrdersDto,
  SplitOrderDto,
} from './dto/order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RoleCode } from '@prisma/client';

@Controller('api/v1/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async findAll(@Query() query: QueryOrderDto) {
    return this.ordersService.findAll(query);
  }

  @Get('dashboard-stats')
  async getDashboardStats() {
    return this.ordersService.getDashboardStats();
  }

  @Post('merge')
  @Roles(RoleCode.ADM, RoleCode.SAL, RoleCode.DSP)
  async mergeOrders(
    @Body() dto: MergeOrdersDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.ordersService.mergeOrders(dto, userId);
  }

  @Post('split')
  @Roles(RoleCode.ADM, RoleCode.SAL, RoleCode.DSP)
  async splitOrder(
    @Body() dto: SplitOrderDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.ordersService.splitOrder(dto, userId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Post()
  @Roles(RoleCode.ADM, RoleCode.SAL)
  async create(
    @Body() dto: CreateOrderDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.ordersService.create(dto, userId);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('roleCode') roleCode: RoleCode,
  ) {
    return this.ordersService.updateStatus(id, dto, userId, roleCode);
  }
}

