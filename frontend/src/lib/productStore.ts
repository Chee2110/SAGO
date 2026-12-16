'use client';

export type StockStatus = 'SAN_SANG' | 'SAP_HET' | 'HET_HANG';

export interface CategoryRecord {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface ProductTypeRecord {
  id: string;
  code: string;
  name: string;
  categoryName: string;
  description: string;
}

export interface BrandRecord {
  id: string;
  code: string;
  name: string;
  origin: string;
  description: string;
}

export interface ProductGroupRecord {
  id: string;
  code: string;
  name: string;
  categoryName: string;
  defaultUom: string;
  defaultDensity: number;
  description: string;
}

export interface ProductItem {
  id: string;
  // 1. Thông tin cơ bản (1 - 9)
  code: string; // 1. Mã hàng hóa
  name: string; // 2. Tên hàng hóa
  typeName: string; // 3. Loại hàng hóa
  categoryName: string; // 4. Danh mục hàng hóa
  groupName: string; // 5. Nhóm hàng hóa
  brandName: string; // 6. Thương hiệu
  manufacturer?: string; // 7. Nhà sản xuất
  description?: string; // 8. Mô tả hàng hóa
  productActiveStatus?: string; // 9. Trạng thái hàng hóa

  // 2. Hình ảnh và tài liệu (10 - 15)
  thumbnailUrl?: string; // 10. Hình ảnh sản phẩm đại diện
  realPhotoUrl?: string; // 11. Ảnh thực tế sản phẩm
  crossSectionImageUrl?: string; // 12. Hình ảnh mặt cắt sản phẩm
  technicalDrawingFile?: string; // 13. Bản vẽ kỹ thuật
  manualDocumentFile?: string; // 14. Tài liệu hướng dẫn
  cadPdfFile?: string; // 15. Tệp CAD/PDF

  // 3. Thông số kỹ thuật (16 - 25)
  material?: string; // 16. Chất liệu
  lengthMm: number; // 17. Chiều dài
  widthMm: number; // 18. Chiều rộng
  heightMm?: number; // 19. Chiều cao
  thicknessMm: number; // 20. Độ dày
  weightPerUnitKg: number; // 21. Trọng lượng (Kg)
  color?: string; // 22. Màu sắc
  specText: string; // 23. Quy cách sản phẩm
  crossSectionSize?: string; // 24. Kích thước mặt cắt
  additionalSpecs?: string; // 25. Thông số kỹ thuật bổ sung
  density: number;

  // 4. Giá và đơn vị tính (26 - 33)
  primaryUom: string; // 26. Đơn vị tính chính
  secondaryUom: string; // 27. Đơn vị tính phụ
  conversionNote?: string; // 28. Quy đổi đơn vị
  costPrice: number; // 29. Giá nhập
  sellPrice: number; // 30. Giá bán
  wholesalePrice?: number; // 31. Giá sỉ / đại lý
  vatPercent?: number; // 32. VAT (%)
  processingCost?: number; // 33. Chi phí gia công

  // 5. Quản lý kho (34 - 39)
  warehouseName?: string; // 34. Kho lưu trữ
  storageBin?: string; // 35. Vị trí lưu trữ (Kệ / Ô)
  warehouseLocation: string; // Gộp Kho + Vị trí kệ
  stockQty: number; // 36. Số lượng tồn kho
  minStockQty: number; // 37. Tồn kho tối thiểu
  maxStockQty?: number; // 38. Tồn kho tối đa
  warningStockQty?: number; // 39. Mức lượng tồn kho cảnh báo
  reservedQty: number;

  // 6. Nhà cung cấp (40 - 43)
  supplierOrWorkshop: string; // 40. Nhà cung cấp
  supplierItemCode?: string; // 41. Mã hàng từ nhà cung cấp
  supplierImportPrice?: number; // 42. Giá nhập từ nhà cung cấp
  leadTimeDays?: number; // 43. Thời gian cung ứng (ngày)

  // 7. Thông tin sản xuất (44 - 49)
  bomLevelData?: string; // 44. Định mức vật tư (Level data / BOM)
  productionProcess?: string; // 45. Quy trình sản xuất
  machiningStages?: string; // 46. Công đoạn gia công
  productionTime?: string; // 47. Thời gian sản xuất
  scrapRatePercent?: number; // 48. Tỷ lệ hao hụt (%)
  relatedProducts?: string; // 49. Sản phẩm liên quan

