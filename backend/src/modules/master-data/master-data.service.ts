import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMasterItemDto, QueryMasterItemDto } from './dto/master-data.dto';
import { ItemCategory, Prisma } from '@prisma/client';

@Injectable()
export class MasterDataService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: QueryMasterItemDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.MasterItemWhereInput = {};

    if (query.search) {
      const q = query.search.trim();
      where.OR = [
        { sku: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = query.category;
    }

    const [total, items] = await Promise.all([
      this.prisma.masterItem.count({ where }),
      this.prisma.masterItem.findMany({
        where,
        include: {
          inventoryItems: {
            select: {
              warehouseCode: true,
              binLocation: true,
              lotNumber: true,
              physicalQty: true,
              reservedQty: true,
              availableQty: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    // Calculate aggregated inventory numbers
    const enrichedItems = items.map((item) => {
      const totalPhysical = item.inventoryItems.reduce(
        (sum, inv) => sum + Number(inv.physicalQty),
        0,
      );
      const totalReserved = item.inventoryItems.reduce(
        (sum, inv) => sum + Number(inv.reservedQty),
        0,
      );
      const totalAvailable = item.inventoryItems.reduce(
        (sum, inv) => sum + Number(inv.availableQty),
        0,
      );
      const isLowStock = totalAvailable <= Number(item.minStockAlert);

      return {
        ...item,
        totalPhysical,
        totalReserved,
        totalAvailable,
        isLowStock,
        // Dual UoM representation: e.g. 50 Tấm ~ 50 * conversionRatio Kg
        totalAvailableSecondaryUom: (totalAvailable * Number(item.conversionRatio)).toFixed(2),
      };
    });

    // Low stock filter post-processing if requested
    const finalItems = query.lowStock === 'true' 
      ? enrichedItems.filter((i) => i.isLowStock)
      : enrichedItems;

    return {
      data: finalItems,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const item = await this.prisma.masterItem.findUnique({
      where: { id },
      include: {
        inventoryItems: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Không tìm thấy mã vật tư với ID: ${id}`);
    }

    return item;
  }

  async create(dto: CreateMasterItemDto) {
    const existing = await this.prisma.masterItem.findUnique({
      where: { sku: dto.sku.trim().toUpperCase() },
    });

    if (existing) {
      throw new ConflictException(`Mã SKU "${dto.sku}" đã tồn tại trong hệ sinh thái SAGO`);
    }

    return this.prisma.masterItem.create({
      data: {
        sku: dto.sku.trim().toUpperCase(),
        name: dto.name.trim(),
        category: dto.category || ItemCategory.STEEL_PLATE,
        primaryUom: dto.primaryUom,
        secondaryUom: dto.secondaryUom || 'kg',
        conversionRatio: dto.conversionRatio || 1.0,
        standardLength: dto.standardLength,
        standardWidth: dto.standardWidth,
        thickness: dto.thickness,
        density: dto.density || 7.85,
        unitPrice: dto.unitPrice || 0,
        minStockAlert: dto.minStockAlert || 0,
        maxStockLevel: dto.maxStockLevel || 1000,
      },
    });
  }

  async update(id: string, dto: Partial<CreateMasterItemDto>) {
    await this.findOne(id);

    return this.prisma.masterItem.update({
      where: { id },
      data: {
        ...(dto.sku && { sku: dto.sku.trim().toUpperCase() }),
        ...(dto.name && { name: dto.name.trim() }),
        ...(dto.category && { category: dto.category }),
        ...(dto.primaryUom && { primaryUom: dto.primaryUom }),
        ...(dto.secondaryUom && { secondaryUom: dto.secondaryUom }),
        ...(dto.conversionRatio !== undefined && { conversionRatio: dto.conversionRatio }),
        ...(dto.standardLength !== undefined && { standardLength: dto.standardLength }),
        ...(dto.standardWidth !== undefined && { standardWidth: dto.standardWidth }),
        ...(dto.thickness !== undefined && { thickness: dto.thickness }),
        ...(dto.density !== undefined && { density: dto.density }),
        ...(dto.unitPrice !== undefined && { unitPrice: dto.unitPrice }),
        ...(dto.minStockAlert !== undefined && { minStockAlert: dto.minStockAlert }),
        ...(dto.maxStockLevel !== undefined && { maxStockLevel: dto.maxStockLevel }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.masterItem.delete({
      where: { id },
    });
  }

  async getCategories() {
    return [
      { code: ItemCategory.STEEL_PLATE, label: 'Thép tấm & Thép cuộn' },
      { code: ItemCategory.STEEL_PIPE, label: 'Thép hộp & Thép ống' },
      { code: ItemCategory.ALUMINUM_PROFILE, label: 'Nhôm định hình công nghiệp' },
      { code: ItemCategory.FASTENER, label: 'Bu lông & Ốc vít cơ khí' },
      { code: ItemCategory.COATING_PAINT, label: 'Sơn & Hóa chất bề mặt' },
      { code: ItemCategory.FINISHED_GOOD, label: 'Thành phẩm cơ khí' },
      { code: ItemCategory.RAW_MATERIAL, label: 'Nguyên vật liệu thô' },
    ];
  }

  async getStats() {
    const [totalSkus, itemsWithInventory] = await Promise.all([
      this.prisma.masterItem.count(),
      this.prisma.masterItem.findMany({
        select: {
          id: true,
          unitPrice: true,
          minStockAlert: true,
          inventoryItems: {
            select: {
              availableQty: true,
              physicalQty: true,
            },
          },
        },
      }),
    ]);

    let lowStockCount = 0;
    let totalValuation = 0;

    for (const item of itemsWithInventory) {
      const avail = item.inventoryItems.reduce((s, i) => s + Number(i.availableQty), 0);
      const phys = item.inventoryItems.reduce((s, i) => s + Number(i.physicalQty), 0);
      if (avail <= Number(item.minStockAlert)) {
        lowStockCount++;
      }
      totalValuation += phys * Number(item.unitPrice);
    }

    return {
      totalSkus,
      lowStockCount,
      totalValuation,
      categoriesCount: Object.keys(ItemCategory).length,
    };
  }
}
