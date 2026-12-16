import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus, StopStatus, TripStatus } from '@prisma/client';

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

    await this.prisma.tripStop.update({
      where: { id: stop.id },
      data: {
        status: StopStatus.DELIVERED,
        completedAt: new Date(),
      },
    });

    await this.prisma.order.update({
      where: { id: stop.orderId },
      data: { status: OrderStatus.DELIVERED },
    });

    return pod;
  }
}

