import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RoleCode } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    });
    return users.map(({ passwordHash, twoFactorSecret, ...u }) => u);
  }

  async findRoles() {
    return this.prisma.role.findMany({
      orderBy: { code: 'asc' },
    });
  }

  async findAuditLogs(action?: string, resource?: string) {
    const where: Record<string, unknown> = {};
    if (action) where.action = action;
    if (resource) where.resource = resource;

    return this.prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            roleCode: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateRolePermissions(code: RoleCode, permissions: Record<string, unknown>) {
    return this.prisma.role.update({
      where: { code },
      data: { permissions: permissions as any },
    });
  }

  async createUser(data: {
    email: string;
    fullName: string;
    phone?: string;
    roleCode: RoleCode;
    password?: string;
  }) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });
    if (existing) {
      throw new BadRequestException('Email người dùng đã tồn tại trong hệ thống');
    }

    const defaultPassword = data.password || 'Sago@2026!';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email.toLowerCase().trim(),
        fullName: data.fullName,
        phone: data.phone,
        roleCode: data.roleCode,
        passwordHash,
      },
      include: { role: true },
    });

    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }

  async updateStatus(id: string, isActive: boolean) {
    return this.updateUserStatus(id, isActive);
  }

  async updateUserStatus(id: string, isActive: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    return this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, fullName: true, isActive: true, roleCode: true },
    });
  }
}