  aiAliases: string[];
  status: StockStatus;
  createdFromReceiptId?: string;
  createdFromReceiptCode?: string;
}

export interface InboundReceiptLine {
  lineId: string;
  mode: 'EXISTING' | 'NEW';
  productId: string;
  productCode: string;
  productName: string;
  categoryName: string;
  typeName: string;
  brandName: string;
  groupName: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  density: number;
  primaryUom: string;
  secondaryUom: string;
  weightPerUnitKg: number;
  qty: number;
  costPrice: number;
  sellPrice: number;
  minStockQty: number;
  warehouseLocation: string;
  aiAliases: string[];
}

export interface InboundReceipt {
  id: string;
  receiptCode: string;
  createdAt: string;
  warehouseName: string;
  supplierName: string;
  receiverName: string;
  note: string;
  lines: InboundReceiptLine[];
}

export interface ProductCatalogStoreData {
  categories: CategoryRecord[];
  productTypes: ProductTypeRecord[];
  brands: BrandRecord[];
  productGroups: ProductGroupRecord[];
  products: ProductItem[];
  inboundReceipts: InboundReceipt[];
}

const STORAGE_KEY = 'sago_product_catalog_store_v2';

export function computeStockStatus(stockQty: number, minStockQty: number): StockStatus {
  if (stockQty <= 0) return 'HET_HANG';
  if (stockQty <= minStockQty) return 'SAP_HET';
  return 'SAN_SANG';
}

export const INITIAL_CATEGORIES: CategoryRecord[] = [
  {
    id: 'CAT-01',
    code: 'DM-KIM-LOAI-TAM',
    name: 'Kim loại Tấm & Cuộn',
    description: 'Thép tấm cán nóng, thép tấm cán nguội, tấm Inox và thép cuộn công nghiệp',
  },
  {
    id: 'CAT-02',
    code: 'DM-THEP-KET-CAU',
    name: 'Thép Hình & Kết cấu',
    description: 'Thép hình chữ I, H, U, V và dầm cột kết cấu thép tổ hợp nhà xưởng',
  },
  {
    id: 'CAT-03',
    code: 'DM-THANH-PHAM-CNC',
    name: 'Thành phẩm Gia công Cơ khí',
    description: 'Bản mã cắt Laser CNC, chi tiết chấn gấp, vỏ tủ điện và cụm chi tiết hàn',
  },
  {
    id: 'CAT-04',
    code: 'DM-NHOM-DINH-HINH',
    name: 'Nhôm Thanh & Hệ Mặt dựng',
    description: 'Thanh nhôm định hình hệ cửa, vách kính và phụ kiện nhôm công nghiệp',
  },
  {
    id: 'CAT-05',
    code: 'DM-PHU-KIEN-HOA-CHAT',
    name: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
    description: 'Bu lông cường độ cao, ốc vít, que hàn, khí cắt và sơn chống rỉ kết cấu',
  },
];

export const INITIAL_PRODUCT_TYPES: ProductTypeRecord[] = [
  {
    id: 'TYPE-01',
    code: 'LH-NVL-CHINH',
    name: 'Nguyên vật liệu chính',
    categoryName: 'Kim loại Tấm & Cuộn',
    description: 'Phôi thép, tấm Inox, nhôm thanh dùng trực tiếp để đưa vào máy gia công',
  },
  {
    id: 'TYPE-02',
    code: 'LH-THANH-PHAM',
    name: 'Thành phẩm gia công',
    categoryName: 'Thành phẩm Gia công Cơ khí',
    description: 'Sản phẩm đã hoàn thiện cắt Laser, chấn, hàn, sơn sẵn sàng xuất giao khách',
  },
  {
    id: 'TYPE-03',
    code: 'LH-BAN-THANH-PHAM',
    name: 'Bán thành phẩm',
    categoryName: 'Thép Hình & Kết cấu',
    description: 'Chi tiết đã cắt phôi sơ bộ chờ chuyển sang công đoạn hàn tổ hợp hoặc mạ kẽm',
  },
  {
    id: 'TYPE-04',
    code: 'LH-PHU-KIEN',
    name: 'Phụ kiện lắp xiết',
    categoryName: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
    description: 'Bu lông, đai ốc, vòng đệm, tắc kê nở đi kèm theo bộ kết cấu',
  },
  {
    id: 'TYPE-05',
    code: 'LH-TIEU-HAO',
    name: 'Vật tư tiêu hao',
    categoryName: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
    description: 'Sơn chống rỉ, dung môi, dây hàn, đá mài, bép cắt Laser tiêu hao tại xưởng',
  },
];

export const INITIAL_BRANDS: BrandRecord[] = [
  {
    id: 'BRD-01',
    code: 'TH-HOA-PHAT',
    name: 'Tập đoàn Hòa Phát',
    origin: 'Việt Nam',
    description: 'Nhà cung cấp thép tấm, thép cuộn và thép xây dựng chủ lực',
  },
  {
    id: 'BRD-02',
    code: 'TH-POSCO',
    name: 'Posco Yamato',
    origin: 'Hàn Quốc / Việt Nam',
    description: 'Chuyên thép hình cỡ lớn chữ I, H tiêu chuẩn JIS / ASTM',
  },
  {
    id: 'BRD-03',
    code: 'TH-HOANG-VU',
    name: 'Inox Hoàng Vũ',
    origin: 'Việt Nam',
    description: 'Tấm và ống hộp thép không gỉ SUS304, SUS316 chất lượng cao',
  },
  {
    id: 'BRD-04',
    code: 'TH-XINGFA',
    name: 'Nhôm Xingfa Quảng Đông',
    origin: 'Trung Quốc',
    description: 'Thanh nhôm định hình hợp kim 6063-T5 hệ 55, 65, 93',
  },
  {
    id: 'BRD-05',
    code: 'TH-JOTUN',
    name: 'Sơn Công nghiệp Jotun',
    origin: 'Na Uy / Việt Nam',
    description: 'Sơn chống rỉ Epoxy 2 thành phần bảo vệ kết cấu thép biển & nhà máy',
  },
  {
    id: 'BRD-06',
    code: 'TH-SAGO-CNC',
    name: 'Xưởng Gia công SAGO',
    origin: 'Việt Nam',
    description: 'Thành phẩm cơ khí chính xác do nhà máy SAGO trực tiếp sản xuất',
  },
];

export const INITIAL_PRODUCT_GROUPS: ProductGroupRecord[] = [
  {
    id: 'GRP-01',
    code: 'NH-THEP-TAM-SS400',
    name: 'Thép tấm cán nóng SS400',
    categoryName: 'Kim loại Tấm & Cuộn',
    defaultUom: 'Tấm',
    defaultDensity: 7.85,
    description: 'Thép tấm tiêu chuẩn JIS G3101 dùng cắt bản mã và kết cấu chịu lực',
  },
  {
    id: 'GRP-02',
    code: 'NH-BAN-MA-LASER',
    name: 'Bản mã & Chi tiết cắt Laser CNC',
    categoryName: 'Thành phẩm Gia công Cơ khí',
    defaultUom: 'Chiếc',
    defaultDensity: 7.85,
    description: 'Các loại bản mã chân cột, mặt bích đục lỗ cắt trên máy Fiber Laser',
  },
  {
    id: 'GRP-03',
    code: 'NH-DAM-KET-CAU',
    name: 'Dầm & Cột kết cấu thép tổ hợp',
    categoryName: 'Thép Hình & Kết cấu',
    defaultUom: 'Cây',
    defaultDensity: 7.85,
    description: 'Dầm chữ H, cột kèo nhà xưởng hàn tự động và phun bi sơn chống rỉ',
  },
  {
    id: 'GRP-04',
    code: 'NH-THEP-HINH-I-H',
    name: 'Thép hình chữ I / H đúc sẵn',
    categoryName: 'Thép Hình & Kết cấu',
    defaultUom: 'Cây',
    defaultDensity: 7.85,
    description: 'Thép hình đúc tiêu chuẩn dài 6m hoặc 12m mác Q345B / SS400',
  },
  {
    id: 'GRP-05',
    code: 'NH-INOX-304',
    name: 'Tấm & Vỏ tủ Inox SUS304',
    categoryName: 'Kim loại Tấm & Cuộn',
    defaultUom: 'Tấm',
    defaultDensity: 7.93,
    description: 'Tấm Inox 304 và các sản phẩm vỏ tủ điện, bồn bể chấn hàn từ Inox',
  },
  {
    id: 'GRP-06',
    code: 'NH-NHOM-HE',
    name: 'Thanh nhôm định hình hệ 55/65',
    categoryName: 'Nhôm Thanh & Hệ Mặt dựng',
    defaultUom: 'Cây',
    defaultDensity: 2.7,
    description: 'Nhôm thanh dài 5.8m dùng cho gia công cửa và mặt dựng công trình',
  },
  {
    id: 'GRP-07',
    code: 'NH-BU-LONG-SON',
    name: 'Bu lông cường độ cao & Sơn Epoxy',
    categoryName: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
    defaultUom: 'Bộ',
    defaultDensity: 7.85,
    description: 'Phụ kiện liên kết kết cấu thép và sơn phủ bảo vệ bề mặt',
  },
];

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'PRD-01',
    code: 'TP-SS400-T10',
    name: 'Thép tấm cán nóng SS400 tiêu chuẩn JIS G3101 (10×1500×6000mm)',
    categoryName: 'Kim loại Tấm & Cuộn',
    typeName: 'Nguyên vật liệu chính',
    brandName: 'Tập đoàn Hòa Phát',
    groupName: 'Thép tấm cán nóng SS400',
    manufacturer: 'Khu liên hợp Gang thép Hòa Phát Dung Quất',
    description: 'Thép tấm cán nóng SS400 bề mặt phẳng, chịu lực kết cấu và gia công bản mã CNC',
    productActiveStatus: 'Đang kinh doanh',
    thumbnailUrl: 'thep-tam-ss400-10mm-dai-dien.jpg',
    realPhotoUrl: 'anh-thuc-te-kho-thep-ss400.jpg',
    crossSectionImageUrl: 'mat-cat-thep-tam-10mm.png',
    technicalDrawingFile: 'BV-THEP-TAM-SS400-JIS-G3101.pdf',
    manualDocumentFile: 'HD-Bao-Quan-Va-Cat-Laser-SS400.pdf',
    cadPdfFile: 'SS400-10x1500x6000.dwg',
    material: 'Thép cacbon SS400 (JIS G3101)',
    specText: '6000 × 1500 × 10 mm',
    lengthMm: 6000,
    widthMm: 1500,
    heightMm: 10,
    thicknessMm: 10,
    density: 7.85,
    color: 'Xám đen cán nóng',
    crossSectionSize: '1500 × 10 mm (Tiết diện chữ nhật)',
    additionalSpecs: 'Giới hạn chảy ≥ 245 MPa • Độ bền kéo 400–510 MPa',
    primaryUom: 'Tấm',
    secondaryUom: 'Kg',
    weightPerUnitKg: 706.5,
    conversionNote: '1 Tấm = 706,5 Kg',
    stockQty: 64,
    reservedQty: 18,
    minStockQty: 15,
    maxStockQty: 150,
    warningStockQty: 20,
    costPrice: 13800000,
    sellPrice: 15200000,
    wholesalePrice: 14750000,
    vatPercent: 10,
    processingCost: 350000,
    warehouseName: 'Kho Trung tâm Bình Dương (VSIP 1)',
    storageBin: 'Khu A • Kệ A-02 • Ô 01',
    warehouseLocation: 'Kho Bình Dương • Kệ A-02',
    supplierOrWorkshop: 'Tập đoàn Hòa Phát',
    supplierItemCode: 'HPG-HRC-SS400-10',
    supplierImportPrice: 13650000,
    leadTimeDays: 3,
    bomLevelData: 'Cấp 0 (Phôi nguyên liệu gốc dùng cho cắt Laser & kết cấu)',
    productionProcess: 'Kiểm định siêu âm phôi → Xả phẳng → Đưa lên bàn máy Laser CNC',
    machiningStages: 'Xả tấm, Cắt Laser, Phun bi làm sạch bề mặt',
    productionTime: '15 phút / tấm',
    scrapRatePercent: 3.2,
    relatedProducts: 'BM-LASER-250X250, KC-DAM-H350',
    aiAliases: ['Thép tấm 10 ly SS400', 'Tôn tấm đen 10mm', 'Phôi thép tấm dày 10'],
    status: 'SAN_SANG',
  },
  {
    id: 'PRD-02',
    code: 'BM-LASER-250X250',
    name: 'Bản mã chân cột thép cắt Laser CNC 250×250×12mm (Đục 4 lỗ Φ22)',
    categoryName: 'Thành phẩm Gia công Cơ khí',
    typeName: 'Thành phẩm gia công',
    brandName: 'Xưởng Gia công SAGO',
    groupName: 'Bản mã & Chi tiết cắt Laser CNC',
    manufacturer: 'Nhà máy Cơ khí Chính xác SAGO',
    description: 'Bản mã liên kết chân cột nhà xưởng thép tiền chế, cắt Fiber Laser 12kW sắc nét',
    productActiveStatus: 'Đang kinh doanh',
    thumbnailUrl: 'ban-ma-250x250x12-dai-dien.jpg',
    realPhotoUrl: 'anh-thuc-te-ban-ma-4-lo.jpg',
    crossSectionImageUrl: 'mat-cat-ban-ma-lo-phi-22.png',
    technicalDrawingFile: 'BV-BM-250X250X12-4M20.pdf',
    manualDocumentFile: 'HD-Lap-Dat-Bu-Long-Neo-Chan-Cot.pdf',
    cadPdfFile: 'BM-250X250X12.dxf',
    material: 'Thép tấm SS400 dày 12mm',
    specText: '250 × 250 × 12 mm',
    lengthMm: 250,
    widthMm: 250,
    heightMm: 12,
    thicknessMm: 12,
    density: 7.85,
    color: 'Xám thép (hoặc mạ kẽm theo yêu cầu)',
    crossSectionSize: '250 × 250 mm • 4 lỗ Φ22 tâm 180×180mm',
    additionalSpecs: 'Dung sai cắt Laser ±0.1mm • Đã mài vát mép bavia',
    primaryUom: 'Chiếc',
    secondaryUom: 'Kg',
    weightPerUnitKg: 5.89,
    conversionNote: '1 Chiếc = 5,89 Kg',
    stockQty: 420,
    reservedQty: 120,
    minStockQty: 100,
    maxStockQty: 1000,
    warningStockQty: 130,
    costPrice: 125000,
    sellPrice: 168000,
    wholesalePrice: 155000,
    vatPercent: 10,
    processingCost: 22000,
    warehouseName: 'Kho Thành phẩm Bình Dương',
    storageBin: 'Khu B • Kệ B-01 • Ô 04',
    warehouseLocation: 'Kho Thành phẩm • Ô B-01',
    supplierOrWorkshop: 'Xưởng Cắt Laser & Chấn CNC số 1',
    supplierItemCode: 'SAGO-BM-250-12',
    supplierImportPrice: 120000,
    leadTimeDays: 1,
    bomLevelData: 'Cấp 1 (Định mức: 6,15 Kg phôi thép tấm SS400 dày 12mm + 0,15 m³ khí Oxy)',
    productionProcess: 'Nesting xếp hình tối ưu phôi → Cắt Laser Fiber → Mài bavia → Kiểm định QC',
    machiningStages: 'Cắt Laser CNC, Đột/Khoan lỗ Φ22, Làm sạch bề mặt',
    productionTime: '2,5 phút / chiếc',
    scrapRatePercent: 4.5,
    relatedProducts: 'TP-SS400-T10, PK-BL-M16X60',
    aiAliases: ['Bản mã 250x250x12', 'Mặt bích chân cột 12 ly', 'Bản mã thép 4 lỗ phi 22'],
    status: 'SAN_SANG',
  },
  {
    id: 'PRD-03',
    code: 'KC-DAM-H350',
    name: 'Dầm kết cấu thép tổ hợp chữ H (H350×175×7×11mm - Dài 6m sơn chống rỉ)',
    categoryName: 'Thép Hình & Kết cấu',
    typeName: 'Thành phẩm gia công',
    brandName: 'Xưởng Gia công SAGO',
    groupName: 'Dầm & Cột kết cấu thép tổ hợp',
    manufacturer: 'Nhà máy Kết cấu Thép SAGO',
    description: 'Dầm chịu lực chính cho nhà xưởng công nghiệp nhịp lớn, hàn tự động dưới lớp thuốc',
    productActiveStatus: 'Đang kinh doanh',
    thumbnailUrl: 'dam-ket-cau-h350-dai-dien.jpg',
    realPhotoUrl: 'dam-h350-son-jotun-thuc-te.jpg',
    crossSectionImageUrl: 'tiet-dien-chu-h-350x175.png',
    technicalDrawingFile: 'BV-KC-DAM-H350-6000.pdf',
    manualDocumentFile: 'QT-Nghiem-Thu-Moi-Han-Sieu-Am.pdf',
    cadPdfFile: 'DAM-H350X175-6M.dwg',
    material: 'Thép kết cấu cường độ cao Q345B',
    specText: '6000 × 350 × 11 mm',
    lengthMm: 6000,
    widthMm: 350,
    heightMm: 175,
    thicknessMm: 11,
    density: 7.85,
    color: 'Xám đỏ (Sơn chống rỉ Epoxy 2 lớp)',
    crossSectionSize: 'H350 × 175 × Bụng 7mm × Cánh 11mm',
    additionalSpecs: 'Siêu âm mối hàn đạt 100% tiêu chuẩn AWS D1.1 • Độ dày màng sơn 80 micron',
    primaryUom: 'Cây',
    secondaryUom: 'Kg',
    weightPerUnitKg: 298.0,
    conversionNote: '1 Cây 6m = 298 Kg',
    stockQty: 28,
    reservedQty: 10,
    minStockQty: 10,
    maxStockQty: 80,
    warningStockQty: 12,
    costPrice: 7450000,
    sellPrice: 9200000,
    wholesalePrice: 8850000,
    vatPercent: 10,
    processingCost: 1150000,
    warehouseName: 'Bãi Thành phẩm Kết cấu Bình Dương',
    storageBin: 'Khu C • Bãi C-03',
    warehouseLocation: 'Bãi Thành phẩm Kết cấu • Khu C',
    supplierOrWorkshop: 'Xưởng Kết cấu Hàn tổ hợp số 2',
    supplierItemCode: 'SAGO-H350-6M',
    supplierImportPrice: 7300000,
    leadTimeDays: 4,
    bomLevelData: 'Cấp 1 (Định mức: 310 Kg thép tấm Q345B + 4,2 Kg dây hàn + 1,8 Lít sơn Jotun)',
    productionProcess: 'Cắt phôi CNC → Ráp dầm chữ H → Hàn cổng tự động → Nắn cánh → Phun bi → Sơn Epoxy',
    machiningStages: 'Cắt CNC, Gá đính, Hàn SAW, Nắn dầm, Phun bi SA 2.5, Sơn chống rỉ',
    productionTime: '3,5 giờ / cây',
    scrapRatePercent: 3.8,
    relatedProducts: 'BM-LASER-250X250, PK-BL-M16X60',
    aiAliases: ['Dầm thép H350x175', 'Kèo thép tổ hợp H350', 'Cột thép H350 dài 6m'],
    status: 'SAN_SANG',
  },
  {
    id: 'PRD-04',
    code: 'TH-I-200X100',
    name: 'Thép hình chữ I kết cấu Q345B (I200×100×5.5×8mm - Cây 6m)',
    categoryName: 'Thép Hình & Kết cấu',
    typeName: 'Nguyên vật liệu chính',
    brandName: 'Posco Yamato',
    groupName: 'Thép hình chữ I / H đúc sẵn',
    manufacturer: 'Posco Yamato Vina Steel',
    description: 'Thép hình chữ I đúc nóng nguyên cây dài 6m dùng cho dầm sàn và khung đỡ thiết bị',
    productActiveStatus: 'Đang kinh doanh',
    material: 'Thép hợp kim thấp Q345B',
    specText: '6000 × 200 × 8 mm',
    lengthMm: 6000,
    widthMm: 200,
    heightMm: 100,
    thicknessMm: 8,
    density: 7.85,
    color: 'Xám thép đúc',
    crossSectionSize: 'I200 × 100 × 5.5 × 8 mm',
    additionalSpecs: 'Chứng chỉ CO/CQ nhà máy Posco đầy đủ theo số Heat No.',
    primaryUom: 'Cây',
    secondaryUom: 'Kg',
    weightPerUnitKg: 128.0,
    conversionNote: '1 Cây 6m = 128 Kg',
    stockQty: 85,
    reservedQty: 20,
    minStockQty: 25,
    maxStockQty: 200,
    warningStockQty: 30,
    costPrice: 3950000,
    sellPrice: 4600000,
    wholesalePrice: 4420000,
    vatPercent: 10,
    processingCost: 120000,
    warehouseName: 'Kho Trung tâm Bình Dương (VSIP 1)',
    storageBin: 'Khu C • Giá đỡ C-04',
    warehouseLocation: 'Kho Bình Dương • Giá đỡ C-04',
    supplierOrWorkshop: 'Posco Yamato',
    supplierItemCode: 'PY-I200X100-6M',
    supplierImportPrice: 3900000,
    leadTimeDays: 3,
    bomLevelData: 'Cấp 0 (Thép hình nguyên liệu)',
    productionProcess: 'Cắt cưa vòng CNC theo kích thước bản vẽ → Đột lỗ đầu dầm',
    machiningStages: 'Cắt cưa CNC, Khoan lỗ liên kết',
    productionTime: '20 phút / cây',
    scrapRatePercent: 2.0,
    relatedProducts: 'PK-BL-M16X60',
    aiAliases: ['Thép hình I200', 'Cây thép chữ I 200x100', 'Dầm I200 Q345B'],
    status: 'SAN_SANG',
  },
  {
    id: 'PRD-05',
    code: 'INOX-304-T3',
    name: 'Tấm Inox SUS304 bề mặt xước mờ Hairline (3×1220×2440mm)',
    categoryName: 'Kim loại Tấm & Cuộn',
    typeName: 'Nguyên vật liệu chính',
    brandName: 'Inox Hoàng Vũ',
    groupName: 'Tấm & Vỏ tủ Inox SUS304',
    manufacturer: 'Tập đoàn Inox Hoàng Vũ',
    description: 'Tấm thép không gỉ SUS304 có phủ lớp PVC chống trầy dùng chấn vỏ tủ điện & thiết bị y tế',
    productActiveStatus: 'Đang kinh doanh',
    material: 'Thép không gỉ Austenitic SUS304',
    specText: '2440 × 1220 × 3 mm',
    lengthMm: 2440,
    widthMm: 1220,
    heightMm: 3,
    thicknessMm: 3,
    density: 7.93,
    color: 'Trắng bạc xước mờ (Hairline)',
    crossSectionSize: '1220 × 3 mm',
    additionalSpecs: 'Hàm lượng Ni ≥ 8%, Cr ≥ 18% • Phủ keo PVC 1 mặt',
    primaryUom: 'Tấm',
    secondaryUom: 'Kg',
    weightPerUnitKg: 70.82,
    conversionNote: '1 Tấm = 70,82 Kg',
    stockQty: 14,
    reservedQty: 8,
    minStockQty: 20,
    maxStockQty: 100,
    warningStockQty: 25,
    costPrice: 4850000,
    sellPrice: 5650000,
    wholesalePrice: 5450000,
    vatPercent: 10,
    processingCost: 250000,
    warehouseName: 'Kho Đồng Nai (KCN Biên Hòa 2)',
    storageBin: 'Khu D • Kệ Inox D-02',
    warehouseLocation: 'Kho Đồng Nai • Kệ Inox D-02',
    supplierOrWorkshop: 'Inox Hoàng Vũ',
    supplierItemCode: 'HV-304-HL-3.0',
    supplierImportPrice: 4800000,
    leadTimeDays: 2,
    bomLevelData: 'Cấp 0 (Phôi tấm Inox dùng cho vỏ tủ điện & thiết bị phòng sạch)',
    productionProcess: 'Cắt Laser khí Nitơ chống cháy mép → Chấn CNC → Hàn TIG/Laser',
    machiningStages: 'Cắt Laser Nitơ, Chấn gấp CNC, Hàn Laser thẩm mỹ',
    productionTime: '30 phút / tấm',
    scrapRatePercent: 2.5,
    relatedProducts: 'TD-INOX-800X600',
    aiAliases: ['Tấm Inox 304 dày 3 ly', 'Inox xước 3mm 1220x2440', 'Thép không gỉ SUS304 3mm'],
    status: 'SAP_HET',
  },
  {
    id: 'PRD-06',
    code: 'NH-XINGFA-55',
    name: 'Thanh nhôm định hình Xingfa hệ 55 hợp kim 6063-T5 (Dày 2.0mm - Cây 5.8m)',
    categoryName: 'Nhôm Thanh & Hệ Mặt dựng',
    typeName: 'Nguyên vật liệu chính',
    brandName: 'Nhôm Xingfa Quảng Đông',
    groupName: 'Thanh nhôm định hình hệ 55/65',
    manufacturer: 'Xingfa Aluminium Holdings',
    description: 'Thanh profile nhôm hệ 55 sơn tĩnh điện ngoài trời bảo hành 10 năm',
    productActiveStatus: 'Đang kinh doanh',
    material: 'Hợp kim nhôm 6063-T5',
    specText: '5800 × 55 × 2 mm',
    lengthMm: 5800,
    widthMm: 55,
    heightMm: 50,
    thicknessMm: 2,
    density: 2.7,
    color: 'Xám ghi sần (Grey Metallic)',
    crossSectionSize: 'Hệ 55 × Dày vách 2.0 mm',
    additionalSpecs: 'Tem đỏ chính hãng • Sơn tĩnh điện AkzoNobel',
    primaryUom: 'Cây',
    secondaryUom: 'Kg',
    weightPerUnitKg: 6.45,
    conversionNote: '1 Cây 5.8m = 6,45 Kg',
    stockQty: 36,
    reservedQty: 15,
    minStockQty: 50,
    maxStockQty: 300,
    warningStockQty: 60,
    costPrice: 525000,
    sellPrice: 620000,
    wholesalePrice: 590000,
    vatPercent: 10,
    processingCost: 45000,
    warehouseName: 'Kho Trung tâm Bình Dương (VSIP 1)',
    storageBin: 'Khu B • Kệ Nhôm B-03',
    warehouseLocation: 'Kho Bình Dương • Kệ Nhôm B-03',
    supplierOrWorkshop: 'Nhôm Xingfa Quảng Đông',
    supplierItemCode: 'XF-55-C3328',
    supplierImportPrice: 515000,
    leadTimeDays: 5,
    bomLevelData: 'Cấp 0 (Thanh nhôm định hình)',
    productionProcess: 'Cắt góc 45 độ trên máy cắt 2 đầu CNC → Đột dập lỗ khóa → Ép góc thủy lực',
    machiningStages: 'Cắt 2 đầu CNC, Phay đố, Ép góc, Vào gioăng EPDM',
    productionTime: '25 phút / bộ khung',
    scrapRatePercent: 4.0,
    relatedProducts: 'PK-KINH-CUONG-LUC',
    aiAliases: ['Nhôm Xingfa hệ 55 dày 2 ly', 'Thanh nhôm cửa đi hệ 55', 'Nhôm định hình 5.8m'],
    status: 'SAP_HET',
  },
  {
    id: 'PRD-07',
    code: 'PK-BL-M16X60',
    name: 'Bộ Bu lông cường độ cao cấp bền 8.8 mạ kẽm nhúng nóng (M16×60mm kèm tán + đệm)',
    categoryName: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
    typeName: 'Phụ kiện lắp xiết',
    brandName: 'Tập đoàn Hòa Phát',
    groupName: 'Bu lông cường độ cao & Sơn Epoxy',
    manufacturer: 'Nhà máy Vật tư Liên kết Hòa Phát',
    description: 'Bộ bu lông kết cấu thép gồm 1 thân bu lông M16x60 + 1 đai ốc + 2 vòng đệm phẳng',
    productActiveStatus: 'Đang kinh doanh',
    material: 'Thép hợp kim tôi ram Cấp bền 8.8',
    specText: '60 × 16 × 16 mm',
    lengthMm: 60,
    widthMm: 16,
    heightMm: 16,
    thicknessMm: 16,
    density: 7.85,
    color: 'Trắng bạc mạ kẽm nhúng nóng',
    crossSectionSize: 'Ren hệ mét M16 × Bước ren 2.0 mm',
    additionalSpecs: 'Tiêu chuẩn DIN 933 / ISO 4017 • Lớp mạ kẽm dày ≥ 55 micron',
    primaryUom: 'Bộ',
    secondaryUom: 'Kg',
    weightPerUnitKg: 0.15,
    conversionNote: '1 Bộ = 0,15 Kg',
    stockQty: 1450,
    reservedQty: 300,
    minStockQty: 500,
    maxStockQty: 5000,
    warningStockQty: 600,
    costPrice: 11200,
    sellPrice: 15500,
    wholesalePrice: 14200,
    vatPercent: 10,
    processingCost: 0,
    warehouseName: 'Kho Phụ kiện Bình Dương',
    storageBin: 'Khu E • Ngăn kệ E-12',
    warehouseLocation: 'Kho Phụ kiện • Ngăn E-12',
    supplierOrWorkshop: 'Tập đoàn Hòa Phát',
    supplierItemCode: 'HPG-BL88-M16X60',
    supplierImportPrice: 11000,
    leadTimeDays: 2,
    bomLevelData: 'Cấp 2 (Phụ kiện đi kèm theo định mức 4–8 bộ / 1 bản mã hoặc nút khung)',
    productionProcess: 'Kiểm định lực siết cờ lê lực → Đóng gói theo bộ đồng bộ',
    machiningStages: 'Kiểm tra ren, Đóng thùng theo lệnh xuất kho',
    productionTime: 'Có sẵn giao ngay',
    scrapRatePercent: 0.5,
    relatedProducts: 'BM-LASER-250X250, KC-DAM-H350',
    aiAliases: ['Bu lông M16x60', 'Bulong liên kết 16x60 mạ kẽm', 'Ốc siết bản mã M16'],
    status: 'SAN_SANG',
    createdFromReceiptId: 'RCP-INIT-01',
    createdFromReceiptCode: 'PNK-2026-001',
  },
];

