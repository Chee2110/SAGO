import { Controller, Get, Post, Body, Patch, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleCode } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(RoleCode.ADM)
  async findAll() {
    return this.usersService.findAll();
  }

  @Get('roles')
  async findRoles() {
    return this.usersService.findRoles();
  }

  @Get('audit-logs')
  async findAuditLogs() {
    return this.usersService.findAuditLogs();
  }

  @Patch('roles/:code')
  @Roles(RoleCode.ADM)
  async updateRolePermissions(
    @Param('code') code: RoleCode,
    @Body('permissions') permissions: Record<string, unknown>,
  ) {
    return this.usersService.updateRolePermissions(code, permissions);
  }

  @Post()
  @Roles(RoleCode.ADM)
  async createUser(@Body() body: any) {
    return this.usersService.createUser(body);
  }

  @Patch(':id/status')
  @Roles(RoleCode.ADM)
  async updateStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.usersService.updateStatus(id, isActive);
  }
}
