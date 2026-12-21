import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus, Prisma, StopStatus, TripStatus } from '@prisma/client';

@Injectable()
export class TransportationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllTrips() {
    return this.prisma.trip.findMany({
      include: {
        driver: { select: { id: true, fullName: true, phone: true } },
        dispatcher: { select: { id: true, fullName: true } },
        stops: {
          orderBy: { stopOrder: 'asc' },
          include: {
            podRecord: true,
            order: { select: { id: true, orderNumber: true, totalAmount: true, status: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTrip(body: {
    vehiclePlate: string;
    driverId?: string;
    dispatcherId?: string;
    orderIds: string[];
  }) {
    if (!body.orderIds || body.orderIds.length === 0) {
      throw new BadRequestException('Cần chọn ít nhất 1 đơn hàng để lập chuyến xe');
    }

    const driver =
      (body.driverId && (await this.prisma.user.findUnique({ where: { id: body.driverId } }))) ||
      (await this.prisma.user.findFirst({ where: { roleCode: 'DRV' } })) ||
      (await this.prisma.user.findFirst());

    const dispatcher =
      (body.dispatcherId &&
        (await this.prisma.user.findUnique({ where: { id: body.dispatcherId } }))) ||
      (await this.prisma.user.findFirst({ where: { roleCode: 'DSP' } })) ||
      driver;

    if (!driver || !dispatcher) {
      throw new BadRequestException('Không tìm thấy tài xế hoặc điều phối viên hợp lệ');
    }

    const orders = await this.prisma.order.findMany({
      where: { id: { in: body.orderIds } },
      include: { customer: true },
    });

    const count = await this.prisma.trip.count();
    const tripNumber = `TRIP-202611-${String(count + 1).padStart(3, '0')}`;

    const codTotal = orders.reduce(
      (sum, o) => sum + Math.max(0, Number(o.totalAmount) - Number(o.depositPaid)),
      0,
    );

    const trip = await this.prisma.trip.create({
      data: {
        tripNumber,
        vehiclePlate: body.vehiclePlate || '51D-892.45',
        driverId: driver.id,
        dispatcherId: dispatcher.id,
        status: TripStatus.DISPATCHED,
        totalStops: orders.length,
        completedStops: 0,
        codAmountTotal: codTotal,
        stops: {
          create: orders.map((o, idx) => ({
            orderId: o.id,
            stopOrder: idx + 1,
            customerName: o.customer.name,
            address: o.deliveryAddress,
            latitude: o.deliveryLat || 20.9412,
            longitude: o.deliveryLng || 106.0521,
            status: StopStatus.PENDING,
          })),
        },
      },
      include: {
        driver: true,
        stops: true,
      },
    });

    await this.prisma.order.updateMany({
      where: { id: { in: orders.map((o) => o.id) } },
      data: { status: OrderStatus.IN_TRANSIT },
    });

    return trip;
  }

  async submitPod(
    stopId: string,
    body: {
      photoUrl: string;
      signatureUrl?: string;
      otpCode?: string;
      notes?: string;
      gpsLat?: number;
      gpsLng?: number;
    },
  ) {
    const stop = await this.prisma.tripStop.findUnique({ where: { id: stopId } });
    if (!stop) {
      throw new NotFoundException(`Không tìm thấy điểm dừng giao hàng: ${stopId}`);
    }

    const pod = await this.prisma.podRecord.upsert({
      where: { tripStopId: stop.id },
      update: {
        photoUrl: body.photoUrl,
        signatureUrl: body.signatureUrl,
        otpCode: body.otpCode,
        isOtpVerified: true,
        notes: body.notes,
        gpsLat: body.gpsLat ?? 20.9412,
        gpsLng: body.gpsLng ?? 106.0521,
      },
      create: {
        tripStopId: stop.id,
        orderId: stop.orderId,
        photoUrl: body.photoUrl,
        signatureUrl: body.signatureUrl,
        otpCode: body.otpCode,
        isOtpVerified: true,
        notes: body.notes,
        gpsLat: body.gpsLat ?? 20.9412,
        gpsLng: body.gpsLng ?? 106.0521,
      },
    });

    const alreadyDelivered = stop.status === StopStatus.DELIVERED;

    await this.prisma.tripStop.update({
      where: { id: stop.id },
      data: {
        status: StopStatus.DELIVERED,
        completedAt: new Date(),
      },
    });

    const order = await this.prisma.order.findUnique({
      where: { id: stop.orderId },
    });

    if (order) {
      const cf =
        order.customFields && typeof order.customFields === 'object' && !Array.isArray(order.customFields)
          ? { ...(order.customFields as Record<string, unknown>) }
          : {};

      // Trừ tồn kho thực tế nếu đơn đã giữ hàng trước đó
      if (cf.stockReservationState === 'RESERVED' && Array.isArray(cf.stockReservation)) {
        for (const r of cf.stockReservation as Array<{ inventoryItemId: string; qty: number }>) {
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

      await this.prisma.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.DELIVERED,
          customFields: cf as Prisma.InputJsonValue,
        },
      });

      // Tự động cộng công nợ khách hàng (1 lần duy nhất khi e-POD được nộp lần đầu)
      if (!alreadyDelivered && order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.COMPLETED) {
        const unpaidAmount = Math.max(0, Number(order.totalAmount) - Number(order.depositPaid));
        if (unpaidAmount > 0) {
          await this.prisma.customer.update({
            where: { id: order.customerId },
            data: { currentDebt: { increment: unpaidAmount } },
          });
        }
        await this.prisma.auditLog.create({
          data: {
            action: 'AUTO_DEBT_ON_EPOD',
            resource: 'Order',
            resourceId: order.id,
            details: {
              orderNumber: order.orderNumber,
              tripStopId: stop.id,
              unpaidAmount,
              to: OrderStatus.DELIVERED,
            },
          },
        });
      }
    }

    // Tự động cập nhật tiến độ & trạng thái chuyến xe Trip
    const tripStops = await this.prisma.tripStop.findMany({ where: { tripId: stop.tripId } });
    const completedCount = tripStops.filter((s) => s.status === StopStatus.DELIVERED).length;
    const allDone = tripStops.length > 0 && completedCount === tripStops.length;
    await this.prisma.trip.update({
      where: { id: stop.tripId },
      data: {
        completedStops: completedCount,
        status: allDone ? TripStatus.ALL_DELIVERED : TripStatus.PARTIALLY_DELIVERED,
        ...(allDone ? { completedAt: new Date() } : {}),
      },
    });

    return pod;
  }
}