export const INITIAL_INBOUND_RECEIPTS: InboundReceipt[] = [
  {
    id: 'RCP-INIT-01',
    receiptCode: 'PNK-2026-001',
    createdAt: '2026-11-20 09:30',
    warehouseName: 'Kho Trung tâm Bình Dương (VSIP 1)',
    supplierName: 'Tập đoàn Hòa Phát',
    receiverName: 'Đặng Quốc Khánh',
    note: 'Nhập bổ sung thép tấm SS400 (hàng có sẵn) và nhập mới lô bu lông M16x60 mạ kẽm',
    lines: [
      {
        lineId: 'LINE-101',
        mode: 'EXISTING',
        productId: 'PRD-01',
        productCode: 'TP-SS400-T10',
        productName: 'Thép tấm cán nóng SS400 tiêu chuẩn JIS G3101 (10×1500×6000mm)',
        categoryName: 'Kim loại Tấm & Cuộn',
        typeName: 'Nguyên vật liệu chính',
        brandName: 'Tập đoàn Hòa Phát',
        groupName: 'Thép tấm cán nóng SS400',
        lengthMm: 6000,
        widthMm: 1500,
        thicknessMm: 10,
        density: 7.85,
        primaryUom: 'Tấm',
        secondaryUom: 'Kg',
        weightPerUnitKg: 706.5,
        qty: 20,
        costPrice: 13800000,
        sellPrice: 15200000,
        minStockQty: 15,
        warehouseLocation: 'Kho Bình Dương • Kệ A-02',
        aiAliases: ['Thép tấm 10 ly SS400', 'Tôn tấm đen 10mm'],
      },
      {
        lineId: 'LINE-102',
        mode: 'NEW',
        productId: 'PRD-07',
        productCode: 'PK-BL-M16X60',
        productName: 'Bộ Bu lông cường độ cao cấp bền 8.8 mạ kẽm nhúng nóng (M16×60mm kèm tán + đệm)',
        categoryName: 'Phụ kiện Lắp xiết & Sơn Công nghiệp',
        typeName: 'Phụ kiện lắp xiết',
        brandName: 'Tập đoàn Hòa Phát',
        groupName: 'Bu lông cường độ cao & Sơn Epoxy',
        lengthMm: 60,
        widthMm: 16,
        thicknessMm: 16,
        density: 7.85,
        primaryUom: 'Bộ',
        secondaryUom: 'Kg',
        weightPerUnitKg: 0.15,
        qty: 1450,
        costPrice: 11200,
        sellPrice: 15500,
        minStockQty: 500,
        warehouseLocation: 'Kho Phụ kiện • Ngăn E-12',
        aiAliases: ['Bu lông M16x60', 'Bulong liên kết 16x60 mạ kẽm'],
      },
    ],
  },
];

