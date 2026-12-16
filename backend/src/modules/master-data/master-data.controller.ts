import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MasterDataService } from './master-data.service';
import { CreateMasterItemDto, QueryMasterItemDto } from './dto/master-data.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleCode } from '@prisma/client';

@Controller('api/v1/master-data')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get('items')
  async findAll(@Query() query: QueryMasterItemDto) {
    return this.masterDataService.findAll(query);
  }

  @Get('categories')
  async getCategories() {
    return this.masterDataService.getCategories();
  }

  @Get('stats')
  async getStats() {
    return this.masterDataService.getStats();
  }

  @Get('items/:id')
  async findOne(@Param('id') id: string) {
    return this.masterDataService.findOne(id);
  }

  @Post('items')
  @Roles(RoleCode.ADM, RoleCode.ENG, RoleCode.WHS)
  async create(@Body() dto: CreateMasterItemDto) {
    return this.masterDataService.create(dto);
  }

  @Put('items/:id')
  @Roles(RoleCode.ADM, RoleCode.ENG, RoleCode.WHS)
  async update(@Param('id') id: string, @Body() dto: Partial<CreateMasterItemDto>) {
    return this.masterDataService.update(id, dto);
  }

  @Delete('items/:id')
  @Roles(RoleCode.ADM)
  async remove(@Param('id') id: string) {
    return this.masterDataService.remove(id);
  }
}
