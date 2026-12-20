import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ItemCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface CatalogVariantInput {
  id?: string;
  colorName: string;
  colorCode?: string;
  uom?: string;
  sellPrice?: number;
  costPrice?: number;
  contractPrices?: Record<string, number>;
  weightKg?: number;
  vatPercent?: number;
  stockQty?: number;
  imageUrl?: string;
  note?: string;
}

export interface CatalogProductPayload {
  code: string;
  name: string;
  categoryCode?: string;
  groupCode?: string;
  typeCode?: string;
  brandCode?: string;
  manufacturer?: string;
  description?: string;
  productActiveStatus?: string;
  thumbnailUrl?: string;
  realPhotoUrl?: string;
  crossSectionImageUrl?: string;
  technicalDrawingFile?: string;
  manualDocumentFile?: string;
  cadPdfFile?: string;
  material?: string;
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  thicknessMm?: number;
  weightPerUnitKg?: number;
  color?: string;
  specText?: string;
  crossSectionSize?: string;
  additionalSpecs?: string;
  density?: number;
  primaryUom?: string;
  secondaryUom?: string;
  conversionNote?: string;
  costPrice?: number;
  sellPrice?: number;
  wholesalePrice?: number;
  vatPercent?: number;
  processingCost?: number;
  warehouseName?: string;
  storageBin?: string;
  stockQty?: number;
  minStockQty?: number;
  maxStockQty?: number;
  warningStockQty?: number;
  supplierOrWorkshop?: string;
  supplierItemCode?: string;
  supplierImportPrice?: number;
  leadTimeDays?: number;
  bomLevelData?: string;
  productionProcess?: string;
  machiningStages?: string;
  productionTime?: string;
  scrapRatePercent?: number;
  relatedProducts?: string;
  contractPrices?: Record<string, number>;
  aiAliases?: string[];
  colorVariants?: CatalogVariantInput[];
}

function mapStockStatus(stock: number, min: number): 'SAN_SANG' | 'SAP_HET' | 'HET_HANG' {
  if (stock <= 0) return 'HET_HANG';
  if (stock <= min) return 'SAP_HET';
  return 'SAN_SANG';
}