export function loadProductStore(): ProductCatalogStoreData {
  if (typeof window === 'undefined') {
    return {
      categories: INITIAL_CATEGORIES,
      productTypes: INITIAL_PRODUCT_TYPES,
      brands: INITIAL_BRANDS,
      productGroups: INITIAL_PRODUCT_GROUPS,
      products: INITIAL_PRODUCTS,
      inboundReceipts: INITIAL_INBOUND_RECEIPTS,
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProductCatalogStoreData;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.inboundReceipts)) {
        return parsed;
      }
    }
  } catch {
    // ignore parse error
  }
  const initial: ProductCatalogStoreData = {
    categories: INITIAL_CATEGORIES,
    productTypes: INITIAL_PRODUCT_TYPES,
    brands: INITIAL_BRANDS,
    productGroups: INITIAL_PRODUCT_GROUPS,
    products: INITIAL_PRODUCTS,
    inboundReceipts: INITIAL_INBOUND_RECEIPTS,
  };
  saveProductStore(initial);
  return initial;
}

export function saveProductStore(data: ProductCatalogStoreData) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('sago-product-store-updated'));
  } catch {
    // ignore quota error
  }
}

export function createInboundReceiptInStore(
  receiptInput: Omit<InboundReceipt, 'id'>,
): { store: ProductCatalogStoreData; summary: string } {
  const store = loadProductStore();
  const receiptId = `RCP-${Date.now()}`;
  const updatedProducts = [...store.products];

  let addedExistingCount = 0;
  let createdNewCount = 0;

  const finalizedLines: InboundReceiptLine[] = receiptInput.lines.map((line) => {
    const existingIdx = updatedProducts.findIndex(
      (p) =>
        (line.mode === 'EXISTING' && p.id === line.productId) ||
        p.code.toLowerCase() === line.productCode.trim().toLowerCase(),
    );

    if (existingIdx !== -1 && line.mode === 'EXISTING') {
      const target = updatedProducts[existingIdx];
      const nextStock = Math.max(0, target.stockQty + Number(line.qty));
      const updatedItem: ProductItem = {
        ...target,
        stockQty: nextStock,
        costPrice: Number(line.costPrice) || target.costPrice,
        sellPrice: Number(line.sellPrice) || target.sellPrice,
        status: computeStockStatus(nextStock, target.minStockQty),
      };
      updatedProducts[existingIdx] = updatedItem;
      addedExistingCount += 1;
      return {
        ...line,
        mode: 'EXISTING',
        productId: updatedItem.id,
        productCode: updatedItem.code,
        productName: updatedItem.name,
      };
    } else {
      const newProdId = `PRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const cleanCode = line.productCode.trim().toUpperCase();
      const nextStock = Math.max(0, Number(line.qty));
      const newProduct: ProductItem = {
        id: newProdId,
        code: cleanCode,
        name: line.productName.trim(),
        categoryName: line.categoryName || store.categories[0]?.name || 'Kim loại Tấm & Cuộn',
        typeName: line.typeName || store.productTypes[0]?.name || 'Nguyên vật liệu chính',
        brandName: line.brandName || store.brands[0]?.name || 'Tập đoàn Hòa Phát',
        groupName: line.groupName || store.productGroups[0]?.name || 'Thép tấm cán nóng SS400',
        manufacturer: line.brandName || receiptInput.supplierName,
        description: `Nhập mới từ phiếu ${receiptInput.receiptCode}`,
        productActiveStatus: 'Đang kinh doanh',
        specText: `${line.lengthMm} × ${line.widthMm} × ${line.thicknessMm} mm`,
        lengthMm: Number(line.lengthMm),
        widthMm: Number(line.widthMm),
        heightMm: Number(line.thicknessMm),
        thicknessMm: Number(line.thicknessMm),
        density: Number(line.density),
        primaryUom: line.primaryUom || 'Tấm',
        secondaryUom: line.secondaryUom || 'Kg',
        weightPerUnitKg: Number(line.weightPerUnitKg),
        conversionNote: `1 ${line.primaryUom || 'Tấm'} = ${line.weightPerUnitKg} ${line.secondaryUom || 'Kg'}`,
        stockQty: nextStock,
        reservedQty: 0,
        minStockQty: Number(line.minStockQty) || 10,
        maxStockQty: (Number(line.minStockQty) || 10) * 10,
        warningStockQty: Math.round((Number(line.minStockQty) || 10) * 1.2),
        costPrice: Number(line.costPrice),
        sellPrice: Number(line.sellPrice),
        wholesalePrice: Math.round(Number(line.sellPrice) * 0.96),
        vatPercent: 10,
        processingCost: 0,
        warehouseName: receiptInput.warehouseName,
        storageBin: line.warehouseLocation,
        warehouseLocation: line.warehouseLocation || receiptInput.warehouseName,
        supplierOrWorkshop: receiptInput.supplierName,
        supplierItemCode: cleanCode,
        supplierImportPrice: Number(line.costPrice),
        leadTimeDays: 3,
        aiAliases: line.aiAliases?.length ? line.aiAliases : [line.productName.trim(), cleanCode],
        status: computeStockStatus(nextStock, Number(line.minStockQty) || 10),
        createdFromReceiptId: receiptId,
        createdFromReceiptCode: receiptInput.receiptCode,
      };
      updatedProducts.unshift(newProduct);
      createdNewCount += 1;
      return {
        ...line,
        mode: 'NEW',
        productId: newProdId,
        productCode: newProduct.code,
        productName: newProduct.name,
      };
    }
  });

  const newReceipt: InboundReceipt = {
    ...receiptInput,
    id: receiptId,
    lines: finalizedLines,
  };

  const nextStore: ProductCatalogStoreData = {
    ...store,
    products: updatedProducts,
    inboundReceipts: [newReceipt, ...store.inboundReceipts],
  };
  saveProductStore(nextStore);

  return {
    store: nextStore,
    summary: `Đã lưu phiếu nhập ${newReceipt.receiptCode}: Cộng tồn ${addedExistingCount} mặt hàng có sẵn, thêm mới ${createdNewCount} mặt hàng vào trang Hàng hóa!`,
  };
}

export function updateInboundReceiptInStore(
  receiptId: string,
  updatedInput: Omit<InboundReceipt, 'id'>,
): { store: ProductCatalogStoreData; summary: string } {
  const store = loadProductStore();
  const oldReceipt = store.inboundReceipts.find((r) => r.id === receiptId);
  if (!oldReceipt) {
    return createInboundReceiptInStore(updatedInput);
  }

  let updatedProducts = [...store.products];
  const deltaMessages: string[] = [];

  for (const oldLine of oldReceipt.lines) {
    const stillExists = updatedInput.lines.some((nl) => nl.lineId === oldLine.lineId);
    if (!stillExists) {
      const prodIdx = updatedProducts.findIndex(
        (p) => p.id === oldLine.productId || p.code === oldLine.productCode,
      );
      if (prodIdx !== -1) {
        const target = updatedProducts[prodIdx];
        if (target.createdFromReceiptId === receiptId || oldLine.mode === 'NEW') {
          updatedProducts.splice(prodIdx, 1);
          deltaMessages.push(`Xóa mặt hàng mới ${oldLine.productCode}`);
        } else {
          const nextStock = Math.max(0, target.stockQty - Number(oldLine.qty));
          updatedProducts[prodIdx] = {
            ...target,
            stockQty: nextStock,
            status: computeStockStatus(nextStock, target.minStockQty),
          };
          deltaMessages.push(`${oldLine.productCode}: -${oldLine.qty} ${oldLine.primaryUom}`);
        }
      }
    }
  }

  const finalizedLines: InboundReceiptLine[] = updatedInput.lines.map((newLine) => {
    const oldLine = oldReceipt.lines.find((ol) => ol.lineId === newLine.lineId);

    if (oldLine) {
      const deltaQty = Number(newLine.qty) - Number(oldLine.qty);
      const prodIdx = updatedProducts.findIndex(
        (p) => p.id === oldLine.productId || p.code === oldLine.productCode,
      );

      if (prodIdx !== -1) {
        const target = updatedProducts[prodIdx];
        const nextStock = Math.max(0, target.stockQty + deltaQty);
        updatedProducts[prodIdx] = {
          ...target,
          code: newLine.productCode.trim().toUpperCase(),
          name: newLine.productName.trim(),
          categoryName: newLine.categoryName || target.categoryName,
          typeName: newLine.typeName || target.typeName,
          brandName: newLine.brandName || target.brandName,
          groupName: newLine.groupName || target.groupName,
          lengthMm: Number(newLine.lengthMm) || target.lengthMm,
          widthMm: Number(newLine.widthMm) || target.widthMm,
          thicknessMm: Number(newLine.thicknessMm) || target.thicknessMm,
          density: Number(newLine.density) || target.density,
          specText: `${newLine.lengthMm} × ${newLine.widthMm} × ${newLine.thicknessMm} mm`,
          primaryUom: newLine.primaryUom || target.primaryUom,
          secondaryUom: newLine.secondaryUom || target.secondaryUom,
          weightPerUnitKg: Number(newLine.weightPerUnitKg) || target.weightPerUnitKg,
          costPrice: Number(newLine.costPrice) || target.costPrice,
          sellPrice: Number(newLine.sellPrice) || target.sellPrice,
          stockQty: nextStock,
          status: computeStockStatus(nextStock, target.minStockQty),
        };
        if (deltaQty !== 0) {
          const sign = deltaQty > 0 ? `+${deltaQty}` : `${deltaQty}`;
          deltaMessages.push(`${newLine.productCode}: ${sign} ${newLine.primaryUom}`);
        }
        return {
          ...newLine,
          productId: updatedProducts[prodIdx].id,
          productCode: updatedProducts[prodIdx].code,
          productName: updatedProducts[prodIdx].name,
        };
      }
    }

    const existingIdx = updatedProducts.findIndex(
      (p) =>
        (newLine.mode === 'EXISTING' && p.id === newLine.productId) ||
        p.code.toLowerCase() === newLine.productCode.trim().toLowerCase(),
    );

    if (existingIdx !== -1 && newLine.mode === 'EXISTING') {
      const target = updatedProducts[existingIdx];
      const nextStock = Math.max(0, target.stockQty + Number(newLine.qty));
      updatedProducts[existingIdx] = {
        ...target,
        stockQty: nextStock,
        costPrice: Number(newLine.costPrice) || target.costPrice,
        sellPrice: Number(newLine.sellPrice) || target.sellPrice,
        status: computeStockStatus(nextStock, target.minStockQty),
      };
      deltaMessages.push(`${target.code}: +${newLine.qty} ${target.primaryUom}`);
      return {
        ...newLine,
        mode: 'EXISTING',
        productId: target.id,
        productCode: target.code,
        productName: target.name,
      };
    } else {
      const newProdId = `PRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const cleanCode = newLine.productCode.trim().toUpperCase();
      const nextStock = Math.max(0, Number(newLine.qty));
      const createdProd: ProductItem = {
        id: newProdId,
        code: cleanCode,
        name: newLine.productName.trim(),
        categoryName: newLine.categoryName || store.categories[0]?.name || 'Kim loại Tấm & Cuộn',
        typeName: newLine.typeName || store.productTypes[0]?.name || 'Nguyên vật liệu chính',
        brandName: newLine.brandName || store.brands[0]?.name || 'Tập đoàn Hòa Phát',
        groupName: newLine.groupName || store.productGroups[0]?.name || 'Thép tấm cán nóng SS400',
        manufacturer: newLine.brandName || updatedInput.supplierName,
        productActiveStatus: 'Đang kinh doanh',
        specText: `${newLine.lengthMm} × ${newLine.widthMm} × ${newLine.thicknessMm} mm`,
        lengthMm: Number(newLine.lengthMm),
        widthMm: Number(newLine.widthMm),
        heightMm: Number(newLine.thicknessMm),
        thicknessMm: Number(newLine.thicknessMm),
        density: Number(newLine.density),
        primaryUom: newLine.primaryUom || 'Tấm',
        secondaryUom: newLine.secondaryUom || 'Kg',
        weightPerUnitKg: Number(newLine.weightPerUnitKg),
        stockQty: nextStock,
        reservedQty: 0,
        minStockQty: Number(newLine.minStockQty) || 10,
        costPrice: Number(newLine.costPrice),
        sellPrice: Number(newLine.sellPrice),
        warehouseName: updatedInput.warehouseName,
        storageBin: newLine.warehouseLocation,
        warehouseLocation: newLine.warehouseLocation || updatedInput.warehouseName,
        supplierOrWorkshop: updatedInput.supplierName,
        aiAliases: newLine.aiAliases?.length ? newLine.aiAliases : [newLine.productName.trim(), cleanCode],
        status: computeStockStatus(nextStock, Number(newLine.minStockQty) || 10),
        createdFromReceiptId: receiptId,
        createdFromReceiptCode: updatedInput.receiptCode,
      };
      updatedProducts.unshift(createdProd);
      deltaMessages.push(`Thêm mới ${cleanCode}: +${nextStock} ${createdProd.primaryUom}`);
      return {
        ...newLine,
        mode: 'NEW',
        productId: newProdId,
        productCode: createdProd.code,
        productName: createdProd.name,
      };
    }
  });

  const updatedReceipt: InboundReceipt = {
    ...updatedInput,
    id: receiptId,
    lines: finalizedLines,
  };

  const nextStore: ProductCatalogStoreData = {
    ...store,
    products: updatedProducts,
    inboundReceipts: store.inboundReceipts.map((r) => (r.id === receiptId ? updatedReceipt : r)),
  };
  saveProductStore(nextStore);

  const detailStr = deltaMessages.length > 0 ? ` (${deltaMessages.join(', ')})` : '';
  return {
    store: nextStore,
    summary: `Đã cập nhật chênh lệch phiếu nhập ${updatedReceipt.receiptCode}${detailStr}!`,
  };
}

