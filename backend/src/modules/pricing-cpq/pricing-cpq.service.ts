import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PricingCpqService {
  constructor(private readonly prisma: PrismaService) {}

  async getTemplates() {
    return this.prisma.costEstimationTemplate.findMany({
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateTemplate(code: string, body: { name?: string; groupsSchema?: any; isActive?: boolean }) {
    const existing = await this.prisma.costEstimationTemplate.findUnique({ where: { code } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy gói mẫu CPQ: ${code}`);
    }
    return this.prisma.costEstimationTemplate.update({
      where: { code },
      data: {
        name: body.name ?? existing.name,
        groupsSchema: body.groupsSchema ?? existing.groupsSchema,
        isActive: body.isActive ?? existing.isActive,
        version: existing.version + 1,
      },
    });
  }

  async getPriceRules() {
    return this.prisma.priceListRule.findMany({
      orderBy: { effectiveDate: 'desc' },
    });
  }

  async upsertPriceRule(body: {
    code: string;
    name: string;
    uom: string;
    pricingType: string;
    tiersData: any;
    effectiveDate: string;
    expirationDate?: string;
  }) {
    return this.prisma.priceListRule.upsert({
      where: { code: body.code },
      update: {
        name: body.name,
        uom: body.uom,
        pricingType: body.pricingType,
        tiersData: body.tiersData,
        effectiveDate: new Date(body.effectiveDate),
        expirationDate: body.expirationDate ? new Date(body.expirationDate) : null,
      },
      create: {
        code: body.code,
        name: body.name,
        uom: body.uom,
        pricingType: body.pricingType,
        tiersData: body.tiersData,
        effectiveDate: new Date(body.effectiveDate),
        expirationDate: body.expirationDate ? new Date(body.expirationDate) : null,
      },
    });
  }

  async getCompanySetting(key: string) {
    const setting = await this.prisma.companySetting.findUnique({
      where: { settingKey: key },
    });
    return setting || { settingKey: key, settingData: {} };
  }

  async saveCompanySetting(key: string, settingData: any) {
    const saved = await this.prisma.companySetting.upsert({
      where: { settingKey: key },
      update: { settingData },
      create: { settingKey: key, settingData },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'UPDATE_COMPANY_SETTING',
        resource: 'CompanySetting',
        resourceId: saved.id,
        details: { settingKey: key },
      },
    });

    return saved;
  }

  async saveOrderCostEstimation(body: {
    orderLineId: string;
    templateCode?: string;
    breakdownData: any;
    totalDirectCost: number;
    overheadPercent: number;
    cogsFloorPrice: number;
    finalSellPrice: number;
    grossMarginPct: number;
    isLocked?: boolean;
    lockedByUserId?: string;
  }) {
    let tpl = await this.prisma.costEstimationTemplate.findFirst({
      where: body.templateCode ? { code: body.templateCode } : undefined,
    });

    if (!tpl) {
      tpl = await this.prisma.costEstimationTemplate.create({
        data: {
          code: body.templateCode || 'TPL-SHEET-METAL-V2',
          name: 'Mẫu dự toán mặc định SAGO',
          industryType: 'SHEET_METAL',
          version: 2,
          groupsSchema: {},
        },
      });
    }

    return this.prisma.orderCostEstimation.upsert({
      where: { orderLineId: body.orderLineId },
      update: {
        templateId: tpl.id,
        templateVersion: tpl.version,
        breakdownData: body.breakdownData,
        totalDirectCost: body.totalDirectCost,
        overheadPercent: body.overheadPercent,
        cogsFloorPrice: body.cogsFloorPrice,
        finalSellPrice: body.finalSellPrice,
        grossMarginPct: body.grossMarginPct,
        isLocked: Boolean(body.isLocked),
        lockedAt: body.isLocked ? new Date() : null,
        lockedByUserId: body.lockedByUserId || null,
      },
      create: {
        orderLineId: body.orderLineId,
        templateId: tpl.id,
        templateVersion: tpl.version,
        breakdownData: body.breakdownData,
        totalDirectCost: body.totalDirectCost,
        overheadPercent: body.overheadPercent,
        cogsFloorPrice: body.cogsFloorPrice,
        finalSellPrice: body.finalSellPrice,
        grossMarginPct: body.grossMarginPct,
        isLocked: Boolean(body.isLocked),
        lockedAt: body.isLocked ? new Date() : null,
        lockedByUserId: body.lockedByUserId || null,
      },
    });
  }

  async saveOrderFromWorkspace(body: {
    orderNumber: string;
    customerCode?: string;
    status: 'DRAFT' | 'PENDING_REVIEW' | 'CONFIRMED';
    totalAmount: number;
    depositRequired: number;
    deliveryAddress: string;
    slaDeliveryDate?: string;
    drawingCode?: string;
    breakdownData: any;
    customFields?: any;
    totalDirectCost: number;
    overheadPercent: number;
    cogsFloorPrice: number;
    grossMarginPct: number;
    lines: Array<{
      productName: string;
      qty: number;
      uom: string;
      unitPrice: number;
    }>;
  }) {
    const customer =
      (body.customerCode &&
        (await this.prisma.customer.findUnique({ where: { customerCode: body.customerCode } }))) ||
      (await this.prisma.customer.findFirst());

    const creator =
      (await this.prisma.user.findUnique({ where: { email: 'sales@sago.vn' } })) ||
      (await this.prisma.user.findFirst());

    if (!customer || !creator) {
      throw new NotFoundException('Chưa khởi tạo khách hàng hoặc nhân viên kinh doanh mẫu');
    }

    const existingOrder = await this.prisma.order.findUnique({
      where: { orderNumber: body.orderNumber },
    });

    const order = existingOrder
      ? await this.prisma.order.update({
          where: { id: existingOrder.id },
          data: {
            customerId: customer.id,
            status: body.status as any,
            totalAmount: body.totalAmount,
            depositRequired: body.depositRequired,
            deliveryAddress: body.deliveryAddress,
            slaDeliveryDate: body.slaDeliveryDate ? new Date(body.slaDeliveryDate) : null,
            breakdownData: body.breakdownData,
            customFields: body.customFields || {},
          },
          include: { items: true },
        })
      : await this.prisma.order.create({
          data: {
            orderNumber: body.orderNumber,
            customerId: customer.id,
            status: body.status as any,
            totalAmount: body.totalAmount,
            depositRequired: body.depositRequired,
            deliveryAddress: body.deliveryAddress,
            slaDeliveryDate: body.slaDeliveryDate ? new Date(body.slaDeliveryDate) : null,
            breakdownData: body.breakdownData,
            customFields: body.customFields || {},
            createdById: creator.id,
            items: {
              create: (body.lines || []).map((ln) => ({
                productName: ln.productName,
                orderQty: ln.qty,
                uom: ln.uom,
                unitPrice: ln.unitPrice,
                lineTotal: ln.qty * ln.unitPrice,
              })),
            },
          },
          include: { items: true },
        });

    const firstLineId = order.items[0]?.id || order.id;
    const estimation = await this.saveOrderCostEstimation({
      orderLineId: firstLineId,
      templateCode: 'TPL-SHEET-METAL-V2',
      breakdownData: body.breakdownData,
      totalDirectCost: body.totalDirectCost,
      overheadPercent: body.overheadPercent,
      cogsFloorPrice: body.cogsFloorPrice,
      finalSellPrice: body.totalAmount,
      grossMarginPct: body.grossMarginPct,
      isLocked: body.status === 'CONFIRMED',
      lockedByUserId: creator.id,
    });

    // B10: Tự động sinh Lệnh sản xuất MO khi đơn chuyển sang CONFIRMED
    let autoCreatedMo = null;
    if (body.status === 'CONFIRMED') {
      const moNo = `MO-${body.orderNumber.replace('SO-', '')}`;
      autoCreatedMo = await this.prisma.manufacturingOrder.upsert({
        where: { moNumber: moNo },
        update: {
          status: 'SCHEDULED',
          drawingCode: body.drawingCode || 'BV-ALU-089',
        },
        create: {
          moNumber: moNo,
          orderNumber: body.orderNumber,
          productName: body.lines?.[0]?.productName || 'Gia công cơ khí theo bản vẽ A3',
          drawingCode: body.drawingCode || 'BV-ALU-089',
          plannedQty: Number(body.lines?.[0]?.qty) || 50,
          workCenter: 'LASER_CUT',
          status: 'SCHEDULED',
          scheduledStart: new Date(),
          scheduledEnd: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        userId: creator.id,
        userEmail: creator.email,
        action: `WORKSPACE_${body.status}`,
        resource: 'Order',
        resourceId: order.id,
        details: {
          orderNumber: order.orderNumber,
          status: body.status,
          totalAmount: body.totalAmount,
          isSnapshotLocked: body.status === 'CONFIRMED',
          autoCreatedMo: autoCreatedMo?.moNumber || null,
        },
      },
    });

    return {
      order,
      estimation,
      autoCreatedMo,
    };
  }
}
