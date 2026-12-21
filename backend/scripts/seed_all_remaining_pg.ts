import { PrismaClient, OrderStatus, TripStatus, StopStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding all remaining empty PostgreSQL tables (preserving 4,798 master_items & 5 customers)...');

  const admin = await prisma.user.findFirst({ where: { email: 'admin@sago.vn' } });
  const sales = (await prisma.user.findFirst({ where: { email: 'sales@sago.vn' } })) || admin;
  const dispatcher = (await prisma.user.findFirst({ where: { email: 'dispatcher@sago.vn' } })) || admin;
  const driver = (await prisma.user.findFirst({ where: { email: 'driver@sago.vn' } })) || admin;
  if (!admin || !sales || !dispatcher || !driver) {
    throw new Error('Missing base users! Run prisma/seed.ts roles/users first.');
  }

  // Use existing 5 real B2B customers
  const customers = await prisma.customer.findMany({ orderBy: { customerCode: 'asc' } });
  if (customers.length < 5) {
    throw new Error(`Expected >= 5 customers, found ${customers.length}`);
  }
  const [c1, c2, c3, c4, c5] = customers;

  // Use real Excel-imported master_items
  const realItems = await prisma.masterItem.findMany({
    take: 10,
    orderBy: { sku: 'asc' },
  });
  if (realItems.length < 5) {
    throw new Error('Expected real master_items from HANG_HOA Excel import.');
  }

  // 1. Inventory lots (link to real master_items)
  for (let i = 0; i < Math.min(8, realItems.length); i++) {
    const it = realItems[i];
    const lotNumber = `LOT-2612-${String(i + 1).padStart(3, '0')}`;
    const phys = 120 + i * 35;
    const resv = 10 + i * 3;
    await prisma.inventoryItem.upsert({
      where: {
        itemId_warehouseCode_lotNumber: {
          itemId: it.id,
          warehouseCode: i % 2 === 0 ? 'WH-MAIN' : 'WH-B',
          lotNumber,
        },
      },
      update: {},
      create: {
        itemId: it.id,
        warehouseCode: i % 2 === 0 ? 'WH-MAIN' : 'WH-B',
        binLocation: `K-${i + 1}-A${(i % 3) + 1}`,
        lotNumber,
        batchNumber: `BATCH-2026-${i + 1}`,
        physicalQty: phys,
        reservedQty: resv,
        availableQty: phys - resv,
      },
    });
  }
  console.log('✅ Inventory lots seeded');

  // 2. Real Orders linked to 5 real customers & real master_items
  const orderSpecs = [
    {
      orderNumber: 'SO-2026-1001',
      customer: c1,
      status: OrderStatus.DELIVERED,
      depositRequired: 350000000,
      depositPaid: 350000000,
      address: 'Tòa nhà Coteccons, Bình Thạnh, TP.HCM',
      lat: 10.7992,
      lng: 106.7219,
      daysOffset: 2,
      itemIdx: [0, 1],
      qtys: [2500, 1200],
    },
    {
      orderNumber: 'SO-2026-1002',
      customer: c2,
      status: OrderStatus.IN_TRANSIT,
      depositRequired: 400000000,
      depositPaid: 400000000,
      address: 'Dự án HBC Tower, Tân Bình, TP.HCM',
      lat: 10.8031,
      lng: 106.6637,
      daysOffset: 4,
      itemIdx: [2, 3],
      qtys: [1800, 950],
    },
    {
      orderNumber: 'SO-2026-1003',
      customer: c3,
      status: OrderStatus.CONFIRMED,
      depositRequired: 180000000,
      depositPaid: 180000000,
      address: 'Nhà máy ATAD Long An',
      lat: 10.5333,
      lng: 106.4167,
      daysOffset: 6,
      itemIdx: [1, 4],
      qtys: [1500, 600],
    },
    {
      orderNumber: 'SO-2026-1004',
      customer: c4,
      status: OrderStatus.IN_PRODUCTION,
      depositRequired: 120000000,
      depositPaid: 120000000,
      address: 'Dự án UDIC Westlake, Tây Hồ, Hà Nội',
      lat: 21.0772,
      lng: 105.8141,
      daysOffset: 9,
      itemIdx: [3, 5],
      qtys: [800, 500],
    },
    {
      orderNumber: 'SO-2026-1005',
      customer: c5,
      status: OrderStatus.PENDING_REVIEW,
      depositRequired: 220000000,
      depositPaid: 0,
      address: 'KCN An Hạ, Bình Chánh, TP.HCM',
      lat: 10.7626,
      lng: 106.5641,
      daysOffset: 12,
      itemIdx: [0, 2, 6],
      qtys: [1200, 800, 400],
    },
  ];

  const createdOrders = [];
  for (const sp of orderSpecs) {
    const lineItems = sp.itemIdx.map((idx, li) => {
      const it = realItems[idx % realItems.length];
      const qty = sp.qtys[li];
      const unitPrice = Number(it.unitPrice || it.wholesalePrice || 150000);
      return {
        itemId: it.id,
        productName: `${it.sku} — ${it.name}`,
        orderQty: qty,
        uom: it.primaryUom || 'Chiếc',
        unitPrice,
        lineTotal: qty * unitPrice,
      };
    });
    const totalAmount = lineItems.reduce((s, x) => s + x.lineTotal, 0);

    const ord = await prisma.order.upsert({
      where: { orderNumber: sp.orderNumber },
      update: {},
      create: {
        orderNumber: sp.orderNumber,
        customerId: sp.customer.id,
        status: sp.status,
        totalAmount,
        depositRequired: Math.round(totalAmount * 0.3),
        depositPaid: sp.status === OrderStatus.PENDING_REVIEW ? 0 : Math.round(totalAmount * 0.3),
        deliveryAddress: sp.address,
        deliveryLat: sp.lat,
        deliveryLng: sp.lng,
        slaDeliveryDate: new Date(Date.now() + sp.daysOffset * 86400000),
        createdById: sales.id,
      },
    });
    const existingItems = await prisma.orderItem.count({ where: { orderId: ord.id } });
    if (existingItems === 0) {
      await prisma.orderItem.createMany({
        data: lineItems.map((l) => ({ ...l, orderId: ord.id })),
      });
    }
    createdOrders.push(ord);
  }
  console.log(`✅ Orders seeded (${createdOrders.length})`);

  // 3. Trips, TripStops & PodRecord
  const trip1 = await prisma.trip.upsert({
    where: { tripNumber: 'TRIP-202612-001' },
    update: {},
    create: {
      tripNumber: 'TRIP-202612-001',
      vehiclePlate: '51H-889.26',
      driverId: driver.id,
      dispatcherId: dispatcher.id,
      status: TripStatus.IN_TRANSIT,
      totalStops: 2,
      completedStops: 1,
      codAmountTotal: 150000000,
      codAmountCollected: 95000000,
      startedAt: new Date(Date.now() - 3 * 3600000),
    },
  });
  if ((await prisma.tripStop.count({ where: { tripId: trip1.id } })) === 0) {
    const s1 = await prisma.tripStop.create({
      data: {
        tripId: trip1.id,
        orderId: createdOrders[0].id,
        stopOrder: 1,
        customerName: c1.name,
        address: createdOrders[0].deliveryAddress,
        latitude: 10.7992,
        longitude: 106.7219,
        status: StopStatus.DELIVERED,
        arrivedAt: new Date(Date.now() - 2 * 3600000),
        completedAt: new Date(Date.now() - 90 * 60000),
      },
    });
    await prisma.podRecord.create({
      data: {
        tripStopId: s1.id,
        orderId: createdOrders[0].id,
        photoUrl: '/uploads/products/' + (realItems[0].thumbnailUrl?.split('/').pop() || '00170b8822870743.png'),
        otpCode: '842619',
        isOtpVerified: true,
        notes: 'Khách hàng đã ký nhận đủ số lượng và quy cách',
        gpsLat: 10.7992,
        gpsLng: 106.7219,
      },
    });
    await prisma.tripStop.create({
      data: {
        tripId: trip1.id,
        orderId: createdOrders[1].id,
        stopOrder: 2,
        customerName: c2.name,
        address: createdOrders[1].deliveryAddress,
        latitude: 10.8031,
        longitude: 106.6637,
        status: StopStatus.PENDING,
      },
    });
  }
  console.log('✅ Trips, TripStops & PodRecord seeded');

  // 4. CPQ Templates, PriceListRules, OrderCostEstimation, CompanySetting
  const tpl1 = await prisma.costEstimationTemplate.upsert({
    where: { code: 'TPL_ALUMINUM_GLASS_V1' },
    update: {},
    create: {
      code: 'TPL_ALUMINUM_GLASS_V1',
      name: 'Mẫu dự toán Nhôm Kính & Cửa Vòm (v1)',
      industryType: 'ALUMINUM_GLASS',
      version: 1,
      groupsSchema: {
        groups: ['I. Vật tư nhôm thanh', 'II. Kính & Phụ kiện', 'III. Nhân công uốn vòm', 'IV. Gia công & Lắp đặt'],
      },
      isActive: true,
    },
  });
  await prisma.costEstimationTemplate.upsert({
    where: { code: 'TPL_SHEET_METAL_V1' },
    update: {},
    create: {
      code: 'TPL_SHEET_METAL_V1',
      name: 'Mẫu dự toán Thép Tấm & Cơ Khí (v1)',
      industryType: 'SHEET_METAL',
      version: 1,
      groupsSchema: { groups: ['I. Phôi thép', 'II. Cắt Laser / Chấn CNC', 'III. Hàn & Sơn tĩnh điện'] },
      isActive: true,
    },
  });
  await prisma.priceListRule.upsert({
    where: { code: 'ARCH_BENDING_2026' },
    update: {},
    create: {
      code: 'ARCH_BENDING_2026',
      name: 'Đơn giá uốn vòm nhôm hệ 55–65',
      uom: 'Bộ',
      pricingType: 'FLAT_TIER',
      tiersData: [
        { min: 1, max: 10, price: 140000 },
        { min: 11, max: null, price: 110000 },
      ],
      effectiveDate: new Date('2026-01-01'),
    },
  });
  await prisma.orderCostEstimation.upsert({
    where: { orderLineId: `EST-${createdOrders[0].orderNumber}-L1` },
    update: {},
    create: {
      orderLineId: `EST-${createdOrders[0].orderNumber}-L1`,
      templateId: tpl1.id,
      templateVersion: 1,
      breakdownData: {
        materials: 280000000,
        bendingLabor: 42000000,
        finishing: 18000000,
      },
      totalDirectCost: 340000000,
      overheadPercent: 12.0,
      cogsFloorPrice: 380800000,
      finalSellPrice: 445000000,
      grossMarginPct: 14.43,
      isLocked: true,
      lockedAt: new Date(),
      lockedByUserId: admin.id,
    },
  });
  await prisma.companySetting.upsert({
    where: { settingKey: 'ENTERPRISE_PROFILE' },
    update: {},
    create: {
      settingKey: 'ENTERPRISE_PROFILE',
      settingData: {
        companyName: 'Công ty Cổ phần Nhôm An Phú — SAGO ERP',
        domain: 'https://anphuwindow.vn',
        hotline: '0903 112 233',
        address: 'Thôn Khê Nữ, Xã Phúc Thịnh, TP. Hà Nội',
        vatDefault: 8,
      },
    },
  });
  console.log('✅ CPQ templates, price rules, estimations & company settings seeded');

  // 5. Drawings & BOM
  const dwg1 = await prisma.technicalDrawing.upsert({
    where: { drawingCode: 'BV-XF55-ANPHU-01' },
    update: {},
    create: {
      drawingCode: 'BV-XF55-ANPHU-01',
      title: 'Bản vẽ cửa sổ mở quay uốn vòm S3T2 — An Phú',
      revision: 'Rev.02',
      customerName: c1.name,
      orderNumber: createdOrders[0].orderNumber,
      materialGrade: 'Nhôm Xingfa hệ 55 (dày 1.4–2.0mm)',
      fileUrl: '/drawings',
      status: 'APPROVED',
      hotspotsJson: { radiusMm: 450, arcLengthMm: 4600 },
    },
  });
  if ((await prisma.bomItem.count({ where: { drawingId: dwg1.id } })) === 0) {
    await prisma.bomItem.createMany({
      data: [
        {
          drawingId: dwg1.id,
          partNo: 'P1',
          partName: 'Khung bao vòm C3318',
          materialGrade: 'Xingfa 55',
          dimensionsMm: '4600 × 55 × 1.4',
          qtyPerUnit: 1,
          weightKg: 4.82,
          matchedSku: realItems[0].sku,
          confidencePct: 97,
        },
        {
          drawingId: dwg1.id,
          partNo: 'P2',
          partName: 'Nẹp kính C3209',
          materialGrade: 'PMA / Xingfa 55',
          dimensionsMm: '1850 × 20 × 1.0',
          qtyPerUnit: 4,
          weightKg: 2.96,
          matchedSku: realItems[1].sku,
          confidencePct: 95,
        },
      ],
    });
  }

  // 6. Machines & Manufacturing Orders
  const machineList = [
    { machineCode: 'MC-LASER-01', name: 'Máy cắt Laser CNC Bystronic 6kW', workCenter: 'LASER_CUT', status: 'RUNNING', shotCounter: 14280 },
    { machineCode: 'MC-BEND-02', name: 'Máy uốn vòm Sahinler HPK-50', workCenter: 'CNC_BEND', status: 'RUNNING', shotCounter: 8420 },
    { machineCode: 'MC-COAT-03', name: 'Buồng sơn tĩnh điện tự động', workCenter: 'POWDER_COAT', status: 'IDLE', shotCounter: 21500 },
  ];
  for (const m of machineList) {
    await prisma.machine.upsert({
      where: { machineCode: m.machineCode },
      update: {},
      create: {
        ...m,
        nextMaintenanceAt: new Date(Date.now() + 18 * 86400000),
      },
    });
  }

  const mos = [
    { moNumber: 'MO-202612-001', orderNumber: createdOrders[0].orderNumber, productName: 'Cửa vòm nhôm hệ 55 (Lô 1)', drawingCode: 'BV-XF55-ANPHU-01', plannedQty: 120, completedQty: 96, workCenter: 'CNC_BEND', status: 'IN_PROGRESS' },
    { moNumber: 'MO-202612-002', orderNumber: createdOrders[3].orderNumber, productName: 'Phụ kiện Cmech đồng bộ', drawingCode: 'BV-XF55-ANPHU-01', plannedQty: 80, completedQty: 24, workCenter: 'LASER_CUT', status: 'SCHEDULED' },
  ];
  for (const mo of mos) {
    await prisma.manufacturingOrder.upsert({
      where: { moNumber: mo.moNumber },
      update: {},
      create: {
        ...mo,
        scheduledStart: new Date(Date.now() - 86400000),
        scheduledEnd: new Date(Date.now() + 2 * 86400000),
      },
    });
  }

  // 7. Suppliers, PR, PO
  const suppliers = [
    { supplierCode: 'NCC-CMECH-01', name: 'Cmech Vietnam Co., Ltd', taxId: '0312345678', contactPerson: 'Ông Trần Minh Khoa', phone: '0908111222', email: 'sales@cmech.vn', category: 'FASTENERS' },
    { supplierCode: 'NCC-KINLONG-02', name: 'Kinlong Phụ Kiện Miền Bắc', taxId: '0108765432', contactPerson: 'Bà Nguyễn Thu Hà', phone: '0912333444', email: 'hanoi@kinlong.vn', category: 'FASTENERS' },
    { supplierCode: 'NCC-XINGFA-03', name: 'Nhôm Xingfa Quảng Đông (Nhập khẩu)', taxId: '0109988776', contactPerson: 'Ông Phạm Đức Anh', phone: '0987555666', email: 'info@xingfa.vn', category: 'ALUMINUM_EXTRUSION' },
  ];
  for (const s of suppliers) {
    await prisma.supplier.upsert({
      where: { supplierCode: s.supplierCode },
      update: {},
      create: s,
    });
  }

  await prisma.purchaseRequest.upsert({
    where: { prNumber: 'PR-202612-001' },
    update: {},
    create: {
      prNumber: 'PR-202612-001',
      sourceOrderNo: createdOrders[2].orderNumber,
      sku: realItems[0].sku,
      itemName: realItems[0].name,
      requestedQty: 500,
      uom: realItems[0].primaryUom || 'Chiếc',
      estimatedCost: 103183500,
      priority: 'HIGH',
      status: 'APPROVED',
    },
  });

  await prisma.purchaseOrder.upsert({
    where: { poNumber: 'PO-202612-001' },
    update: {},
    create: {
      poNumber: 'PO-202612-001',
      supplierCode: 'NCC-CMECH-01',
      supplierName: 'Cmech Vietnam Co., Ltd',
      totalAmount: 103183500,
      expectedDelivery: new Date(Date.now() + 5 * 86400000),
      status: 'CONFIRMED_BY_VENDOR',
      itemsJson: [{ sku: realItems[0].sku, name: realItems[0].name, qty: 500, unitPrice: 206367 }],
    },
  });

  // 8. Quality Inspections & RMA
  await prisma.qualityInspection.upsert({
    where: { inspectionCode: 'QC-202612-001' },
    update: {},
    create: {
      inspectionCode: 'QC-202612-001',
      stage: 'OQC',
      referenceNo: 'MO-202612-001',
      lotNumber: 'LOT-2612-001',
      productName: 'Cửa vòm nhôm hệ 55 (Lô 1)',
      sampleSize: 10,
      passedQty: 10,
      defectQty: 0,
      result: 'PASSED',
      inspectorName: 'KS. Đặng Quốc Huy',
      coCqHash: 'SHA256-ANPHU-2026-Q4-001',
      notes: 'Đạt dung sai R ±1.5mm và độ dày sơn tĩnh điện 68µm',
    },
  });

  await prisma.rmaRequest.upsert({
    where: { rmaNumber: 'RMA-202612-001' },
    update: {},
    create: {
      rmaNumber: 'RMA-202612-001',
      orderNumber: createdOrders[0].orderNumber,
      customerName: c1.name,
      productName: realItems[1].name,
      returnQty: 5,
      uom: realItems[1].primaryUom || 'Chiếc',
      reason: 'Trầy xước nhẹ bề mặt sơn khi vận chuyển',
      disposition: 'REWORK',
      creditMemoAmount: 1664250,
      status: 'REVIEWING',
    },
  });

  // 9. Notifications & Audit Logs
  if ((await prisma.notification.count()) === 0) {
    await prisma.notification.createMany({
      data: [
        {
          department: 'CRM',
          title: 'Cảnh báo công nợ chạm trần',
          message: 'Tập đoàn Xây dựng Hòa Bình (HBC) đang sử dụng 96% hạn mức tín dụng (2.890.000.000 / 3.000.000.000 đ).',
          severity: 'WARNING',
          actionHref: '/crm/customers',
        },
        {
          department: 'WMS',
          title: 'Cảnh báo tồn kho thấp',
          message: 'Có 295 mặt hàng trong danh mục đang dưới định mức tồn tối thiểu (<= 10).',
          severity: 'WARNING',
          actionHref: '/products',
        },
        {
          department: 'BOSOL_AI',
          title: 'Đồng bộ BOSOL AI Online',
          message: 'Cầu nối Ollama RTX 5050 đã hoạt động ổn định với qwen2.5:7b và qwen2.5vl:7b.',
          severity: 'SUCCESS',
          actionHref: '/drawings',
        },
      ],
    });
  }

  if ((await prisma.auditLog.count()) === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          userId: admin.id,
          userEmail: admin.email,
          action: 'IMPORT_EXCEL_CATALOG',
          resource: 'master_items',
          details: { files: 23, masterItems: 4798, variants: 22792 },
        },
        {
          userId: admin.id,
          userEmail: admin.email,
          action: 'SEED_RELATIONAL_DATA',
          resource: 'sago_db',
          details: { customers: 5, orders: 5, suppliers: 3, machines: 3 },
        },
      ],
    });
  }

  console.log('🎉 ALL CORE RELATIONAL TABLES SEEDED SUCCESSFULLY!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
