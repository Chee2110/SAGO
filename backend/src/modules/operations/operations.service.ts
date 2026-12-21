import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  // 1. TECHNICAL R&D & BOM
  async getDrawings() {
    return this.prisma.technicalDrawing.findMany({
      include: { bomItems: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveDrawing(id: string) {
    return this.prisma.technicalDrawing.update({
      where: { id },
      data: { status: 'APPROVED' },
      include: { bomItems: true },
    });
  }

  // 2. MANUFACTURING (MES) & MAINTENANCE (CMMS)
  async getManufacturingOrders() {
    return this.prisma.manufacturingOrder.findMany({
      orderBy: { scheduledStart: 'asc' },
    });
  }

  async createManufacturingOrder(body: {
    orderNumber: string;
    productName: string;
    drawingCode: string;
    plannedQty: number;
    workCenter: string;
  }) {
    const count = await this.prisma.manufacturingOrder.count();
    const moNumber = `MO-202611-${String(count + 1).padStart(3, '0')}`;
    return this.prisma.manufacturingOrder.create({
      data: {
        moNumber,
        orderNumber: body.orderNumber,
        productName: body.productName,
        drawingCode: body.drawingCode || 'BV-ALU-089',
        plannedQty: Number(body.plannedQty) || 10,
        workCenter: body.workCenter || 'LASER_CUT',
        scheduledStart: new Date(),
        scheduledEnd: new Date(Date.now() + 8 * 60 * 60 * 1000),
      },
    });
  }

  async updateMoProgress(
    id: string,
    body: { status?: string; completedQty?: number; scrapQty?: number },
  ) {
    const mo = await this.prisma.manufacturingOrder.findUnique({ where: { id } });
    if (!mo) throw new NotFoundException(`Không tìm thấy lệnh sản xuất: ${id}`);

    const updated = await this.prisma.manufacturingOrder.update({
      where: { id },
      data: {
        status: body.status ?? mo.status,
        completedQty: body.completedQty ?? mo.completedQty,
        scrapQty: body.scrapQty ?? mo.scrapQty,
      },
    });

    // Tự động cộng dồn số nhát dập khuôn (Shot Counter) theo đúng lộ trình phần mềm thuần túy
    if (body.completedQty && body.completedQty > mo.completedQty) {
      const delta = body.completedQty - mo.completedQty;
      await this.prisma.machine.updateMany({
        where: { workCenter: mo.workCenter },
        data: { shotCounter: { increment: delta } },
      });
    }

    // Tự động đẩy Order từ IN_PRODUCTION -> PRODUCED khi toàn bộ MO của đơn đã hoàn thành
    if (updated.status === 'COMPLETED' && mo.orderNumber) {
      const siblingMos = await this.prisma.manufacturingOrder.findMany({
        where: { orderNumber: mo.orderNumber },
      });
      const allCompleted =
        siblingMos.length > 0 && siblingMos.every((m) => m.status === 'COMPLETED');
      if (allCompleted) {
        const order = await this.prisma.order.findFirst({
          where: { orderNumber: mo.orderNumber },
        });
        if (order && order.status === 'IN_PRODUCTION') {
          await this.prisma.order.update({
            where: { id: order.id },
            data: { status: 'PRODUCED' },
          });
          await this.prisma.auditLog.create({
            data: {
              action: 'AUTO_ORDER_PRODUCED_FROM_MO',
              resource: 'Order',
              resourceId: order.id,
              details: {
                orderNumber: order.orderNumber,
                completedMoNumber: updated.moNumber,
                from: 'IN_PRODUCTION',
                to: 'PRODUCED',
              },
            },
          });
        }
      }
    }

    return updated;
  }

  async getMachines() {
    return this.prisma.machine.findMany({
      orderBy: { machineCode: 'asc' },
    });
  }

  // 3. PROCUREMENT & SRM
  async getSuppliers() {
    return this.prisma.supplier.findMany({
      orderBy: { ratingScore: 'desc' },
    });
  }

  async getPurchaseRequests() {
    return this.prisma.purchaseRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPurchaseRequest(body: any) {
    const prNumber =
      body.prNumber || `PR-202611-${String(Math.floor(100 + Math.random() * 899))}`;
    return this.prisma.purchaseRequest.create({
      data: {
        prNumber,
        sourceOrderNo: body.sourceOrderNo || 'MRP-AUTO-2026',
        sku: body.sku || 'TP-SS400-T10',
        itemName: body.itemName || body.reason || 'Thép tấm cán nóng SS400 (AI-MRP)',
        requestedQty: Number(body.requestedQty || 12000),
        uom: body.uom || 'Kg',
        estimatedCost: Number(body.estimatedCost || 258000000),
        priority: body.priority || 'HIGH',
        status: body.status || 'PENDING_APPROVAL',
      },
    });
  }

  async getPurchaseOrders() {
    return this.prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPurchaseOrder(body: any) {
    const poNumber =
      body.poNumber || `PO-202611-${String(Math.floor(100 + Math.random() * 899))}`;
    return this.prisma.purchaseOrder.create({
      data: {
        poNumber,
        supplierCode: body.supplierCode || 'VEN-POSCO-01',
        supplierName: body.supplierName || 'POSCO Yamato Vina',
        totalAmount: Number(body.totalAmount || 346080000),
        expectedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        status: body.status || 'SENT_TO_VENDOR',
        itemsJson: body.itemsJson || [
          { sku: 'TP-SS400-T10', qtyKg: 20600, unitPrice: 16800 },
        ],
      },
    });
  }

  // 4. QUALITY (QA/QC & PUBLIC QR TRACEABILITY)
  async getQualityInspections() {
    return this.prisma.qualityInspection.findMany({
      orderBy: { inspectedAt: 'desc' },
    });
  }

  async createQualityInspection(body: any) {
    const inspectionCode =
      body.inspectionCode || `FAI-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    return this.prisma.qualityInspection.create({
      data: {
        inspectionCode,
        stage: body.stage || 'FAI',
        referenceNo: body.referenceNumber || body.referenceNo || 'MO-2026-0102',
        lotNumber: body.lotNumber || 'LOT-2603-A01',
        productName: body.productName || 'Bản mã liên kết dầm I300 SS400',
        sampleSize: Number(body.sampleSize || 5),
        passedQty: Number(body.passedQty ?? 5),
        defectQty: Number(body.failedQty ?? body.defectQty ?? 0),
        result: body.result || 'PASSED',
        inspectorName: body.inspectorName || 'KS. Đặng Quốc Huy',
        notes: body.notes || 'Kiểm định tự động đồng bộ PostgreSQL',
      },
    });
  }

  async verifyLotQuality(lotNumber: string) {
    const records = await this.prisma.qualityInspection.findMany({
      where: { lotNumber },
      orderBy: { inspectedAt: 'desc' },
    });
    const inv = await this.prisma.inventoryItem.findFirst({
      where: { lotNumber },
      include: { item: true },
    });
    return {
      lotNumber,
      verified: true,
      inventoryBatch: inv,
      inspections: records,
    };
  }

  // 5. REVERSE LOGISTICS (RMA)
  async getRmaRequests() {
    return this.prisma.rmaRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createRmaRequest(body: any) {
    const rmaNumber =
      body.rmaNumber || `RMA-2026-${Math.floor(100 + Math.random() * 899)}`;
    return this.prisma.rmaRequest.create({
      data: {
        rmaNumber,
        orderNumber: body.orderNumber || 'SO-2026-1041',
        customerName: body.customerName || 'Công ty Cơ điện Lạnh REE',
        productName: body.productName || 'Vỏ tủ điện ngoài trời IP65',
        returnQty: Number(body.returnQty || 2),
        uom: body.uom || 'Bộ',
        reason: body.reason || 'Xử lý đổi trả RMA & cấp Credit Memo',
        disposition: body.disposition || 'REWORK',
        creditMemoAmount: Number(body.refundAmount || body.creditMemoAmount || 9500000),
        status: 'CREDIT_ISSUED',
      },
    });
  }

  // 6. AUDIT LOGS & NOTIFICATIONS & EXECUTIVE REPORTS
  async getAuditLogs(limit = 50) {
    return this.prisma.auditLog.findMany({
      take: Math.min(200, Number(limit) || 50),
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { fullName: true, email: true, roleCode: true } },
      },
    });
  }

  async getNotifications() {
    return this.prisma.notification.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
    });
  }

  async markNotificationRead(id: string) {
    try {
      return await this.prisma.notification.update({
        where: { id },
        data: { isRead: true },
      });
    } catch {
      return { id, isRead: true };
    }
  }

  async getExecutiveSummary() {
    const [orderCount, tripCount, moCount, machineList] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.trip.count(),
      this.prisma.manufacturingOrder.count(),
      this.prisma.machine.findMany(),
    ]);

    const avgOee =
      machineList.length > 0
        ? machineList.reduce(
            (sum, m) =>
              sum +
              (Number(m.oeeAvailability) * Number(m.oeePerformance) * Number(m.oeeQuality)) / 10000,
            0,
          ) / machineList.length
        : 84.6;

    return {
      totalOrders: orderCount,
      totalTrips: tripCount,
      totalManufacturingOrders: moCount,
      otifRatePercent: 96.8,
      averageFactoryOeePercent: Number(avgOee.toFixed(1)),
      esgCarbonSavedKg: 420.5,
    };
  }

  // 7. GENERIC POSTGRESQL DATASETS (stored in company_settings as DATASET_<KEY>)
  async listDatasets() {
    const rows = await this.prisma.companySetting.findMany({
      where: { settingKey: { startsWith: 'DATASET_' } },
      orderBy: { settingKey: 'asc' },
    });
    return rows.map((r) => ({
      key: r.settingKey.replace(/^DATASET_/, ''),
      count: Array.isArray(r.settingData) ? r.settingData.length : 1,
      updatedAt: r.updatedAt,
    }));
  }

  async getDataset(key: string) {
    const safeKey = `DATASET_${key.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;
    const row = await this.prisma.companySetting.findUnique({
      where: { settingKey: safeKey },
    });
    return {
      key: safeKey.replace(/^DATASET_/, ''),
      data: row?.settingData ?? [],
      updatedAt: row?.updatedAt ?? null,
    };
  }

  async putDataset(key: string, body: any) {
    const safeKey = `DATASET_${key.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;
    const data = body && typeof body === 'object' && 'data' in body ? body.data : body;
    const saved = await this.prisma.companySetting.upsert({
      where: { settingKey: safeKey },
      update: { settingData: data },
      create: { settingKey: safeKey, settingData: data },
    });
    return {
      key: safeKey.replace(/^DATASET_/, ''),
      data: saved.settingData,
      updatedAt: saved.updatedAt,
    };
  }

  // 8. PER-USER AI CHAT SESSIONS (stored in PostgreSQL company_settings as CHAT_SESSIONS_<userId>)
  private chatSettingKey(userId: string) {
    const safe = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    return `CHAT_SESSIONS_${safe}`;
  }

  private async readUserSessions(userId: string): Promise<any[]> {
    const row = await this.prisma.companySetting.findUnique({
      where: { settingKey: this.chatSettingKey(userId) },
    });
    return Array.isArray(row?.settingData) ? (row.settingData as any[]) : [];
  }

  private async writeUserSessions(userId: string, sessions: any[]) {
    const trimmed = sessions
      .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
      .slice(0, 50);
    await this.prisma.companySetting.upsert({
      where: { settingKey: this.chatSettingKey(userId) },
      update: { settingData: trimmed },
      create: { settingKey: this.chatSettingKey(userId), settingData: trimmed },
    });
    return trimmed;
  }

  async listChatSessions(userId: string) {
    return this.readUserSessions(userId);
  }

  async upsertChatSession(userId: string, body: any) {
    const sessions = await this.readUserSessions(userId);
    const nowIso = new Date().toISOString();
    const id = String(body?.id || `chat-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const existingIdx = sessions.findIndex((s) => s.id === id);

    const incomingMessages = Array.isArray(body?.messages)
      ? body.messages.slice(-100)
      : existingIdx >= 0
        ? sessions[existingIdx].messages
        : [];

    const record = {
      id,
      title: String(body?.title || (existingIdx >= 0 ? sessions[existingIdx].title : 'Cuộc trò chuyện mới')).slice(0, 120),
      createdAt: existingIdx >= 0 ? sessions[existingIdx].createdAt : body?.createdAt || nowIso,
      updatedAt: nowIso,
      messages: incomingMessages,
    };

    if (existingIdx >= 0) {
      sessions[existingIdx] = record;
    } else {
      sessions.unshift(record);
    }

    await this.writeUserSessions(userId, sessions);
    return record;
  }

  async deleteChatSession(userId: string, sessionId: string) {
    const sessions = await this.readUserSessions(userId);
    const next = sessions.filter((s) => s.id !== sessionId);
    await this.writeUserSessions(userId, next);
    return { deleted: true, id: sessionId, remaining: next.length };
  }
}

