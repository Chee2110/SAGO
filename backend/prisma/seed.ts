import {
  PrismaClient,
  RoleCode,
  OrderStatus,
  ItemCategory,
  TripStatus,
  StopStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Full SAGO Ecosystem Database Seeding (All Modules)...');

  // 1. Khởi tạo 8 Vai trò RBAC chuẩn hóa
  const rolesData = [
    {
      code: RoleCode.ADM,
      name: 'Quản trị viên / Ban Giám đốc',
      description:
        'Toàn quyền cấu hình Master Data, phân quyền, duyệt vượt cấp, xem toàn bộ BI Control Tower',
      permissions: { all: true },
    },
    {
      code: RoleCode.SAL,
      name: 'Kinh doanh & Dịch vụ Khách hàng',
      description: 'Quản lý khách hàng CRM, tạo Báo giá CPQ, lên đơn hàng OMS, gộp/tách đơn',
      permissions: { crm: true, quotes: true, orders: true },
    },
    {
      code: RoleCode.ENG,
      name: 'Kỹ thuật R&D & Thiết kế Bản vẽ',
      description: 'Quản lý thư viện bản vẽ CAD, bóc tách bảng kê vật tư BOM trên Dual-Screen',
      permissions: { drawings: true, bom: true, technical: true },
    },
    {
      code: RoleCode.WHS,
      name: 'Quản lý Kho & Thủ kho Hiện trường',
      description: 'Thao tác nhập/xuất kho, kiểm kê, quản lý ô kệ, quét mã Barcode/QR PDA',
      permissions: { inventory: true, warehouse: true, scan: true },
    },
    {
      code: RoleCode.PRD,
      name: 'Quản đốc Xưởng & Thợ máy',
      description:
        'Điều độ lệnh sản xuất MO trên lịch Gantt, thao tác Tablet phân xưởng, giám sát OEE',
      permissions: { manufacturing: true, shopfloor: true },
    },
    {
      code: RoleCode.DSP,
      name: 'Điều phối Đội xe & Vận chuyển',
      description:
        'Gom đơn lập chuyến xe TMS, phân tài xế, giám sát radar GPS thời gian thực, quyết toán cước',
      permissions: { fleet: true, trips: true, tracking: true },
    },
    {
      code: RoleCode.DRV,
      name: 'Tài xế Vận tải Di động',
      description:
        'Sử dụng App Mobile Flutter nhận chuyến, định vị GPS lộ trình, chụp ảnh POD và ký nhận',
      permissions: { mobile_driver: true, pod: true },
    },
    {
      code: RoleCode.PRT,
      name: 'Cổng Tự phục vụ Đối tác Ngoài',
      description: 'Khách hàng B2B tra cứu tiến độ đơn/tải CO-CQ; Nhà cung cấp xác nhận PO',
      permissions: { portal: true },
    },
  ];

  for (const role of rolesData) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: role,
      create: role,
    });
  }
  console.log('✅ 1. Created 8 RBAC Roles');

  // 2. Khởi tạo Tài khoản Người dùng mẫu
  const passwordHash = await bcrypt.hash('Sago@2026!', 10);

  const usersData = [
    {
      email: 'admin@sago.vn',
      fullName: 'Nguyễn Văn Quản Trị (Admin)',
      phone: '0901234567',
      roleCode: RoleCode.ADM,
      passwordHash,
    },
    {
      email: 'sales@sago.vn',
      fullName: 'Trần Thị Mỹ Linh (Sales Admin)',
      phone: '0902345678',
      roleCode: RoleCode.SAL,
      passwordHash,
    },
    {
      email: 'engineer@sago.vn',
      fullName: 'Lê Hoàng Nam (Lead R&D Engineer)',
      phone: '0903456789',
      roleCode: RoleCode.ENG,
      passwordHash,
    },
    {
      email: 'warehouse@sago.vn',
      fullName: 'Phạm Văn Kho (Thủ kho Tổng)',
      phone: '0904567890',
      roleCode: RoleCode.WHS,
      passwordHash,
    },
    {
      email: 'production@sago.vn',
      fullName: 'Đặng Quốc Xưởng (Quản đốc MES)',
      phone: '0904999888',
      roleCode: RoleCode.PRD,
      passwordHash,
    },
    {
      email: 'dispatcher@sago.vn',
      fullName: 'Hoàng Minh Điều Phối (Dispatcher)',
      phone: '0905678901',
      roleCode: RoleCode.DSP,
      passwordHash,
    },
    {
      email: 'driver@sago.vn',
      fullName: 'Vũ Quốc Tài (Tài xế Đội xe 1)',
      phone: '0906789012',
      roleCode: RoleCode.DRV,
      passwordHash,
    },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: u,
      create: u,
    });
  }
  console.log('✅ 2. Created 7 Core System Users');

  // 3. Khởi tạo Khách hàng Doanh nghiệp B2B mẫu
  const customersData = [
    {
      customerCode: 'KH-0001',
      name: 'Công ty Cổ phần Kết cấu Thép Vinasteel',
      taxId: '0102345678',
      phone: '0243888999',
      email: 'purchasing@vinasteel.com.vn',
      address: 'Lô CN-04, KCN Thăng Long II, Hưng Yên',
      latitude: 20.9412,
      longitude: 106.0521,
      creditLimit: 500000000,
      currentDebt: 120000000,
      paymentTermsDays: 45,
      customerTier: 'VIP_CONTRACT',
    },
    {
      customerCode: 'KH-0002',
      name: 'Tập đoàn Cơ điện & Nhôm kính Hòa Phát Window',
      taxId: '0103456789',
      phone: '0243777666',
      email: 'sales@hoaphatwindow.vn',
      address: 'Khu công nghiệp Phố Nối A, Văn Lâm, Hưng Yên',
      latitude: 20.9654,
      longitude: 106.0123,
      creditLimit: 300000000,
      currentDebt: 45000000,
      paymentTermsDays: 30,
      customerTier: 'WHOLESALE',
    },
    {
      customerCode: 'KH-0003',
      name: 'Công ty TNHH Cơ khí Chính xác An Phát',
      taxId: '0104567890',
      phone: '0912334455',
      email: 'contact@anphatmech.vn',
      address: 'Cụm Công nghiệp Ngọc Hồi, Thanh Trì, Hà Nội',
      latitude: 20.9123,
      longitude: 105.8567,
      creditLimit: 100000000,
      currentDebt: 0,
      paymentTermsDays: 15,
      customerTier: 'STANDARD',
    },
  ];

  for (const c of customersData) {
    await prisma.customer.upsert({
      where: { customerCode: c.customerCode },
      update: c,
      create: c,
    });
  }
  console.log('✅ 3. Created 3 B2B Customers');

  // 4. Khởi tạo Danh mục Master Data SKU (Dual UoM Engine)
  const itemsData = [
    {
      sku: 'TP-SS400-T10',
      name: 'Thép tấm cán nóng SS400 (Dày 10mm x Rộng 1500mm x Dài 6000mm)',
      category: ItemCategory.STEEL_PLATE,
      primaryUom: 'Tấm',
      secondaryUom: 'kg',
      conversionRatio: 706.5,
      standardLength: 6000,
      standardWidth: 1500,
      thickness: 10,
      density: 7.85,
      unitPrice: 15200000,
      minStockAlert: 5,
    },
    {
      sku: 'TP-SS400-T20',
      name: 'Thép tấm cán nóng SS400 (Dày 20mm x Rộng 1500mm x Dài 6000mm)',
      category: ItemCategory.STEEL_PLATE,
      primaryUom: 'Tấm',
      secondaryUom: 'kg',
      conversionRatio: 1413.0,
      standardLength: 6000,
      standardWidth: 1500,
      thickness: 20,
      density: 7.85,
      unitPrice: 29800000,
      minStockAlert: 3,
    },
    {
      sku: 'TH-HOP-100X100-T3',
      name: 'Thép hộp mạ kẽm vuông 100x100 (Dày 3mm x Cây 6m)',
      category: ItemCategory.STEEL_PIPE,
      primaryUom: 'Cây',
      secondaryUom: 'kg',
      conversionRatio: 54.8,
      standardLength: 6000,
      standardWidth: 100,
      thickness: 3,
      density: 7.85,
      unitPrice: 1150000,
      minStockAlert: 20,
    },
    {
      sku: 'NH-XINGFA-55',
      name: 'Nhôm thanh định hình Xingfa hệ 55 (Cây 5.8m sơn tĩnh điện ghi xám)',
      category: ItemCategory.ALUMINUM_PROFILE,
      primaryUom: 'Cây',
      secondaryUom: 'kg',
      conversionRatio: 9.2,
      standardLength: 5800,
      thickness: 1.4,
      density: 2.7,
      unitPrice: 620000,
      minStockAlert: 50,
    },
    {
      sku: 'BL-8.8-M16X60',
      name: 'Bu lông cường độ cao 8.8 (M16x60mm kèm tán + long đền)',
      category: ItemCategory.FASTENER,
      primaryUom: 'Bộ',
      secondaryUom: 'kg',
      conversionRatio: 0.18,
      unitPrice: 14500,
      minStockAlert: 500,
    },
  ];

  for (const item of itemsData) {
    const createdItem = await prisma.masterItem.upsert({
      where: { sku: item.sku },
      update: item,
      create: item,
    });

    await prisma.inventoryItem.upsert({
      where: {
        itemId_warehouseCode_lotNumber: {
          itemId: createdItem.id,
          warehouseCode: 'WH-MAIN',
          lotNumber: 'LOT-202610-01',
        },
      },
      update: {},
      create: {
        itemId: createdItem.id,
        warehouseCode: 'WH-MAIN',
        binLocation: 'RACK-A01',
        lotNumber: 'LOT-202610-01',
        physicalQty: 25,
        reservedQty: 5,
        availableQty: 20,
      },
    });
  }
  console.log('✅ 4. Created 5 Master Data SKUs with Dual UoM & WMS Inventory');

  // 5. Khởi tạo Đơn hàng mẫu
  const salesUser = await prisma.user.findUnique({ where: { email: 'sales@sago.vn' } });
  const dispatcherUser = await prisma.user.findUnique({ where: { email: 'dispatcher@sago.vn' } });
  const driverUser = await prisma.user.findUnique({ where: { email: 'driver@sago.vn' } });
  const cust1 = await prisma.customer.findUnique({ where: { customerCode: 'KH-0001' } });
  const cust2 = await prisma.customer.findUnique({ where: { customerCode: 'KH-0002' } });
  const item1 = await prisma.masterItem.findUnique({ where: { sku: 'TP-SS400-T10' } });

  let order1Id = '';
  let order2Id = '';

  if (salesUser && cust1 && cust2 && item1) {
    const ord1 = await prisma.order.upsert({
      where: { orderNumber: 'SO-202610-0001' },
      update: {},
      create: {
        orderNumber: 'SO-202610-0001',
        customerId: cust1.id,
        status: OrderStatus.CONFIRMED,
        totalAmount: 152000000,
        depositRequired: 45600000,
        depositPaid: 45600000,
        deliveryAddress: cust1.address,
        deliveryLat: cust1.latitude,
        deliveryLng: cust1.longitude,
        slaDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        createdById: salesUser.id,
        breakdownData: {
          templateCode: 'TPL-SHEET-METAL-V2',
          totalDirectCost: 118500000,
          overheadPercent: 10,
          cogsFloorPrice: 130350000,
          grossMarginPct: 14.2,
        },
        items: {
          create: [
            {
              itemId: item1.id,
              productName: item1.name,
              orderQty: 10,
              uom: item1.primaryUom,
              unitPrice: item1.unitPrice,
              lineTotal: 152000000,
            },
          ],
        },
      },
    });
    order1Id = ord1.id;

    const ord2 = await prisma.order.upsert({
      where: { orderNumber: 'SO-202610-0002' },
      update: {},
      create: {
        orderNumber: 'SO-202610-0002',
        customerId: cust2.id,
        status: OrderStatus.IN_TRANSIT,
        totalAmount: 89400000,
        depositRequired: 26820000,
        depositPaid: 26820000,
        deliveryAddress: cust2.address,
        deliveryLat: cust2.latitude,
        deliveryLng: cust2.longitude,
        slaDeliveryDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        createdById: salesUser.id,
        items: {
          create: [
            {
              itemId: item1.id,
              productName: item1.name,
              orderQty: 5,
              uom: item1.primaryUom,
              unitPrice: item1.unitPrice,
              lineTotal: 89400000,
            },
          ],
        },
      },
    });
    order2Id = ord2.id;
    console.log('✅ 5. Created Sample Orders');
  }

  // 6. Khởi tạo Chuyến xe vận tải TMS (Trip, TripStop, PodRecord)
  if (dispatcherUser && driverUser && order1Id && order2Id && cust1 && cust2) {
    const trip1 = await prisma.trip.upsert({
      where: { tripNumber: 'TRIP-202611-001' },
      update: {},
      create: {
        tripNumber: 'TRIP-202611-001',
        vehiclePlate: '51D-892.45 (Hino 15 Tấn)',
        driverId: driverUser.id,
        dispatcherId: dispatcherUser.id,
        status: TripStatus.IN_TRANSIT,
        totalStops: 2,
        completedStops: 1,
        codAmountTotal: 45600000,
        codAmountCollected: 45600000,
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
    });

    const existingStops = await prisma.tripStop.count({ where: { tripId: trip1.id } });
    if (existingStops === 0) {
      const stop1 = await prisma.tripStop.create({
        data: {
          tripId: trip1.id,
          orderId: order1Id,
          stopOrder: 1,
          customerName: cust1.name,
          address: cust1.address,
          latitude: cust1.latitude || 20.9412,
          longitude: cust1.longitude || 106.0521,
          status: StopStatus.DELIVERED,
          arrivedAt: new Date(Date.now() - 60 * 60 * 1000),
          completedAt: new Date(Date.now() - 45 * 60 * 1000),
        },
      });

      await prisma.podRecord.create({
        data: {
          tripStopId: stop1.id,
          orderId: order1Id,
          photoUrl: '/demo/pod-vinasteel-01.jpg',
          signatureUrl: '/demo/sig-vinasteel-01.png',
          otpCode: '849201',
          isOtpVerified: true,
          notes: 'Đã hạ cẩu 10 tấm thép SS400 an toàn tại cổng số 2',
          gpsLat: 20.9412,
          gpsLng: 106.0521,
        },
      });

      await prisma.tripStop.create({
        data: {
          tripId: trip1.id,
          orderId: order2Id,
          stopOrder: 2,
          customerName: cust2.name,
          address: cust2.address,
          latitude: cust2.latitude || 20.9654,
          longitude: cust2.longitude || 106.0123,
          status: StopStatus.PENDING,
        },
      });
    }
    console.log('✅ 6. Created TMS Trip, TripStops & e-POD Record');
  }

  // 7. Khởi tạo 3 Bảng CSDL Lai Hybrid CPQ (Mục B9 SETTING_CUSTOMIZE.pdf)
  const templates = [
    {
      code: 'TPL-ALU-GLASS-V2',
      name: '1. Nhôm kính & Mặt dựng Công trình (Dual UoM: Mét dài / Cây 6m / m² kính)',
      industryType: 'ALUMINUM_GLASS',
      version: 2,
      isActive: true,
      groupsSchema: {
        groups: [
          'I. Chi phí Nguyên vật liệu chính (Thanh nhôm 6m, Kính cường lực m²)',
          'II. Chi phí Gia công (Phay đố, Cắt góc CNC 45°, Đột dập thoát nước)',
          'III. Xử lý bề mặt (Sơn tĩnh điện PVDF bảo hành 15 năm / Anodized)',
          'IV. Phụ kiện đồng bộ (Bản lề 3D, Khóa đa điểm Kinlong, Gioăng EPDM, Keo Dow Corning)',
          'V. Đóng gói & Bọc màng PE chống trầy',
          'VI. Chi phí Khác (Lắp đặt tại công trường, Giàn giáo, Kiểm định)',
        ],
      },
    },
    {
      code: 'TPL-SHEET-METAL-V2',
      name: '2. Gia công Kim loại tấm & Kết cấu thép (Thép tấm -> Kg, Cắt Laser, Chấn CNC)',
      industryType: 'SHEET_METAL',
      version: 2,
      isActive: true,
      groupsSchema: {
        groups: [
          'I. Chi phí Phôi Thép tấm (L × W × T × 7.85 / 1.000.000 + % Hao hụt Nesting)',
          'II. Chi phí Gia công (Cắt Laser theo mét + Phí mồi lỗ + Chấn CNC theo nhát + Phí Setup lô)',
          'III. Xử lý bề mặt (Mạ kẽm nhúng nóng ASTM A123 / Sơn Epoxy 2 thành phần)',
          'IV. Phụ kiện & Vật tư phụ (Bu lông cường độ cao 8.8, Que hàn, Khí CO2/Argon)',
          'V. Đóng gói & Chằng buộc kiện gỗ Pallet xuất xưởng',
          'VI. Chi phí Khác (Siêu âm mối hàn NDT, Cẩu hạ hàng)',
        ],
      },
    },
    {
      code: 'TPL-PRECISION-CNC-V2',
      name: '3. Cơ khí Chính xác & Khuôn mẫu (Phôi khối/tròn, Giờ máy Phay/Tiện CNC, Nhiệt luyện HRC)',
      industryType: 'PRECISION_CNC',
      version: 2,
      isActive: true,
      groupsSchema: {
        groups: [
          'I. Chi phí Phôi Thép hợp kim (SKD11, S45C, SCM440, SUS304)',
          'II. Chi phí Gia công (Giờ máy Phay CNC 5 trục, Tiện CNC, Cắt dây EDM)',
          'III. Xử lý bề mặt & Nhiệt luyện (Tôi chân không HRC 58-62, Mạ Crom cứng)',
          'IV. Phụ kiện & Chi tiết tiêu chuẩn (Chốt định vị Misumi, Lò xo khuôn)',
          'V. Đóng gói chống gỉ VCI & Thùng gỗ',
          'VI. Chi phí Đo kiểm CMM 3D & Chứng nhận FAI',
        ],
      },
    },
    {
      code: 'TPL-PACKAGING-FURNITURE-V2',
      name: '4. Bao bì Đóng gói & Nội thất Công nghiệp (Ván MDF/Gỗ tấm, Cắt CNC Router, Dán cạnh)',
      industryType: 'PACKAGING_FURNITURE',
      version: 2,
      isActive: true,
      groupsSchema: {
        groups: [
          'I. Chi phí Vật liệu tấm (Ván MDF chống ẩm phủ Melamine, Giấy Carton sóng 5 lớp)',
          'II. Chi phí Gia công (Cắt CNC Router, Dán cạnh tự động, Khoan liên kết Cam)',
          'III. Hoàn thiện bề mặt (Sơn PU 5 lớp, Cán màng BOPP bóng/mờ)',
          'IV. Phụ kiện lắp ghép (Bản lề giảm chấn Hafele, Ray bi 3 tầng, Ốc cam)',
          'V. Đóng gói thùng Carton 5 lớp & Xốp định hình PE Foam',
          'VI. Chi phí Khuôn bế & Bản in Flexo/Offset',
        ],
      },
    },
  ];

  for (const tpl of templates) {
    await prisma.costEstimationTemplate.upsert({
      where: { code: tpl.code },
      update: tpl,
      create: tpl,
    });
  }

  const priceRules = [
    {
      code: 'CNC_BEND_HIT_2026Q4',
      name: 'Đơn giá Chấn CNC theo bậc sản lượng (B5.2 Tiered Pricing)',
      uom: 'Nhát',
      pricingType: 'FLAT_TIER',
      tiersData: [
        { min: 1, max: 99, price: 5000 },
        { min: 100, max: null, price: 4000 },
      ],
      effectiveDate: new Date('2026-10-01'),
      expirationDate: new Date('2026-12-31'),
    },
    {
      code: 'LASER_CUT_SS400_2026Q4',
      name: 'Đơn giá Cắt Laser Fiber Thép tấm SS400 (Dày 10mm)',
      uom: 'Mét',
      pricingType: 'STEPPED_TIER',
      tiersData: [
        { min: 1, max: 200, price: 15000 },
        { min: 201, max: null, price: 13500 },
      ],
      effectiveDate: new Date('2026-10-01'),
      expirationDate: new Date('2026-12-31'),
    },
  ];

  for (const pr of priceRules) {
    await prisma.priceListRule.upsert({
      where: { code: pr.code },
      update: pr,
      create: pr,
    });
  }

  await prisma.companySetting.upsert({
    where: { settingKey: 'ENTERPRISE_CUSTOMIZE_V2_2' },
    update: {},
    create: {
      settingKey: 'ENTERPRISE_CUSTOMIZE_V2_2',
      settingData: {
        companyName: 'CÔNG TY CỔ PHẦN KẾT CẤU THÉP & CHUỖI CUNG ỨNG SAGO',
        taxId: '0316894210',
        orderPrefix: 'SO-{YYYY}{MM}-{SEQ4}',
        allowNegativeStock: false,
        requireQuoteBeforeOrder: false,
        allowEditAfterConfirm: false,
        inFlightDraftMode: 'PROMPT_USER',
        targetMarginPercent: 20.0,
        minMarginFloorPercent: 15.0,
        roundingRule: 'ROUND_MINUS_3',
      },
    },
  });
  console.log('✅ 7. Created Hybrid CPQ Templates, PriceListRules & CompanySettings');

  // 8. Khởi tạo Bản vẽ Kỹ thuật R&D, Lệnh sản xuất MES, Máy móc CMMS, Mua hàng, QC, RMA
  const drawing1 = await prisma.technicalDrawing.upsert({
    where: { drawingCode: 'BV-ALU-089' },
    update: {},
    create: {
      drawingCode: 'BV-ALU-089',
      title: 'Bản vẽ Kết cấu Khung Nhôm Định hình & Bản mã Thép SS400',
      revision: 'Rev.02',
      customerName: 'Công ty Cổ phần Kết cấu Thép Vinasteel',
      orderNumber: 'SO-202610-0001',
      materialGrade: 'SS400 / 6063-T5',
      fileUrl: '/demo/cad-bv-alu-089.pdf',
      status: 'APPROVED',
      hotspotsJson: [
        { id: 'HS-01', x: 0.32, y: 0.45, partNo: 'POS-01', label: 'Bản mã chân cột 500x800x10' },
        { id: 'HS-02', x: 0.64, y: 0.28, partNo: 'POS-02', label: 'Thanh đố đứng 6063-T5 2000mm' },
      ],
    },
  });

  const existingBom = await prisma.bomItem.count({ where: { drawingId: drawing1.id } });
  if (existingBom === 0) {
    await prisma.bomItem.createMany({
      data: [
        {
          drawingId: drawing1.id,
          partNo: 'POS-01',
          partName: 'Bản mã thép tấm SS400 cắt Laser CNC',
          materialGrade: 'SS400',
          dimensionsMm: '500 x 800 x 10 mm',
          qtyPerUnit: 50,
          weightKg: 1758.4,
          matchedSku: 'TP-SS400-T10',
          confidencePct: 98,
        },
        {
          drawingId: drawing1.id,
          partNo: 'POS-02',
          partName: 'Khung nhôm định hình 6063-T5 cắt góc 45 độ',
          materialGrade: '6063-T5',
          dimensionsMm: '2000 mm (35 cây 6m)',
          qtyPerUnit: 100,
          weightKg: 322.0,
          matchedSku: 'NH-XINGFA-55',
          confidencePct: 96,
        },
      ],
    });
  }

  await prisma.manufacturingOrder.upsert({
    where: { moNumber: 'MO-202611-001' },
    update: {},
    create: {
      moNumber: 'MO-202611-001',
      orderNumber: 'SO-202610-0001',
      productName: 'Bản mã thép tấm SS400 500x800x10mm (50 tấm)',
      drawingCode: 'BV-ALU-089',
      plannedQty: 50,
      completedQty: 35,
      scrapQty: 0,
      workCenter: 'LASER_CUT',
      assignedShift: 'CA_1_SANG',
      status: 'IN_PROGRESS',
      scheduledStart: new Date(Date.now() - 4 * 60 * 60 * 1000),
      scheduledEnd: new Date(Date.now() + 4 * 60 * 60 * 1000),
    },
  });

  await prisma.machine.upsert({
    where: { machineCode: 'CNC-LASER-01' },
    update: {},
    create: {
      machineCode: 'CNC-LASER-01',
      name: 'Máy Cắt Laser Fiber Bystronic 12kW #01',
      workCenter: 'LASER_CUT',
      status: 'RUNNING',
      oeeAvailability: 95.2,
      oeePerformance: 91.4,
      oeeQuality: 99.1,
      shotCounter: 14250,
      maxShotsLimit: 50000,
      nextMaintenanceAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.machine.upsert({
    where: { machineCode: 'CNC-BEND-02' },
    update: {},
    create: {
      machineCode: 'CNC-BEND-02',
      name: 'Máy Chấn Thủy lực CNC Amada HFE-2204 #02',
      workCenter: 'CNC_BEND',
      status: 'RUNNING',
      oeeAvailability: 93.0,
      oeePerformance: 89.5,
      oeeQuality: 98.8,
      shotCounter: 46800,
      maxShotsLimit: 50000,
      nextMaintenanceAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.supplier.upsert({
    where: { supplierCode: 'NCC-HOAPHAT' },
    update: {},
    create: {
      supplierCode: 'NCC-HOAPHAT',
      name: 'Công ty Cổ phần Thép Hòa Phát Dung Quất',
      taxId: '4300816745',
      contactPerson: 'Ông Nguyễn Mạnh Hùng (Giám đốc Bán hàng B2B)',
      phone: '02553620630',
      email: 'sales.dungquat@hoaphat.com.vn',
      category: 'STEEL_MILL',
      ratingScore: 4.9,
      otdPercent: 98.4,
      isoCertified: true,
    },
  });

  await prisma.purchaseRequest.upsert({
    where: { prNumber: 'PR-202611-001' },
    update: {},
    create: {
      prNumber: 'PR-202611-001',
      sourceOrderNo: 'SO-202610-0001',
      sku: 'TP-SS400-T10',
      itemName: 'Thép tấm cán nóng SS400 (Dày 10mm x 1500 x 6000mm)',
      requestedQty: 15,
      uom: 'Tấm',
      estimatedCost: 228000000,
      priority: 'URGENT',
      status: 'APPROVED',
    },
  });

  await prisma.purchaseOrder.upsert({
    where: { poNumber: 'PO-202611-001' },
    update: {},
    create: {
      poNumber: 'PO-202611-001',
      supplierCode: 'NCC-HOAPHAT',
      supplierName: 'Công ty Cổ phần Thép Hòa Phát Dung Quất',
      totalAmount: 228000000,
      expectedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      status: 'CONFIRMED_BY_VENDOR',
      itemsJson: [
        {
          sku: 'TP-SS400-T10',
          name: 'Thép tấm cán nóng SS400 10mm',
          qty: 15,
          uom: 'Tấm',
          unitPrice: 15200000,
        },
      ],
    },
  });

  await prisma.qualityInspection.upsert({
    where: { inspectionCode: 'QC-202611-001' },
    update: {},
    create: {
      inspectionCode: 'QC-202611-001',
      stage: 'OQC',
      referenceNo: 'MO-202611-001',
      lotNumber: 'LOT-202610-01',
      productName: 'Bản mã thép tấm SS400 500x800x10mm',
      sampleSize: 10,
      passedQty: 10,
      defectQty: 0,
      measuredWeight: 1758.4,
      result: 'PASSED',
      inspectorName: 'KS. Vũ Minh Quân (Trưởng bộ phận QA/QC)',
      coCqHash: 'SHA256-SAGO-COCQ-20261101-889A',
      notes: 'Đạt chuẩn dung sai ±0.15mm và chiều dày lớp mạ ASTM A123',
    },
  });

  await prisma.rmaRequest.upsert({
    where: { rmaNumber: 'RMA-202611-001' },
    update: {},
    create: {
      rmaNumber: 'RMA-202611-001',
      orderNumber: 'SO-202610-0002',
      customerName: 'Tập đoàn Cơ điện & Nhôm kính Hòa Phát Window',
      productName: 'Nhôm thanh định hình Xingfa hệ 55 (Trầy sơn do bốc xếp)',
      returnQty: 4,
      uom: 'Cây',
      reason: 'Xước bề mặt sơn tĩnh điện nhẹ khi hạ hàng tại công trường',
      disposition: 'REWORK',
      creditMemoAmount: 2480000,
      status: 'CREDIT_ISSUED',
    },
  });

  console.log('✅ 8. Created R&D Drawings, MES MO, CMMS Machines, SRM/PO, QA/QC & RMA');
  console.log('🎉 SAGO Database Seeding Completed Successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
