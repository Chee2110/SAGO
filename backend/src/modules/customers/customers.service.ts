import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerDto } from './dto/customers.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async findAll(search?: string) {
    const where: Prisma.CustomerWhereInput = {};
    if (search) {
      const q = search.trim();
      where.OR = [
        { customerCode: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q } },
      ];
    }

    return this.prisma.customer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Không tìm thấy khách hàng với ID: ${id}`);
    }

    return customer;
  }

  async create(dto: CreateCustomerDto) {
    const existing = await this.prisma.customer.findUnique({
      where: { customerCode: dto.customerCode.trim().toUpperCase() },
    });

    if (existing) {
      throw new ConflictException(`Mã khách hàng "${dto.customerCode}" đã tồn tại`);
    }

    return this.prisma.customer.create({
      data: {
        customerCode: dto.customerCode.trim().toUpperCase(),
        name: dto.name.trim(),
        taxId: dto.taxId,
        phone: dto.phone.trim(),
        email: dto.email?.trim().toLowerCase(),
        address: dto.address.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        creditLimit: dto.creditLimit || 0,
        paymentTermsDays: dto.paymentTermsDays || 30,
        customerTier: dto.customerTier || 'STANDARD',
      },
    });
  }
}