export function deleteInboundReceiptFromStore(
  receiptId: string,
): { store: ProductCatalogStoreData; summary: string } {
  const store = loadProductStore();
  const targetReceipt = store.inboundReceipts.find((r) => r.id === receiptId);
  if (!targetReceipt) {
    return { store, summary: 'Không tìm thấy phiếu nhập kho cần xóa.' };
  }

  let updatedProducts = [...store.products];
  let revertedExistingCount = 0;
  let deletedNewProductsCount = 0;

  for (const line of targetReceipt.lines) {
    const prodIdx = updatedProducts.findIndex(
      (p) => p.id === line.productId || p.code === line.productCode,
    );
    if (prodIdx !== -1) {
      const prod = updatedProducts[prodIdx];
      if (prod.createdFromReceiptId === receiptId || line.mode === 'NEW') {
        updatedProducts.splice(prodIdx, 1);
        deletedNewProductsCount += 1;
      } else {
        const nextStock = Math.max(0, prod.stockQty - Number(line.qty));
        updatedProducts[prodIdx] = {
          ...prod,
          stockQty: nextStock,
          status: computeStockStatus(nextStock, prod.minStockQty),
        };
        revertedExistingCount += 1;
      }
    }
  }

  const nextStore: ProductCatalogStoreData = {
    ...store,
    products: updatedProducts,
    inboundReceipts: store.inboundReceipts.filter((r) => r.id !== receiptId),
  };
  saveProductStore(nextStore);

  return {
    store: nextStore,
    summary: `Đã xóa phiếu nhập ${targetReceipt.receiptCode}: Trừ hoàn trả tồn kho ${revertedExistingCount} mặt hàng có sẵn và xóa hoàn toàn ${deletedNewProductsCount} mặt hàng mới khỏi trang Hàng hóa!`,
  };
}