function mapItemCategoryEnum(catCode?: string | null, typeCode?: string | null): ItemCategory {
  const cc = (catCode || '').toUpperCase();
  const tc = (typeCode || '').toUpperCase();
  if (tc === 'APAL') return ItemCategory.ALUMINUM_PROFILE;
  if (tc === 'APFE' || tc === 'APINOX') return ItemCategory.STEEL_PLATE;
  if (tc.includes('PK')) return ItemCategory.FASTENER;
  if (cc === 'APHH') return ItemCategory.RAW_MATERIAL;
  return ItemCategory.FINISHED_GOOD;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== SUMMARY COUNTS ====================
  async getSummary() {
    const [categories, types, brands, groups, items, variants, receipts, stockAgg, lowStockCount] =
      await Promise.all([
        this.prisma.productCategory.count(),
        this.prisma.productType.count(),
        this.prisma.productBrand.count(),
        this.prisma.productGroup.count(),
        this.prisma.masterItem.count(),
        this.prisma.productVariant.count(),
        this.prisma.productInboundReceipt.count(),
        this.prisma.masterItem.aggregate({
          _sum: { totalStockQty: true },
        }),
        this.prisma.masterItem.count({
          where: { totalStockQty: { lte: 10 } },
        }),
      ]);

    const weightAgg = await this.prisma.$queryRaw<Array<{ total_kg: number; total_val: number }>>`
      SELECT
        COALESCE(SUM("stockQty" * "weightKg"), 0)::float8 AS total_kg,
        COALESCE(SUM("stockQty" * "costPrice"), 0)::float8 AS total_val
      FROM product_variants
    `;

    return {
      categoriesCount: categories,
      typesCount: types,
      brandsCount: brands,
      groupsCount: groups,
      productsCount: items,
      variantsCount: variants,
      receiptsCount: receipts,
      totalStockQty: Number(stockAgg._sum.totalStockQty || 0),
      totalWeightKg: Number(weightAgg[0]?.total_kg || 0),
      totalInventoryValue: Number(weightAgg[0]?.total_val || 0),
      lowStockCount,
    };
  }

  // ==================== 4 LỚP PHÂN LOẠI CRUD ====================
  async listCategories() {
    const [cats, counts] = await Promise.all([
      this.prisma.productCategory.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.masterItem.groupBy({ by: ['categoryCode'], _count: { id: true } }),
    ]);
    const countMap = new Map(counts.map((c) => [c.categoryCode, c._count.id]));
    return cats.map((c) => ({ ...c, productCount: countMap.get(c.code) || 0 }));
  }

  async upsertCategory(body: { id?: string; code: string; name: string; description?: string }) {
    const code = body.code.trim().toUpperCase();
    const name = body.name.trim();
    if (!code || !name) throw new BadRequestException('Mã và tên danh mục là bắt buộc');
    if (body.id) {
      return this.prisma.productCategory.update({
        where: { id: body.id },
        data: { code, name, description: body.description || '' },
      });
    }
    return this.prisma.productCategory.upsert({
      where: { code },
      update: { name, description: body.description || '' },
      create: { code, name, description: body.description || '' },
    });
  }

  async deleteCategory(id: string) {
    await this.prisma.productCategory.delete({ where: { id } });
    return { deleted: true };
  }

  async listTypes() {
    const [rows, counts, cats] = await Promise.all([
      this.prisma.productType.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.masterItem.groupBy({ by: ['typeCode'], _count: { id: true } }),
      this.prisma.productCategory.findMany(),
    ]);
    const countMap = new Map(counts.map((c) => [c.typeCode, c._count.id]));
    const catMap = new Map(cats.map((c) => [c.code, c.name]));
    return rows.map((r) => ({
      ...r,
      categoryName: (r.categoryCode && catMap.get(r.categoryCode)) || '',
      productCount: countMap.get(r.code) || 0,
    }));
  }

  async upsertType(body: {
    id?: string;
    code: string;
    name: string;
    categoryCode?: string;
    description?: string;
  }) {
    const code = body.code.trim().toUpperCase();
    const name = body.name.trim();
    if (!code || !name) throw new BadRequestException('Mã và tên loại hàng là bắt buộc');
    const data = {
      code,
      name,
      categoryCode: body.categoryCode || null,
      description: body.description || '',
    };
    if (body.id) {
      return this.prisma.productType.update({ where: { id: body.id }, data });
    }
    return this.prisma.productType.upsert({
      where: { code },
      update: data,
      create: data,
    });
  }

  async deleteType(id: string) {
    await this.prisma.productType.delete({ where: { id } });
    return { deleted: true };
  }

  async listBrands() {
    const [rows, counts] = await Promise.all([
      this.prisma.productBrand.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.masterItem.groupBy({ by: ['brandCode'], _count: { id: true } }),
    ]);
    const countMap = new Map(counts.map((c) => [c.brandCode, c._count.id]));
    return rows.map((r) => ({ ...r, productCount: countMap.get(r.code) || 0 }));
  }

  async upsertBrand(body: {
    id?: string;
    code: string;
    name: string;
    origin?: string;
    description?: string;
  }) {
    const code = body.code.trim().toUpperCase();
    const name = body.name.trim();
    if (!code || !name) throw new BadRequestException('Mã và tên thương hiệu là bắt buộc');
    const data = {
      code,
      name,
      origin: body.origin || 'Việt Nam',
      description: body.description || '',
    };
    if (body.id) {
      return this.prisma.productBrand.update({ where: { id: body.id }, data });
    }
    return this.prisma.productBrand.upsert({
      where: { code },
      update: data,
      create: data,
    });
  }

  async deleteBrand(id: string) {
    await this.prisma.productBrand.delete({ where: { id } });
    return { deleted: true };
  }

  async listGroups() {
    const [rows, counts, cats] = await Promise.all([
      this.prisma.productGroup.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.masterItem.groupBy({ by: ['groupCode'], _count: { id: true } }),
      this.prisma.productCategory.findMany(),
    ]);
    const countMap = new Map(counts.map((c) => [c.groupCode, c._count.id]));
    const catMap = new Map(cats.map((c) => [c.code, c.name]));
    return rows.map((r) => ({
      ...r,
      categoryName: (r.categoryCode && catMap.get(r.categoryCode)) || '',
      defaultDensity: Number(r.defaultDensity),
      productCount: countMap.get(r.code) || 0,
    }));
  }

  async upsertGroup(body: {
    id?: string;
    code: string;
    name: string;
    categoryCode?: string;
    defaultUom?: string;
    defaultDensity?: number;
    description?: string;
  }) {
    const code = body.code.trim().toUpperCase();
    const name = body.name.trim();
    if (!code || !name) throw new BadRequestException('Mã và tên nhóm hàng là bắt buộc');
    const data = {
      code,
      name,
      categoryCode: body.categoryCode || null,
      defaultUom: body.defaultUom || 'Cái',
      defaultDensity: Number(body.defaultDensity) || 2.7,
      description: body.description || '',
    };
    if (body.id) {
      return this.prisma.productGroup.update({ where: { id: body.id }, data });
    }
    return this.prisma.productGroup.upsert({
      where: { code },
      update: data,
      create: data,
    });
  }

  async deleteGroup(id: string) {
    await this.prisma.productGroup.delete({ where: { id } });
    return { deleted: true };
  }

  // ==================== HÀNG HÓA (MASTER_ITEMS + PRODUCT_VARIANTS) ====================
  private formatItemForUi(item: any) {
    const variants = (item.variants || []).map((v: any) => ({
      id: v.id,
      colorName: v.colorName,
      colorCode: v.colorCode || '',
      uom: v.uom || item.primaryUom,
      sellPrice: Number(v.sellPrice || 0),
      costPrice: Number(v.costPrice || 0),
      contractPrices: (v.contractPricesJson as Record<string, number>) || {},
      weightKg: Number(v.weightKg || 0),
      vatPercent: Number(v.vatPercent ?? item.vatPercent ?? 8),
      stockQty: Number(v.stockQty || 0),
      imageUrl: v.imageUrl || '',
      note: v.note || '',
    }));

    const sellPrices = variants.map((v: any) => v.sellPrice).filter((p: number) => p > 0);
    const costPrices = variants.map((v: any) => v.costPrice).filter((p: number) => p > 0);
    const minSellPrice = sellPrices.length > 0 ? Math.min(...sellPrices) : Number(item.unitPrice || 0);
    const maxSellPrice = sellPrices.length > 0 ? Math.max(...sellPrices) : Number(item.unitPrice || 0);
    const totalStockQty =
      variants.length > 0
        ? variants.reduce((s: number, v: any) => s + v.stockQty, 0)
        : Number(item.totalStockQty || 0);
    const minStock = Number(item.minStockAlert || 0);
    const extra = (item.extraSpecsJson as Record<string, any>) || {};
    const contractPrices = (item.contractPricesJson as Record<string, number>) || {};

    return {
      id: item.id,
      code: item.sku,
      name: item.name,
      categoryCode: item.categoryCode || '',
      categoryName: item.productCategory?.name || item.categoryCode || 'Chưa phân loại',
      groupCode: item.groupCode || '',
      groupName: item.productGroup?.name || item.groupCode || 'Chưa phân loại',
      typeCode: item.typeCode || '',
      typeName: item.productType?.name || item.typeCode || 'Chưa phân loại',
      brandCode: item.brandCode || '',
      brandName: item.productBrand?.name || item.brandCode || 'Chưa phân loại',
      manufacturer: item.manufacturer || item.productBrand?.name || '',
      description: item.description || '',
      productActiveStatus: item.productActiveStatus || 'Đang kinh doanh',
      thumbnailUrl: item.thumbnailUrl || variants.find((v: any) => v.imageUrl)?.imageUrl || '',
      realPhotoUrl: extra.realPhotoUrl || '',
      crossSectionImageUrl: extra.crossSectionImageUrl || '',
      technicalDrawingFile: extra.technicalDrawingFile || '',
      manualDocumentFile: extra.manualDocumentFile || '',
      cadPdfFile: extra.cadPdfFile || '',
      material: item.material || '',
      lengthMm: Number(item.standardLength || 0),
      widthMm: Number(item.standardWidth || 0),
      heightMm: Number(item.standardHeight || 0),
      thicknessMm: Number(item.thickness || 0),
      weightPerUnitKg: Number(item.conversionRatio || 0),
      color: item.color || variants[0]?.colorName || 'Tiêu chuẩn',
      specText: item.specText || '',
      crossSectionSize: extra.crossSectionSize || '',
      additionalSpecs: extra.additionalSpecs || '',
      density: Number(item.density || 7.85),
      primaryUom: item.primaryUom,
      secondaryUom: item.secondaryUom,
      conversionNote: extra.conversionNote || '',
      costPrice: costPrices.length > 0 ? costPrices[0] : Number(item.costPrice || 0),
      sellPrice: Number(item.unitPrice || 0),
      minSellPrice,
      maxSellPrice,
      wholesalePrice: Number(item.wholesalePrice || 0),
      vatPercent: Number(item.vatPercent ?? 8),
      processingCost: Number(item.processingCost || 0),
      warehouseName: item.warehouseName || 'Kho Trung tâm SAGO',
      storageBin: item.storageBin || '',
      warehouseLocation: `${item.warehouseName || 'Kho Trung tâm SAGO'}${item.storageBin ? ' • ' + item.storageBin : ''}`,
      stockQty: totalStockQty,
      minStockQty: minStock,
      maxStockQty: Number(item.maxStockLevel || 0),
      warningStockQty: Number(item.warningStockLevel || 0),
      supplierOrWorkshop: item.supplierName || '',
      supplierItemCode: item.supplierItemCode || item.sku,
      supplierImportPrice: Number(item.supplierImportPrice || 0),
      leadTimeDays: Number(item.leadTimeDays || 3),
      bomLevelData: extra.bomLevelData || '',
      productionProcess: extra.productionProcess || '',
      machiningStages: extra.machiningStages || '',
      productionTime: extra.productionTime || '',
      scrapRatePercent: Number(extra.scrapRatePercent ?? 0),
      relatedProducts: extra.relatedProducts || '',
      contractPrices,
      aiAliases: Array.isArray(item.aiAliases) ? item.aiAliases : [],
      variantCount: variants.length,
      colorVariants: variants,
      status: mapStockStatus(totalStockQty, minStock),
      createdFromReceiptId: item.createdFromReceiptId || null,
    };
  }

  async listProducts(query: {
    page?: string;
    limit?: string;
    search?: string;
    sku?: string;
    name?: string;
    categoryCode?: string;
    groupCode?: string;
    typeCode?: string;
    brandCode?: string;
    status?: string;
    minPrice?: string;
    maxPrice?: string;
    minStock?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(200, Number(query.limit) || 50));
    const skip = (page - 1) * limit;

    const where: Prisma.MasterItemWhereInput = {};
    const andConds: Prisma.MasterItemWhereInput[] = [];

    if (query.categoryCode && query.categoryCode !== 'ALL') {
      where.categoryCode = query.categoryCode;
    }
    if (query.groupCode && query.groupCode !== 'ALL') {
      where.groupCode = query.groupCode;
    }
    if (query.typeCode && query.typeCode !== 'ALL') {
      where.typeCode = query.typeCode;
    }
    if (query.brandCode && query.brandCode !== 'ALL') {
      where.brandCode = query.brandCode;
    }
    if (query.sku && query.sku.trim()) {
      andConds.push({ sku: { contains: query.sku.trim(), mode: 'insensitive' } });
    }
    if (query.name && query.name.trim()) {
      andConds.push({ name: { contains: query.name.trim(), mode: 'insensitive' } });
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const mp = Number(query.minPrice);
      if (Number.isFinite(mp)) andConds.push({ unitPrice: { gte: mp } });
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const mp = Number(query.maxPrice);
      if (Number.isFinite(mp)) andConds.push({ unitPrice: { lte: mp } });
    }
    if (query.minStock !== undefined && query.minStock !== '') {
      const ms = Number(query.minStock);
      if (Number.isFinite(ms)) andConds.push({ totalStockQty: { gte: ms } });
    }
    if (query.status === 'HET_HANG') {
      andConds.push({ totalStockQty: { lte: 0 } });
    } else if (query.status === 'SAP_HET') {
      andConds.push({ totalStockQty: { gt: 0 } }, { totalStockQty: { lte: 10 } });
    } else if (query.status === 'SAN_SANG') {
      andConds.push({ totalStockQty: { gt: 10 } });
    }
    if (query.search && query.search.trim()) {
      const q = query.search.trim();
      andConds.push({
        OR: [
          { sku: { contains: q, mode: 'insensitive' } },
          { name: { contains: q, mode: 'insensitive' } },
          { color: { contains: q, mode: 'insensitive' } },
          { variants: { some: { colorName: { contains: q, mode: 'insensitive' } } } },
        ],
      });
    }
    if (andConds.length > 0) {
      where.AND = andConds;
    }

    const dir: Prisma.SortOrder = query.sortDir === 'desc' ? 'desc' : 'asc';
    let orderBy: Prisma.MasterItemOrderByWithRelationInput = { sku: dir };
    if (query.sortBy === 'name') orderBy = { name: dir };
    else if (query.sortBy === 'stock') orderBy = { totalStockQty: dir };
    else if (query.sortBy === 'price') orderBy = { unitPrice: dir };

    const [total, items] = await Promise.all([
      this.prisma.masterItem.count({ where }),
      this.prisma.masterItem.findMany({
        where,
        include: {
          productCategory: true,
          productGroup: true,
          productType: true,
          productBrand: true,
          variants: { orderBy: { createdAt: 'asc' } },
        },
        orderBy: [orderBy],
        skip,
        take: limit,
      }),
    ]);

    return {
      data: items.map((it) => this.formatItemForUi(it)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getProduct(idOrSku: string) {
    const item = await this.prisma.masterItem.findFirst({
      where: {
        OR: [{ id: idOrSku }, { sku: { equals: idOrSku, mode: 'insensitive' } }],
      },
      include: {
        productCategory: true,
        productGroup: true,
        productType: true,
        productBrand: true,
        variants: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!item) throw new NotFoundException(`Không tìm thấy hàng hóa: ${idOrSku}`);
    return this.formatItemForUi(item);
  }

  async createProduct(dto: CatalogProductPayload) {
    const sku = dto.code.trim().toUpperCase();
    if (!sku || !dto.name?.trim()) {
      throw new BadRequestException('Mã hàng hóa và Tên hàng hóa là bắt buộc');
    }
    const existing = await this.prisma.masterItem.findUnique({ where: { sku } });
    if (existing) {
      throw new ConflictException(`Mã hàng hóa "${sku}" đã tồn tại!`);
    }

    const variants = (dto.colorVariants || []).filter((v) => v.colorName?.trim());
    const finalVariants =
      variants.length > 0
        ? variants
        : [
            {
              colorName: dto.color || 'Tiêu chuẩn',
              colorCode: '',
              uom: dto.primaryUom || 'Cái',
              sellPrice: Number(dto.sellPrice || 0),
              costPrice: Number(dto.costPrice || 0),
              contractPrices: dto.contractPrices || {},
              weightKg: Number(dto.weightPerUnitKg || 0),
              vatPercent: Number(dto.vatPercent ?? 8),
              stockQty: Number(dto.stockQty || 0),
              imageUrl: dto.thumbnailUrl || '',
            },
          ];

    const totalStock = finalVariants.reduce((s, v) => s + Number(v.stockQty || 0), 0);

    const created = await this.prisma.masterItem.create({
      data: {
        sku,
        name: dto.name.trim(),
        category: mapItemCategoryEnum(dto.categoryCode, dto.typeCode),
        categoryCode: dto.categoryCode || null,
        groupCode: dto.groupCode || null,
        typeCode: dto.typeCode || null,
        brandCode: dto.brandCode || null,
        manufacturer: dto.manufacturer || '',
        description: dto.description || '',
        productActiveStatus: dto.productActiveStatus || 'Đang kinh doanh',
        thumbnailUrl: dto.thumbnailUrl || null,
        material: dto.material || '',
        color: dto.color || finalVariants[0].colorName,
        specText: dto.specText || `${finalVariants.length} màu sắc`,
        primaryUom: dto.primaryUom || 'Cái',
        secondaryUom: dto.secondaryUom || 'kg',
        conversionRatio: Number(dto.weightPerUnitKg || 1),
        standardLength: dto.lengthMm ? Number(dto.lengthMm) : null,
        standardWidth: dto.widthMm ? Number(dto.widthMm) : null,
        standardHeight: dto.heightMm ? Number(dto.heightMm) : null,
        thickness: dto.thicknessMm ? Number(dto.thicknessMm) : null,
        density: dto.density ? Number(dto.density) : 7.85,
        costPrice: Number(dto.costPrice || 0),
        unitPrice: Number(dto.sellPrice || 0),
        wholesalePrice: Number(dto.wholesalePrice || dto.sellPrice || 0),
        vatPercent: Number(dto.vatPercent ?? 8),
        processingCost: Number(dto.processingCost || 0),
        totalStockQty: totalStock,
        minStockAlert: Number(dto.minStockQty || 0),
        maxStockLevel: Number(dto.maxStockQty || 1000),
        warningStockLevel: Number(dto.warningStockQty || 0),
        warehouseName: dto.warehouseName || 'Kho Trung tâm SAGO',
        storageBin: dto.storageBin || '',
        supplierName: dto.supplierOrWorkshop || '',
        supplierItemCode: dto.supplierItemCode || sku,
        supplierImportPrice: Number(dto.supplierImportPrice || dto.costPrice || 0),
        leadTimeDays: Number(dto.leadTimeDays || 3),
        contractPricesJson: (dto.contractPrices || {}) as Prisma.InputJsonValue,
        extraSpecsJson: {
          realPhotoUrl: dto.realPhotoUrl || '',
          crossSectionImageUrl: dto.crossSectionImageUrl || '',
          technicalDrawingFile: dto.technicalDrawingFile || '',
          manualDocumentFile: dto.manualDocumentFile || '',
          cadPdfFile: dto.cadPdfFile || '',
          crossSectionSize: dto.crossSectionSize || '',
          additionalSpecs: dto.additionalSpecs || '',
          conversionNote: dto.conversionNote || '',
          bomLevelData: dto.bomLevelData || '',
          productionProcess: dto.productionProcess || '',
          machiningStages: dto.machiningStages || '',
          productionTime: dto.productionTime || '',
          scrapRatePercent: Number(dto.scrapRatePercent ?? 0),
          relatedProducts: dto.relatedProducts || '',
        } as Prisma.InputJsonValue,
        aiAliases: (dto.aiAliases || [sku, dto.name.trim()]) as Prisma.InputJsonValue,
        variants: {
          create: finalVariants.map((v) => ({
            colorName: v.colorName.trim(),
            colorCode: v.colorCode || null,
            uom: v.uom || dto.primaryUom || 'Cái',
            sellPrice: Number(v.sellPrice || 0),
            costPrice: Number(v.costPrice || 0),
            contractPricesJson: (v.contractPrices || dto.contractPrices || {}) as Prisma.InputJsonValue,
            weightKg: Number(v.weightKg || 0),
            vatPercent: Number(v.vatPercent ?? dto.vatPercent ?? 8),
            stockQty: Number(v.stockQty || 0),
            imageUrl: v.imageUrl || null,
            note: v.note || null,
          })),
        },
      },
      include: {
        productCategory: true,
        productGroup: true,
        productType: true,
        productBrand: true,
        variants: true,
      },
    });

    return this.formatItemForUi(created);
  }

  async updateProduct(id: string, dto: CatalogProductPayload) {
    const existing = await this.prisma.masterItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Không tìm thấy hàng hóa ID: ${id}`);

    const variants = (dto.colorVariants || []).filter((v) => v.colorName?.trim());
    const totalStock =
      variants.length > 0
        ? variants.reduce((s, v) => s + Number(v.stockQty || 0), 0)
        : Number(dto.stockQty ?? existing.totalStockQty);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (variants.length > 0) {
        await tx.productVariant.deleteMany({ where: { itemId: id } });
        await tx.productVariant.createMany({
          data: variants.map((v) => ({
            itemId: id,
            colorName: v.colorName.trim(),
            colorCode: v.colorCode || null,
            uom: v.uom || dto.primaryUom || existing.primaryUom,
            sellPrice: Number(v.sellPrice || 0),
            costPrice: Number(v.costPrice || 0),
            contractPricesJson: (v.contractPrices || dto.contractPrices || {}) as Prisma.InputJsonValue,
            weightKg: Number(v.weightKg || 0),
            vatPercent: Number(v.vatPercent ?? dto.vatPercent ?? 8),
            stockQty: Number(v.stockQty || 0),
            imageUrl: v.imageUrl || null,
            note: v.note || null,
          })),
        });
      }

      return tx.masterItem.update({
        where: { id },
        data: {
          sku: dto.code ? dto.code.trim().toUpperCase() : existing.sku,
          name: dto.name?.trim() || existing.name,
          category: mapItemCategoryEnum(dto.categoryCode ?? existing.categoryCode, dto.typeCode ?? existing.typeCode),
          categoryCode: dto.categoryCode !== undefined ? dto.categoryCode || null : existing.categoryCode,
          groupCode: dto.groupCode !== undefined ? dto.groupCode || null : existing.groupCode,
          typeCode: dto.typeCode !== undefined ? dto.typeCode || null : existing.typeCode,
          brandCode: dto.brandCode !== undefined ? dto.brandCode || null : existing.brandCode,
          manufacturer: dto.manufacturer ?? existing.manufacturer,
          description: dto.description ?? existing.description,
          productActiveStatus: dto.productActiveStatus ?? existing.productActiveStatus,
          thumbnailUrl: dto.thumbnailUrl !== undefined ? dto.thumbnailUrl || null : existing.thumbnailUrl,
          material: dto.material ?? existing.material,
          color: dto.color ?? existing.color,
          specText: dto.specText ?? existing.specText,
          primaryUom: dto.primaryUom ?? existing.primaryUom,
          secondaryUom: dto.secondaryUom ?? existing.secondaryUom,
          conversionRatio: Number(dto.weightPerUnitKg ?? existing.conversionRatio),
          standardLength: dto.lengthMm !== undefined ? Number(dto.lengthMm) : existing.standardLength,
          standardWidth: dto.widthMm !== undefined ? Number(dto.widthMm) : existing.standardWidth,
          standardHeight: dto.heightMm !== undefined ? Number(dto.heightMm) : existing.standardHeight,
          thickness: dto.thicknessMm !== undefined ? Number(dto.thicknessMm) : existing.thickness,
          density: dto.density !== undefined ? Number(dto.density) : existing.density,
          costPrice: Number(dto.costPrice ?? existing.costPrice),
          unitPrice: Number(dto.sellPrice ?? existing.unitPrice),
          wholesalePrice: Number(dto.wholesalePrice ?? existing.wholesalePrice),
          vatPercent: Number(dto.vatPercent ?? existing.vatPercent),
          processingCost: Number(dto.processingCost ?? existing.processingCost),
          totalStockQty: totalStock,
          minStockAlert: Number(dto.minStockQty ?? existing.minStockAlert),
          maxStockLevel: Number(dto.maxStockQty ?? existing.maxStockLevel),
          warningStockLevel: Number(dto.warningStockQty ?? existing.warningStockLevel),
          warehouseName: dto.warehouseName ?? existing.warehouseName,
          storageBin: dto.storageBin ?? existing.storageBin,
          supplierName: dto.supplierOrWorkshop ?? existing.supplierName,
          supplierItemCode: dto.supplierItemCode ?? existing.supplierItemCode,
          supplierImportPrice: Number(dto.supplierImportPrice ?? existing.supplierImportPrice),
          leadTimeDays: Number(dto.leadTimeDays ?? existing.leadTimeDays),
          contractPricesJson: (dto.contractPrices ?? existing.contractPricesJson ?? {}) as Prisma.InputJsonValue,
          extraSpecsJson: {
            realPhotoUrl: dto.realPhotoUrl || '',
            crossSectionImageUrl: dto.crossSectionImageUrl || '',
            technicalDrawingFile: dto.technicalDrawingFile || '',
            manualDocumentFile: dto.manualDocumentFile || '',
            cadPdfFile: dto.cadPdfFile || '',
            crossSectionSize: dto.crossSectionSize || '',
            additionalSpecs: dto.additionalSpecs || '',
            conversionNote: dto.conversionNote || '',
            bomLevelData: dto.bomLevelData || '',
            productionProcess: dto.productionProcess || '',
            machiningStages: dto.machiningStages || '',
            productionTime: dto.productionTime || '',
            scrapRatePercent: Number(dto.scrapRatePercent ?? 0),
            relatedProducts: dto.relatedProducts || '',
          } as Prisma.InputJsonValue,
          aiAliases: (dto.aiAliases ?? existing.aiAliases ?? []) as Prisma.InputJsonValue,
        },
        include: {
          productCategory: true,
          productGroup: true,
          productType: true,
          productBrand: true,
          variants: { orderBy: { createdAt: 'asc' } },
        },
      });
    });

    return this.formatItemForUi(updated);
  }

  async deleteProduct(id: string) {
    await this.prisma.masterItem.delete({ where: { id } });
    return { deleted: true };
  }

  // ==================== NHẬP KHO HÀNG HÓA (ĐỒNG BỘ 2 CHIỀU VỚI POSTGRES) ====================
  async listInboundReceipts() {
    return this.prisma.productInboundReceipt.findMany({
      include: { lines: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async recalcItemTotalStock(tx: Prisma.TransactionClient, itemId: string) {
    const agg = await tx.productVariant.aggregate({
      where: { itemId },
      _sum: { stockQty: true },
    });
    await tx.masterItem.update({
      where: { id: itemId },
      data: { totalStockQty: Number(agg._sum.stockQty || 0) },
    });
  }

  async createInboundReceipt(body: {
    receiptCode: string;
    warehouseName: string;
    supplierName?: string;
    note?: string;
    lines: Array<{
      mode: 'EXISTING' | 'NEW';
      itemId?: string;
      itemSku: string;
      itemName: string;
      variantId?: string;
      colorName?: string;
      uom?: string;
      qty: number;
      costPrice?: number;
      sellPrice?: number;
      weightKg?: number;
      categoryCode?: string;
      typeCode?: string;
      brandCode?: string;
      groupCode?: string;
    }>;
  }) {
    if (!body.receiptCode?.trim() || !body.lines?.length) {
      throw new BadRequestException('Mã phiếu nhập và danh sách hàng hóa là bắt buộc');
    }

    return this.prisma.$transaction(async (tx) => {
      const receipt = await tx.productInboundReceipt.create({
        data: {
          receiptCode: body.receiptCode.trim().toUpperCase(),
          warehouseName: body.warehouseName || 'Kho Trung tâm SAGO',
          supplierName: body.supplierName || '',
          note: body.note || '',
        },
      });

      for (const l of body.lines) {
        const qty = Number(l.qty || 0);
        const sku = l.itemSku.trim().toUpperCase();
        if (l.mode === 'EXISTING') {
          const item = l.itemId
            ? await tx.masterItem.findUnique({ where: { id: l.itemId }, include: { variants: true } })
            : await tx.masterItem.findUnique({ where: { sku }, include: { variants: true } });
          if (!item) throw new NotFoundException(`Không tìm thấy hàng hóa: ${sku}`);

          let targetVariant = l.variantId
            ? item.variants.find((v) => v.id === l.variantId)
            : item.variants.find(
                (v) =>
                  v.colorName.toLowerCase() === (l.colorName || '').trim().toLowerCase(),
              );
          if (!targetVariant && item.variants.length > 0) targetVariant = item.variants[0];

          if (targetVariant) {
            await tx.productVariant.update({
              where: { id: targetVariant.id },
              data: { stockQty: { increment: qty } },
            });
          } else {
            targetVariant = await tx.productVariant.create({
              data: {
                itemId: item.id,
                colorName: l.colorName || 'Tiêu chuẩn',
                uom: l.uom || item.primaryUom,
                sellPrice: Number(l.sellPrice || item.unitPrice),
                costPrice: Number(l.costPrice || item.costPrice),
                weightKg: Number(l.weightKg || 0),
                stockQty: qty,
              },
            });
          }
          await this.recalcItemTotalStock(tx, item.id);

          await tx.productInboundLine.create({
            data: {
              receiptId: receipt.id,
              mode: 'EXISTING',
              itemId: item.id,
              itemSku: item.sku,
              itemName: item.name,
              variantId: targetVariant.id,
              colorName: targetVariant.colorName,
              uom: l.uom || targetVariant.uom || item.primaryUom,
              qty,
              costPrice: Number(l.costPrice || targetVariant.costPrice),
              sellPrice: Number(l.sellPrice || targetVariant.sellPrice),
              weightKg: Number(l.weightKg || targetVariant.weightKg),
              categoryCode: item.categoryCode,
              typeCode: item.typeCode,
              brandCode: item.brandCode,
              groupCode: item.groupCode,
            },
          });
        } else {
          const newItem = await tx.masterItem.create({
            data: {
              sku,
              name: l.itemName.trim(),
              category: mapItemCategoryEnum(l.categoryCode, l.typeCode),
              categoryCode: l.categoryCode || null,
              typeCode: l.typeCode || null,
              brandCode: l.brandCode || null,
              groupCode: l.groupCode || null,
              primaryUom: l.uom || 'Cái',
              color: l.colorName || 'Tiêu chuẩn',
              costPrice: Number(l.costPrice || 0),
              unitPrice: Number(l.sellPrice || 0),
              conversionRatio: Number(l.weightKg || 1),
              totalStockQty: qty,
              warehouseName: body.warehouseName || 'Kho Trung tâm SAGO',
              createdFromReceiptId: receipt.id,
              variants: {
                create: {
                  colorName: l.colorName || 'Tiêu chuẩn',
                  uom: l.uom || 'Cái',
                  costPrice: Number(l.costPrice || 0),
                  sellPrice: Number(l.sellPrice || 0),
                  weightKg: Number(l.weightKg || 0),
                  stockQty: qty,
                },
              },
            },
            include: { variants: true },
          });

          await tx.productInboundLine.create({
            data: {
              receiptId: receipt.id,
              mode: 'NEW',
              itemId: newItem.id,
              itemSku: newItem.sku,
              itemName: newItem.name,
              variantId: newItem.variants[0]?.id || null,
              colorName: l.colorName || 'Tiêu chuẩn',
              uom: l.uom || 'Cái',
              qty,
              costPrice: Number(l.costPrice || 0),
              sellPrice: Number(l.sellPrice || 0),
              weightKg: Number(l.weightKg || 0),
              categoryCode: l.categoryCode || null,
              typeCode: l.typeCode || null,
              brandCode: l.brandCode || null,
              groupCode: l.groupCode || null,
            },
          });
        }
      }

      return tx.productInboundReceipt.findUnique({
        where: { id: receipt.id },
        include: { lines: true },
      });
    });
  }

  async updateInboundReceipt(
    receiptId: string,
    body: {
      receiptCode?: string;
      warehouseName?: string;
      supplierName?: string;
      note?: string;
      lines: Array<{
        mode: 'EXISTING' | 'NEW';
        itemId?: string;
        itemSku: string;
        itemName: string;
        variantId?: string;
        colorName?: string;
        uom?: string;
        qty: number;
        costPrice?: number;
        sellPrice?: number;
        weightKg?: number;
        categoryCode?: string;
        typeCode?: string;
        brandCode?: string;
        groupCode?: string;
      }>;
    },
  ) {
    if (!body.lines?.length) {
      throw new BadRequestException('Danh sách hàng hóa trong phiếu nhập không được để trống');
    }

    return this.prisma.$transaction(async (tx) => {
      const oldReceipt = await tx.productInboundReceipt.findUnique({
        where: { id: receiptId },
        include: { lines: true },
      });
      if (!oldReceipt) throw new NotFoundException('Không tìm thấy phiếu nhập kho');

      // 1. Roll back effects of old lines (delta approach: undo old, apply new)
      // Track items created by this receipt so we can keep/update or remove them cleanly
      const oldCreatedItems = new Map<string, string>(); // sku -> itemId
      for (const oldLine of oldReceipt.lines) {
        if (!oldLine.itemId) continue;
        const item = await tx.masterItem.findUnique({ where: { id: oldLine.itemId } });
        if (!item) continue;

        if (oldLine.mode === 'NEW' || item.createdFromReceiptId === receiptId) {
          oldCreatedItems.set(item.sku.toUpperCase(), item.id);
          if (oldLine.variantId) {
            const v = await tx.productVariant.findUnique({ where: { id: oldLine.variantId } });
            if (v) {
              await tx.productVariant.update({
                where: { id: v.id },
                data: { stockQty: Math.max(0, Number(v.stockQty) - Number(oldLine.qty)) },
              });
            }
          }
          await this.recalcItemTotalStock(tx, item.id);
        } else if (oldLine.variantId) {
          const v = await tx.productVariant.findUnique({ where: { id: oldLine.variantId } });
          if (v) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: { stockQty: Math.max(0, Number(v.stockQty) - Number(oldLine.qty)) },
            });
          }
          await this.recalcItemTotalStock(tx, item.id);
        }
      }

      // Remove old line records
      await tx.productInboundLine.deleteMany({ where: { receiptId } });

      // Update receipt header
      await tx.productInboundReceipt.update({
        where: { id: receiptId },
        data: {
          receiptCode: body.receiptCode?.trim().toUpperCase() || oldReceipt.receiptCode,
          warehouseName: body.warehouseName || oldReceipt.warehouseName,
          supplierName: body.supplierName ?? oldReceipt.supplierName,
          note: body.note ?? oldReceipt.note,
        },
      });

      const keptCreatedItemIds = new Set<string>();

      // 2. Apply new lines
      for (const l of body.lines) {
        const qty = Number(l.qty || 0);
        const sku = l.itemSku.trim().toUpperCase();

        if (l.mode === 'EXISTING') {
          const item = l.itemId
            ? await tx.masterItem.findUnique({ where: { id: l.itemId }, include: { variants: true } })
            : await tx.masterItem.findUnique({ where: { sku }, include: { variants: true } });
          if (!item) throw new NotFoundException(`Không tìm thấy hàng hóa: ${sku}`);

          let targetVariant = l.variantId
            ? item.variants.find((v) => v.id === l.variantId)
            : item.variants.find(
                (v) => v.colorName.toLowerCase() === (l.colorName || '').trim().toLowerCase(),
              );
          if (!targetVariant && item.variants.length > 0) targetVariant = item.variants[0];

          if (targetVariant) {
            await tx.productVariant.update({
              where: { id: targetVariant.id },
              data: { stockQty: { increment: qty } },
            });
          } else {
            targetVariant = await tx.productVariant.create({
              data: {
                itemId: item.id,
                colorName: l.colorName || 'Tiêu chuẩn',
                uom: l.uom || item.primaryUom,
                sellPrice: Number(l.sellPrice || item.unitPrice),
                costPrice: Number(l.costPrice || item.costPrice),
                weightKg: Number(l.weightKg || 0),
                stockQty: qty,
              },
            });
          }
          await this.recalcItemTotalStock(tx, item.id);

          await tx.productInboundLine.create({
            data: {
              receiptId,
              mode: 'EXISTING',
              itemId: item.id,
              itemSku: item.sku,
              itemName: item.name,
              variantId: targetVariant.id,
              colorName: targetVariant.colorName,
              uom: l.uom || targetVariant.uom || item.primaryUom,
              qty,
              costPrice: Number(l.costPrice || targetVariant.costPrice),
              sellPrice: Number(l.sellPrice || targetVariant.sellPrice),
              weightKg: Number(l.weightKg || targetVariant.weightKg),
              categoryCode: item.categoryCode,
              typeCode: item.typeCode,
              brandCode: item.brandCode,
              groupCode: item.groupCode,
            },
          });
        } else {
          // Reuse item previously created by this same receipt if SKU matches
          const reusableId = oldCreatedItems.get(sku);
          if (reusableId) {
            keptCreatedItemIds.add(reusableId);
            const item = await tx.masterItem.findUnique({
              where: { id: reusableId },
              include: { variants: true },
            });
            if (item) {
              await tx.masterItem.update({
                where: { id: item.id },
                data: {
                  name: l.itemName.trim(),
                  category: mapItemCategoryEnum(l.categoryCode, l.typeCode),
                  categoryCode: l.categoryCode || null,
                  typeCode: l.typeCode || null,
                  brandCode: l.brandCode || null,
                  groupCode: l.groupCode || null,
                  primaryUom: l.uom || 'Cái',
                  color: l.colorName || 'Tiêu chuẩn',
                  costPrice: Number(l.costPrice || 0),
                  unitPrice: Number(l.sellPrice || 0),
                  conversionRatio: Number(l.weightKg || 1),
                  warehouseName: body.warehouseName || oldReceipt.warehouseName,
                },
              });
              let targetVariant = item.variants.find(
                (v) => v.colorName.toLowerCase() === (l.colorName || 'Tiêu chuẩn').trim().toLowerCase(),
              ) || item.variants[0];
              if (targetVariant) {
                await tx.productVariant.update({
                  where: { id: targetVariant.id },
                  data: {
                    colorName: l.colorName || 'Tiêu chuẩn',
                    uom: l.uom || 'Cái',
                    costPrice: Number(l.costPrice || 0),
                    sellPrice: Number(l.sellPrice || 0),
                    weightKg: Number(l.weightKg || 0),
                    stockQty: { increment: qty },
                  },
                });
              } else {
                targetVariant = await tx.productVariant.create({
                  data: {
                    itemId: item.id,
                    colorName: l.colorName || 'Tiêu chuẩn',
                    uom: l.uom || 'Cái',
                    costPrice: Number(l.costPrice || 0),
                    sellPrice: Number(l.sellPrice || 0),
                    weightKg: Number(l.weightKg || 0),
                    stockQty: qty,
                  },
                });
              }
              await this.recalcItemTotalStock(tx, item.id);
              await tx.productInboundLine.create({
                data: {
                  receiptId,
                  mode: 'NEW',
                  itemId: item.id,
                  itemSku: sku,
                  itemName: l.itemName.trim(),
                  variantId: targetVariant.id,
                  colorName: l.colorName || 'Tiêu chuẩn',
                  uom: l.uom || 'Cái',
                  qty,
                  costPrice: Number(l.costPrice || 0),
                  sellPrice: Number(l.sellPrice || 0),
                  weightKg: Number(l.weightKg || 0),
                  categoryCode: l.categoryCode || null,
                  typeCode: l.typeCode || null,
                  brandCode: l.brandCode || null,
                  groupCode: l.groupCode || null,
                },
              });
              continue;
            }
          }

          const newItem = await tx.masterItem.create({
            data: {
              sku,
              name: l.itemName.trim(),
              category: mapItemCategoryEnum(l.categoryCode, l.typeCode),
              categoryCode: l.categoryCode || null,
              typeCode: l.typeCode || null,
              brandCode: l.brandCode || null,
              groupCode: l.groupCode || null,
              primaryUom: l.uom || 'Cái',
              color: l.colorName || 'Tiêu chuẩn',
              costPrice: Number(l.costPrice || 0),
              unitPrice: Number(l.sellPrice || 0),
              conversionRatio: Number(l.weightKg || 1),
              totalStockQty: qty,
              warehouseName: body.warehouseName || oldReceipt.warehouseName,
              createdFromReceiptId: receiptId,
              variants: {
                create: {
                  colorName: l.colorName || 'Tiêu chuẩn',
                  uom: l.uom || 'Cái',
                  costPrice: Number(l.costPrice || 0),
                  sellPrice: Number(l.sellPrice || 0),
                  weightKg: Number(l.weightKg || 0),
                  stockQty: qty,
                },
              },
            },
            include: { variants: true },
          });
          keptCreatedItemIds.add(newItem.id);

          await tx.productInboundLine.create({
            data: {
              receiptId,
              mode: 'NEW',
              itemId: newItem.id,
              itemSku: newItem.sku,
              itemName: newItem.name,
              variantId: newItem.variants[0]?.id || null,
              colorName: l.colorName || 'Tiêu chuẩn',
              uom: l.uom || 'Cái',
              qty,
              costPrice: Number(l.costPrice || 0),
              sellPrice: Number(l.sellPrice || 0),
              weightKg: Number(l.weightKg || 0),
              categoryCode: l.categoryCode || null,
              typeCode: l.typeCode || null,
              brandCode: l.brandCode || null,
              groupCode: l.groupCode || null,
            },
          });
        }
      }

      // 3. Delete any NEW items that were removed from this receipt during editing
      for (const [, oldItemId] of oldCreatedItems.entries()) {
        if (!keptCreatedItemIds.has(oldItemId)) {
          await tx.masterItem.delete({ where: { id: oldItemId } });
        }
      }

      return tx.productInboundReceipt.findUnique({
        where: { id: receiptId },
        include: { lines: { orderBy: { createdAt: 'asc' } } },
      });
    });
  }

  async deleteInboundReceipt(receiptId: string) {
    return this.prisma.$transaction(async (tx) => {
      const receipt = await tx.productInboundReceipt.findUnique({
        where: { id: receiptId },
        include: { lines: true },
      });
      if (!receipt) throw new NotFoundException('Không tìm thấy phiếu nhập kho');

      for (const l of receipt.lines) {
        if (!l.itemId) continue;
        const item = await tx.masterItem.findUnique({ where: { id: l.itemId } });
        if (!item) continue;

        if (l.mode === 'NEW' || item.createdFromReceiptId === receiptId) {
          await tx.masterItem.delete({ where: { id: item.id } });
        } else if (l.variantId) {
          const v = await tx.productVariant.findUnique({ where: { id: l.variantId } });
          if (v) {
            const nextQty = Math.max(0, Number(v.stockQty) - Number(l.qty));
            await tx.productVariant.update({
              where: { id: v.id },
              data: { stockQty: nextQty },
            });
          }
          await this.recalcItemTotalStock(tx, item.id);
        }
      }

      await tx.productInboundReceipt.delete({ where: { id: receiptId } });
      return { deleted: true, receiptCode: receipt.receiptCode };
    });
  }
}
