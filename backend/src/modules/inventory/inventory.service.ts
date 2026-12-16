import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async findAll(warehouseCode?: string, search?: string) {
    const where: any = {};
    if (warehouseCode && warehouseCode !== 'ALL') {
      where.warehouseCode = warehouseCode;
    }
    if (search) {
      const q = search.trim();
      where.OR = [
        { lotNumber: { contains: q, mode: 'insensitive' } },
        { binLocation: { contains: q, mode: 'insensitive' } },
        { item: { sku: { contains: q, mode: 'insensitive' } } },
        { item: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const items = await this.prisma.inventoryItem.findMany({
      where,
      include: {
        item: true,
      },
      orderBy: [{ item: { sku: 'asc' } }, { lotNumber: 'asc' }],
    });

    return items.map((inv) => {
      const physical = Number(inv.physicalQty);
      const reserved = Number(inv.reservedQty);
      const available = Number(inv.availableQty);
      const minStock = Number(inv.item.minStockAlert || 0);
      const isLowStock = available <= minStock;
      const ratio = Number(inv.item.conversionRatio || 1);
      const secondaryQty = available * ratio;

      return {
        ...inv,
        physicalQty: physical,
        reservedQty: reserved,
        availableQty: available,
        secondaryQty,
        isLowStock,
      };
    });
  }

  async getStats() {
    const allInventory = await this.prisma.inventoryItem.findMany({
      include: { item: true },
    });

    let totalPhysical = 0;
    let totalReserved = 0;
    let totalAvailable = 0;
    let lowStockCount = 0;

    for (const inv of allInventory) {
      const physical = Number(inv.physicalQty);
      const reserved = Number(inv.reservedQty);
      const available = Number(inv.availableQty);
      const minStock = Number(inv.item.minStockAlert || 0);

      totalPhysical += physical;
      totalReserved += reserved;
      totalAvailable += available;

      if (available <= minStock) {
        lowStockCount++;
      }
    }

    const totalSkus = await this.prisma.masterItem.count();

    return {
      totalSkus,
      totalLots: allInventory.length,
      totalPhysical,
      totalReserved,
      totalAvailable,
      lowStockCount,
      reservationRate: totalPhysical > 0 ? ((totalReserved / totalPhysical) * 100).toFixed(1) : 0,
    };
  }

  async getPickList() {
    // Orders that are CONFIRMED or STOCK_CHECKING need picking
    const readyOrders = await this.prisma.order.findMany({
      where: {
        status: { in: [OrderStatus.CONFIRMED, OrderStatus.STOCK_CHECKING] },
      },
      include: {
        customer: true,
        items: {
          include: {
            item: {
              include: {
                inventoryItems: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return readyOrders.map((order) => {
      const pickItems = order.items.map((it) => {
        // Find suitable inventory lot/bin (FIFO/FEFO or available)
        const primaryLot = it.item?.inventoryItems?.[0];
        return {
          orderItemId: it.id,
          sku: it.item?.sku || 'N/A',
          productName: it.productName,
          orderQty: Number(it.orderQty),
          uom: it.uom,
          suggestedBin: primaryLot?.binLocation || 'A-01-01',
          lotNumber: primaryLot?.lotNumber || 'LOT-202610-01',
          availableInLot: primaryLot ? Number(primaryLot.availableQty) : 0,
        };
      });

      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customer.name,
        deliveryAddress: order.deliveryAddress,
        slaDeliveryDate: order.slaDeliveryDate,
        status: order.status,
        totalItems: pickItems.length,
        items: pickItems,
      };
    });
  }

  async confirmPick(orderId: string, userId: string, notes?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn hàng: ${orderId}`);
    }

    if (order.status !== OrderStatus.CONFIRMED && order.status !== OrderStatus.STOCK_CHECKING) {
      throw new BadRequestException(
        `Đơn hàng đang ở trạng thái "${order.status}", chỉ có thể xác nhận nhặt hàng cho đơn CONFIRMED hoặc STOCK_CHECKING`,
      );
    }

    // Update order status to STAGED_FOR_DELIVERY
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.STAGED_FOR_DELIVERY },
    });

    // Record audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'CONFIRM_PICKLIST',
        resource: 'Inventory',
        resourceId: orderId,
        details: {
          orderNumber: order.orderNumber,
          notes: notes || 'Hoàn tất nhặt hàng xuất kho, sẵn sàng xếp xe TMS',
          itemsCount: order.items.length,
        },
      },
    });

    return {
      success: true,
      message: `Đã xác nhận nhặt hàng cho đơn ${order.orderNumber}. Đơn hàng đã chuyển sang trạng thái Sẵn sàng xuất giao (STAGED_FOR_DELIVERY).`,
      order: updatedOrder,
    };
  }
}
