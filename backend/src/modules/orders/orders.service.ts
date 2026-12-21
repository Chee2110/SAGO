import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateOrderDto,
  QueryOrderDto,
  UpdateOrderStatusDto,
  MergeOrdersDto,
  SplitOrderDto,
} from './dto/order.dto';
import { OrderStatus, Prisma, RoleCode } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: QueryOrderDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (query.search) {
      const q = query.search.trim();
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { deliveryAddress: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.customerId) {
      where.customerId = query.customerId;
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              customerCode: true,
              name: true,
              phone: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          items: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
      },
      include: {
        customer: true,
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            roleCode: true,
          },
        },
        items: {
          include: {
            item: true,
          },
        },
        tripStops: {
          include: {
            trip: {
              include: {
                driver: {
                  select: { fullName: true, phone: true },
                },
              },
            },
            podRecord: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn hàng: ${id}`);
    }

    return order;
  }

  async create(dto: CreateOrderDto, userId: string) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 1 dòng sản phẩm');
    }

    // Generate unique order number (e.g., SO-202610-0003)
    const today = new Date();
    const yearMonth = today.toISOString().slice(0, 7).replace('-', '');
    const countThisMonth = await this.prisma.order.count();
    const seq = String(countThisMonth + 1).padStart(4, '0');
    const orderNumber = `SO-${yearMonth}-${seq}`;

    // Calculate line totals and overall total
    let totalAmount = 0;
    const itemsData = dto.items.map((it) => {
      const lineTotal = Number(it.orderQty) * Number(it.unitPrice);
      totalAmount += lineTotal;
      return {
        itemId: it.itemId || null,
        productName: it.productName,
        orderQty: it.orderQty,
        uom: it.uom,
        unitPrice: it.unitPrice,
        lineTotal,
        technicalSpecs: it.technicalSpecs || null,
      };
    });

    const newOrder = await this.prisma.order.create({
      data: {
        orderNumber,
        customerId: dto.customerId,
        status: OrderStatus.DRAFT,
        totalAmount,
        depositRequired: dto.depositRequired || 0,
        depositPaid: dto.depositPaid || 0,
        deliveryAddress: dto.deliveryAddress,
        deliveryLat: dto.deliveryLat,
        deliveryLng: dto.deliveryLng,
        slaDeliveryDate: dto.slaDeliveryDate ? new Date(dto.slaDeliveryDate) : null,
        breakdownData: dto.breakdownData || null,
        customFields: dto.customFields || null,
        createdById: userId,
        items: {
          create: itemsData,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Record audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'CREATE_ORDER',
        resource: 'Order',
        resourceId: newOrder.id,
        details: { orderNumber, totalAmount, itemsCount: dto.items.length },
      },
    });

    return newOrder;
  }

  private async applyStockTransition(
    order: {
      id: string;
      orderNumber: string;
      customFields: unknown;
      items: Array<{ itemId: string | null; productName: string; orderQty: unknown }>;
    },
    targetStatus: OrderStatus,
    userId: string,
  ): Promise<Record<string, unknown>> {
    const cf =
      order.customFields && typeof order.customFields === 'object' && !Array.isArray(order.customFields)
        ? { ...(order.customFields as Record<string, unknown>) }
        : {};
    const existingReservations = Array.isArray(cf.stockReservation)
      ? (cf.stockReservation as Array<{ inventoryItemId: string; qty: number; productName?: string }>)
      : [];

    // 1. Khóa giữ kho tự động khi chuyển sang STOCK_CHECKING
    if (targetStatus === OrderStatus.STOCK_CHECKING && !cf.stockReservationState) {
      const reserved: Array<{ inventoryItemId: string; qty: number; productName: string }> = [];
      for (const it of order.items) {
        if (!it.itemId) continue;
        let remaining = Number(it.orderQty) || 0;
        if (remaining <= 0) continue;

        const stocks = await this.prisma.inventoryItem.findMany({
          where: { itemId: it.itemId, availableQty: { gt: 0 } },
          orderBy: { createdAt: 'asc' },
        });
        for (const stock of stocks) {
          if (remaining <= 0) break;
          const avail = Number(stock.availableQty);
          const take = Math.min(avail, remaining);
          if (take <= 0) continue;
          await this.prisma.inventoryItem.update({
            where: { id: stock.id },
            data: {
              reservedQty: { increment: take },
              availableQty: { decrement: take },
            },
          });
          reserved.push({ inventoryItemId: stock.id, qty: take, productName: it.productName });
          remaining -= take;
        }
      }
      cf.stockReservation = reserved;
      cf.stockReservationState = 'RESERVED';
      cf.stockReservedAt = new Date().toISOString();
      if (reserved.length > 0) {
        await this.prisma.auditLog.create({
          data: {
            userId,
            action: 'AUTO_STOCK_RESERVE',
            resource: 'Order',
            resourceId: order.id,
            details: { orderNumber: order.orderNumber, reservedCount: reserved.length, reserved },
          },
        });
      }
    }

    // 2. Giải phóng tồn giữ kho nếu hủy đơn hoặc trả về nháp
    if (
      (targetStatus === OrderStatus.CANCELLED || targetStatus === OrderStatus.DRAFT) &&
      cf.stockReservationState === 'RESERVED' &&
      existingReservations.length > 0
    ) {
      for (const r of existingReservations) {
        const stock = await this.prisma.inventoryItem.findUnique({ where: { id: r.inventoryItemId } });
        if (!stock) continue;
        const releaseQty = Math.min(Number(stock.reservedQty), Number(r.qty));
        if (releaseQty <= 0) continue;
        await this.prisma.inventoryItem.update({
          where: { id: stock.id },
          data: {
            reservedQty: { decrement: releaseQty },
            availableQty: { increment: releaseQty },
          },
        });
      }
      cf.stockReservationState = 'RELEASED';
      cf.stockReleasedAt = new Date().toISOString();
    }

    // 3. Trừ tồn thực tế khi đơn chuyển sang DELIVERED
    if (
      targetStatus === OrderStatus.DELIVERED &&
      cf.stockReservationState === 'RESERVED' &&
      existingReservations.length > 0
    ) {
      for (const r of existingReservations) {
        const stock = await this.prisma.inventoryItem.findUnique({ where: { id: r.inventoryItemId } });
        if (!stock) continue;
        const consumeQty = Math.min(Number(stock.reservedQty), Number(r.qty));
        const physDec = Math.min(Number(stock.physicalQty), consumeQty);
        if (consumeQty <= 0 && physDec <= 0) continue;
        await this.prisma.inventoryItem.update({
          where: { id: stock.id },
          data: {
            reservedQty: { decrement: consumeQty },
            physicalQty: { decrement: physDec },
          },
        });
      }
      cf.stockReservationState = 'CONSUMED';
      cf.stockConsumedAt = new Date().toISOString();
    }

    return cf;
  }

  private assertRoleCanTransition(
    roleCode: RoleCode | undefined,
    from: OrderStatus,
    to: OrderStatus,
  ) {
    if (roleCode === RoleCode.ADM) return;

    // Riêng bước Phê duyệt / Từ chối duyệt từ PENDING_REVIEW bắt buộc quyền Quản trị viên (ADM)
    if (from === OrderStatus.PENDING_REVIEW) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên / Ban giám đốc (ADM) mới có quyền phê duyệt, từ chối duyệt hoặc hủy đơn đang chờ phê duyệt.',
      );
    }

    const allowedByRole: Record<string, string[]> = {
      [RoleCode.SAL]: [
        `${OrderStatus.DRAFT}->${OrderStatus.PENDING_REVIEW}`,
        `${OrderStatus.DRAFT}->${OrderStatus.CANCELLED}`,
        `${OrderStatus.DELIVERED}->${OrderStatus.COMPLETED}`,
      ],
      [RoleCode.WHS]: [
        `${OrderStatus.CONFIRMED}->${OrderStatus.STOCK_CHECKING}`,
        `${OrderStatus.STOCK_CHECKING}->${OrderStatus.IN_PRODUCTION}`,
        `${OrderStatus.STOCK_CHECKING}->${OrderStatus.STAGED_FOR_DELIVERY}`,
        `${OrderStatus.PRODUCED}->${OrderStatus.STAGED_FOR_DELIVERY}`,
      ],
      [RoleCode.PRD]: [
        `${OrderStatus.STOCK_CHECKING}->${OrderStatus.IN_PRODUCTION}`,
        `${OrderStatus.IN_PRODUCTION}->${OrderStatus.PRODUCED}`,
      ],
      [RoleCode.DSP]: [
        `${OrderStatus.STAGED_FOR_DELIVERY}->${OrderStatus.IN_TRANSIT}`,
        `${OrderStatus.DELIVERY_FAILED}->${OrderStatus.STAGED_FOR_DELIVERY}`,
        `${OrderStatus.DELIVERED}->${OrderStatus.COMPLETED}`,
      ],
      [RoleCode.DRV]: [
        `${OrderStatus.IN_TRANSIT}->${OrderStatus.DELIVERED}`,
        `${OrderStatus.IN_TRANSIT}->${OrderStatus.DELIVERY_FAILED}`,
      ],
    };

    const key = `${from}->${to}`;
    const roleAllowed = (roleCode && allowedByRole[roleCode]) || [];
    if (!roleAllowed.includes(key)) {
      throw new ForbiddenException(
        `Vai trò "${roleCode || 'UNKNOWN'}" không có quyền chuyển trạng thái đơn hàng từ "${from}" sang "${to}".`,
      );
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    userId: string,
    roleCode?: RoleCode,
  ) {
    const order = await this.findOne(id);

    // Business lifecycle transitions validation
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.DRAFT]: [OrderStatus.PENDING_REVIEW, OrderStatus.CANCELLED],
      [OrderStatus.PENDING_REVIEW]: [OrderStatus.CONFIRMED, OrderStatus.DRAFT, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.STOCK_CHECKING, OrderStatus.IN_PRODUCTION, OrderStatus.CANCELLED],
      [OrderStatus.STOCK_CHECKING]: [OrderStatus.IN_PRODUCTION, OrderStatus.STAGED_FOR_DELIVERY, OrderStatus.CANCELLED],
      [OrderStatus.IN_PRODUCTION]: [OrderStatus.PRODUCED, OrderStatus.CANCELLED],
      [OrderStatus.PRODUCED]: [OrderStatus.STAGED_FOR_DELIVERY],
      [OrderStatus.STAGED_FOR_DELIVERY]: [OrderStatus.IN_TRANSIT, OrderStatus.CANCELLED],
      [OrderStatus.IN_TRANSIT]: [OrderStatus.DELIVERED, OrderStatus.DELIVERY_FAILED],
      [OrderStatus.DELIVERY_FAILED]: [OrderStatus.STAGED_FOR_DELIVERY, OrderStatus.CANCELLED],
      [OrderStatus.DELIVERED]: [OrderStatus.COMPLETED],
      [OrderStatus.COMPLETED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    const allowed = validTransitions[order.status] || [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Không thể chuyển trạng thái từ "${order.status}" sang "${dto.status}". Các trạng thái hợp lệ: ${allowed.join(', ') || 'Không còn'}`,
      );
    }

    // Kiểm tra phân quyền vai trò trước khi đổi trạng thái
    this.assertRoleCanTransition(roleCode, order.status, dto.status);

    // Tự động khóa giữ / giải phóng / trừ tồn kho thực tế (inventory_items)
    const updatedCustomFields = await this.applyStockTransition(order, dto.status, userId);

    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: {
        status: dto.status,
        customFields: updatedCustomFields as Prisma.InputJsonValue,
      },
      include: { customer: true, items: true },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'UPDATE_ORDER_STATUS',
        resource: 'Order',
        resourceId: order.id,
        details: {
          orderNumber: order.orderNumber,
          from: order.status,
          to: dto.status,
          reason: dto.reason,
          roleCode,
        },
      },
    });

    return updated;
  }

  async mergeOrders(dto: MergeOrdersDto, userId: string) {
    if (!dto.orderIds || dto.orderIds.length < 2) {
      throw new BadRequestException('Cần chọn ít nhất 2 đơn hàng để thực hiện gộp đơn');
    }

    const orders = await this.prisma.order.findMany({
      where: { id: { in: dto.orderIds } },
      include: { items: true, customer: true },
    });

    if (orders.length !== dto.orderIds.length) {
      throw new BadRequestException('Một hoặc nhiều đơn hàng không tồn tại');
    }

    const firstCustomerId = orders[0].customerId;
    const sameCustomer = orders.every((o) => o.customerId === firstCustomerId);
    if (!sameCustomer) {
      throw new BadRequestException('Tất cả các đơn hàng gộp phải thuộc cùng một khách hàng');
    }

    // Generate new order number
    const today = new Date();
    const yearMonth = today.toISOString().slice(0, 7).replace('-', '');
    const countThisMonth = await this.prisma.order.count();
    const seq = String(countThisMonth + 1).padStart(4, '0');
    const orderNumber = `SO-${yearMonth}-${seq}-MG`;

    // Aggregate items
    const mergedItems: Array<{
      itemId: string | null;
      productName: string;
      orderQty: number;
      uom: string;
      unitPrice: number;
      lineTotal: number;
      technicalSpecs: any;
    }> = [];

    let totalAmount = 0;
    for (const ord of orders) {
      for (const it of ord.items) {
        const lineTotal = Number(it.orderQty) * Number(it.unitPrice);
        totalAmount += lineTotal;
        mergedItems.push({
          itemId: it.itemId || null,
          productName: it.productName,
          orderQty: Number(it.orderQty),
          uom: it.uom,
          unitPrice: Number(it.unitPrice),
          lineTotal,
          technicalSpecs: it.technicalSpecs || null,
        });
      }
    }

    // Create the merged order
    const mergedOrder = await this.prisma.order.create({
      data: {
        orderNumber,
        customerId: firstCustomerId,
        status: OrderStatus.CONFIRMED,
        totalAmount,
        deliveryAddress: orders[0].deliveryAddress,
        slaDeliveryDate: orders[0].slaDeliveryDate,
        customFields: {
          mergedFromOrderNumbers: orders.map((o) => o.orderNumber),
          notes: dto.notes || 'Đơn gộp thông minh',
        },
        createdById: userId,
        items: {
          create: mergedItems,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Mark original orders as CANCELLED with note
    for (const ord of orders) {
      await this.prisma.order.update({
        where: { id: ord.id },
        data: {
          status: OrderStatus.CANCELLED,
          customFields: {
            mergedInto: orderNumber,
            reason: `Gộp vào đơn hàng tổng ${orderNumber}`,
          },
        },
      });
    }

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'MERGE_ORDERS',
        resource: 'Order',
        resourceId: mergedOrder.id,
        details: {
          newOrderNumber: orderNumber,
          sourceOrders: orders.map((o) => o.orderNumber),
          totalAmount,
        },
      },
    });

    return mergedOrder;
  }

  async splitOrder(dto: SplitOrderDto, userId: string) {
    const originalOrder = await this.prisma.order.findUnique({
      where: { id: dto.originalOrderId },
      include: { items: true, customer: true },
    });

    if (!originalOrder) {
      throw new NotFoundException(`Không tìm thấy đơn hàng gốc: ${dto.originalOrderId}`);
    }

    if (!dto.itemsToSplit || dto.itemsToSplit.length === 0) {
      throw new BadRequestException('Cần chọn ít nhất 1 mặt hàng để tách đơn');
    }

    // Generate new order number with -B suffix
    const newOrderNumber = `${originalOrder.orderNumber}-B`;

    const newItems: Array<{
      itemId: string | null;
      productName: string;
      orderQty: number;
      uom: string;
      unitPrice: number;
      lineTotal: number;
      technicalSpecs: any;
    }> = [];

    let newOrderTotal = 0;

    for (const splitReq of dto.itemsToSplit) {
      const origItem = originalOrder.items.find((i) => i.id === splitReq.orderItemId);
      if (!origItem) continue;

      const splitQty = Math.min(Number(origItem.orderQty), Number(splitReq.splitQty));
      const lineTotal = splitQty * Number(origItem.unitPrice);
      newOrderTotal += lineTotal;

      newItems.push({
        itemId: origItem.itemId,
        productName: origItem.productName,
        orderQty: splitQty,
        uom: origItem.uom,
        unitPrice: Number(origItem.unitPrice),
        lineTotal,
        technicalSpecs: origItem.technicalSpecs,
      });

      // Update remaining qty on original item
      const remainingQty = Number(origItem.orderQty) - splitQty;
      if (remainingQty > 0) {
        await this.prisma.orderItem.update({
          where: { id: origItem.id },
          data: {
            orderQty: remainingQty,
            lineTotal: remainingQty * Number(origItem.unitPrice),
          },
        });
      } else {
        await this.prisma.orderItem.delete({
          where: { id: origItem.id },
        });
      }
    }

    if (newItems.length === 0) {
      throw new BadRequestException('Không có mặt hàng nào hợp lệ để tách');
    }

    // Recalculate original order total
    const remainingItems = await this.prisma.orderItem.findMany({
      where: { orderId: originalOrder.id },
    });
    const updatedOriginalTotal = remainingItems.reduce((acc, it) => acc + Number(it.lineTotal), 0);
    await this.prisma.order.update({
      where: { id: originalOrder.id },
      data: { totalAmount: updatedOriginalTotal },
    });

    // Create child order
    const childOrder = await this.prisma.order.create({
      data: {
        orderNumber: newOrderNumber,
        customerId: originalOrder.customerId,
        status: originalOrder.status,
        totalAmount: newOrderTotal,
        deliveryAddress: dto.newDeliveryAddress || originalOrder.deliveryAddress,
        slaDeliveryDate: dto.newSlaDeliveryDate
          ? new Date(dto.newSlaDeliveryDate)
          : originalOrder.slaDeliveryDate,
        customFields: {
          splitFromOrderNumber: originalOrder.orderNumber,
        },
        createdById: userId,
        items: {
          create: newItems,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'SPLIT_ORDER',
        resource: 'Order',
        resourceId: childOrder.id,
        details: {
          originalOrderNumber: originalOrder.orderNumber,
          childOrderNumber: newOrderNumber,
          splitTotal: newOrderTotal,
        },
      },
    });

    return {
      originalOrder: await this.findOne(originalOrder.id),
      childOrder,
    };
  }

  async getDashboardStats() {
    const [
      totalOrders,
      draftOrders,
      confirmedOrders,
      inTransitOrders,
      deliveredOrders,
      deliveryFailedOrders,
      cancelledOrders,
      recentOrders,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.DRAFT } }),
      this.prisma.order.count({ where: { status: OrderStatus.CONFIRMED } }),
      this.prisma.order.count({ where: { status: OrderStatus.IN_TRANSIT } }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERY_FAILED } }),
      this.prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      this.prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true, customerCode: true } },
          createdBy: { select: { fullName: true } },
        },
      }),
    ]);

    // Calculate total revenue (excluding cancelled orders)
    const revenueAgg = await this.prisma.order.aggregate({
      where: {
        status: { not: OrderStatus.CANCELLED },
      },
      _sum: { totalAmount: true },
    });

    return {
      totalOrders,
      totalRevenue: revenueAgg._sum.totalAmount || 0,
      countsByStatus: {
        DRAFT: draftOrders,
        CONFIRMED: confirmedOrders,
        IN_TRANSIT: inTransitOrders,
        DELIVERED: deliveredOrders,
        DELIVERY_FAILED: deliveryFailedOrders,
        CANCELLED: cancelledOrders,
      },
      recentOrders,
    };
  }
}

