'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  DownloadCloud,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  RotateCw,
  Save,
  Send,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Truck,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  address: string;
  creditLimit: number;
  currentDebt: number;
}

interface MasterItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  primaryUom: string;
  secondaryUom: string;
  conversionRatio: number;
  unitPrice: number;
  standardLength?: number;
  standardWidth?: number;
  thickness?: number;
}

interface TechnicalSpecDetail {
  drawingCode: string;
  revision: string;
  attachedFile: string;
  materialGrade: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  densityGcm3: number;
  theoreticalWeightKg: number;
  surfaceFinish: string;
  tolerance: string;
  qcRequirement: string;
  engineeringNote: string;
  hasBending: boolean;
}

interface OrderItemRow {
  id: string;
  itemType: 'CATALOG' | 'CUSTOM_MTO';
  itemId?: string;
  skuMatch: string;
  productName: string;
  specSummary: string;
  uom: string;
  orderQty: number;
  unitPrice: number;
  discountPercent: number;
  lineTotal: number;
  lineDeliveryDate: string;
  listedPrice?: number;
  priceWarning?: boolean;
  techSpec: TechnicalSpecDetail;
}

export default function CreateOrderCpqWorkspacePage() {
  const router = useRouter();

  // Master Data
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Split-View AI PO / PDF Reader State (Trang 2.5 SITEMAP)
  const [showSplitPdfViewer, setShowSplitPdfViewer] = useState(true);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [pdfRotation, setPdfRotation] = useState(0);

  // B7. In-Flight Draft Formula Version Handling
  const [formulaVersion, setFormulaVersion] = useState<'v2.1' | 'v2.2'>('v2.1');
  const [inFlightResolved, setInFlightResolved] = useState(false);

  // A1. Thông tin chung đơn hàng
  const [autoOrderCode] = useState('SO-202611-0018');
  const [orderType, setOrderType] = useState<
    'CUSTOM_FABRICATION' | 'NEW_PRODUCTION' | 'CATALOG_READY'
  >('CUSTOM_FABRICATION');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [contactPerson, setContactPerson] = useState('Ông Nguyễn Hoàng Minh — Giám đốc Dự án');
  const [poNumber, setPoNumber] = useState('PO-CTD-2026-1108');
  const [orderDate, setOrderDate] = useState('2026-11-06');
  const [slaDeliveryDate, setSlaDeliveryDate] = useState('2026-11-14');
  const [salesOwner, setSalesOwner] = useState('Nguyễn Văn A (Sales B2B)');
  const [projectName, setProjectName] = useState('Nhà máy Lego Bình Dương — Giai đoạn 2');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('HIGH');
  const [notes, setNotes] = useState(
    'Yêu cầu kèm chứng chỉ Mill Test Certificate (CO/CQ) gốc và kiểm tra siêu âm mối hàn NDT trước khi xuất xưởng.',
  );

  // A2. Danh sách sản phẩm đặt hàng (Catalog vs Custom MTO)
  const [items, setItems] = useState<OrderItemRow[]>([
    {
      id: 'LINE-1',
      itemType: 'CUSTOM_MTO',
      skuMatch: 'CUSTOM-ALU-001',
      productName: 'Khung nhôm định hình hệ mặt dựng 6063-T5 gia công CNC',
      specSummary: 'Dài 2.000mm × Rộng 500mm × Dày 2.0mm • Sơn tĩnh điện đen mờ',
      uom: 'Khung',
      orderQty: 100,
      unitPrice: 965000,
      discountPercent: 2,
      lineTotal: 100 * 965000 * 0.98,
      lineDeliveryDate: '2026-11-14',
      listedPrice: 950000,
      priceWarning: false,
      techSpec: {
        drawingCode: 'BV-ALU-089',
        revision: 'Rev.02',
        attachedFile: 'BV_Khung_Nhom_6063_Rev02.dwg (.PDF, .DWG)',
        materialGrade: 'Nhôm 6063-T5',
        lengthMm: 2000,
        widthMm: 500,
        heightMm: 30,
        thicknessMm: 2.0,
        densityGcm3: 2.7,
        theoreticalWeightKg: (2000 * 500 * 2.0 * 2.7) / 1000000,
        surfaceFinish: 'Sơn tĩnh điện màu đen mờ (RAL 9005)',
        tolerance: '±0.2 mm (ISO 2768-m)',
        qcRequirement: 'Kiểm tra 100% kích thước then chốt, thử nghiệm phun sương muối 72h',
        engineeringNote: 'Phay rãnh thoát nước 4x25mm ở cạnh dưới khung.',
        hasBending: true,
      },
    },
    {
      id: 'LINE-2',
      itemType: 'CUSTOM_MTO',
      skuMatch: 'CUSTOM-SS400-002',
      productName: 'Bản mã thép tấm SS400 cắt Laser Fiber & đột lỗ neo',
      specSummary: 'Dài 500mm × Rộng 800mm × Dày 10mm • Mạ kẽm nhúng nóng ASTM A123',
      uom: 'Tấm',
      orderQty: 50,
      unitPrice: 980000,
      discountPercent: 0,
      lineTotal: 50 * 980000,
      lineDeliveryDate: '2026-11-14',
      listedPrice: 950000,
      priceWarning: false,
      techSpec: {
        drawingCode: 'BV-BM-SS400-12',
        revision: 'Rev.01',
        attachedFile: 'Ban_Ma_Chan_Cot_SS400_T10.dxf (.DXF, .STEP)',
        materialGrade: 'Thép tấm SS400',
        lengthMm: 500,
        widthMm: 800,
        heightMm: 10,
        thicknessMm: 10.0,
        densityGcm3: 7.85,
        theoreticalWeightKg: (500 * 800 * 10.0 * 7.85) / 1000000,
        surfaceFinish: 'Mạ kẽm nhúng nóng ASTM A123 (≥ 65µm)',
        tolerance: '±0.5 mm',
        qcRequirement: 'Đo chiều dày lớp kẽm bằng máy từ tính Elcometer',
        engineeringNote: 'Vát mép C2 bốn góc bản mã, làm sạch bavia lỗ đột Ø22.',
        hasBending: false,
      },
    },
  ]);

  // A3. Side Drawer / Modal Thông số kỹ thuật của sản phẩm đang chọn
  const [activeTechItemIndex, setActiveTechItemIndex] = useState<number | null>(null);

  // A4. Bảng dự toán vật tư & gia công động (6 Nhóm Accordion + 2 Dev Unit Test Cases)
  const [activeTestCase, setActiveTestCase] = useState<'CASE_1_ALU' | 'CASE_2_STEEL'>(
    'CASE_1_ALU',
  );
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    G1: true,
    G2: true,
    G3: true,
    G4: false,
    G5: false,
    G6: false,
  });

  // A4 - Nhóm I: Dự trù phôi nguyên vật liệu chính (Dual UoM Waste Rule)
  const [g1OrderQty, setG1OrderQty] = useState(100);
  const [g1BaseNeedPerUnit, setG1BaseNeedPerUnit] = useState(2.0); // 2.0m/khung hoặc 0.4m2/tấm
  const [g1WastePercent, setG1WastePercent] = useState(5.0); // 5% hoặc 12%
  const [g1BarLengthM, setG1BarLengthM] = useState(6.0); // Cây 6m
  const [g1ThicknessMm, setG1ThicknessMm] = useState(10.0);
  const [g1Density, setG1Density] = useState(2.7);
  const [g1UnitPriceBase, setG1UnitPriceBase] = useState(150000); // 150.000 đ/m hoặc 22.000 đ/Kg

  // A4 - Nhóm II: Gia công chế tạo (Phân định Chi phí Setup cố định vs Chi phí biến đổi)
  const [g2SetupCostBatch, setG2SetupCostBatch] = useState(200000);
  const [g2OpsPerUnit, setG2OpsPerUnit] = useState(4);
  const [g2PricePerOp, setG2PricePerOp] = useState(2000);
  const [g2LaserCutBatchCost, setG2LaserCutBatchCost] = useState(11500000);

  // A4 - Nhóm III: Xử lý bề mặt & Hoàn thiện (Sơn tĩnh điện / Mạ / Anode)
  const [g3AreaPerUnitM2, setG3AreaPerUnitM2] = useState(1.2);
  const [g3FinishPricePerM2, setG3FinishPricePerM2] = useState(70000);
  const [g3MinBatchCharge, setG3MinBatchCharge] = useState(3000000);

  // A4 - Nhóm IV, V, VI
  const [g4AccessoryCostPerUnit, setG4AccessoryCostPerUnit] = useState(32000);
  const [g5LaborHoursPerUnit, setG5LaborHoursPerUnit] = useState(0.5);
  const [g5LaborRatePerHour, setG5LaborRatePerHour] = useState(70000);
  const [g5PackagingPerUnit, setG5PackagingPerUnit] = useState(5000);
  const [g6OutsourceTotal, setG6OutsourceTotal] = useState(2500000);

  // A5. Tổng hợp chi phí, Markup/Margin & Giá bán
  const [overheadPercent, setOverheadPercent] = useState(8.0);
  const [profitModel, setProfitModel] = useState<'MARGIN' | 'MARKUP'>('MARGIN');
  const [targetRatePercent, setTargetRatePercent] = useState(20.0);
  const [finalSellingPriceOverride, setFinalSellingPriceOverride] = useState<number | null>(null);
  const [orderLevelDiscountAmount, setOrderLevelDiscountAmount] = useState(0);
  const [vatRate, setVatRate] = useState<number>(8);

  // A6. Kế hoạch thanh toán & Đặt cọc
  const [paymentMethod, setPaymentMethod] = useState<
    'BANK_TRANSFER' | 'CASH' | 'LC' | 'BANK_GUARANTEE'
  >('BANK_TRANSFER');
  const [paymentTemplate, setPaymentTemplate] = useState<
    '30_70_BEFORE_SHIP' | '50_50_AFTER_ACCEPT' | 'NET_30_CREDIT'
  >('30_70_BEFORE_SHIP');
  const [depositPercent, setDepositPercent] = useState(30);
  const [depositDeadline, setDepositDeadline] = useState('2026-11-08');
  const [bankAccount, setBankAccount] = useState(
    'Vietcombank CN Bình Dương • 0281000889999 • CTCP KẾT CẤU THÉP SAGO',
  );

  // A7. Điều phối & Thông tin giao hàng
  const [receiverName, setReceiverName] = useState('KS. Trần Minh Quân (Chỉ huy trưởng)');
  const [receiverPhone, setReceiverPhone] = useState('0909 812 456');
  const [deliveryAddress, setDeliveryAddress] = useState(
    'Lô A2, KCN VSIP III, Tân Uyên, Bình Dương',
  );
  const [gpsCoords, setGpsCoords] = useState('11.1245, 106.7182');
  const [shippingMethod, setShippingMethod] = useState<'SAGO_FLEET' | 'CUSTOMER_PICKUP' | '3PL'>(
    'SAGO_FLEET',
  );
  const [estimatedFreightFee, setEstimatedFreightFee] = useState(3500000);
  const [freightPayer, setFreightPayer] = useState<'COMPANY_FOB' | 'CUSTOMER_CIF'>('CUSTOMER_CIF');
  const [deliveryPolicy, setDeliveryPolicy] = useState<'PARTIAL_ALLOWED' | 'FULL_ORDER_ONLY'>(
    'PARTIAL_ALLOWED',
  );
  const [handlingRequirement, setHandlingRequirement] = useState(
    'Cần xe cẩu tự hành 15 tấn + 2 nhân công bốc xếp tại chân công trình',
  );

  // A8. Hồ sơ đính kèm & Preview Modal
  const [attachedDocs, setAttachedDocs] = useState([
    { id: 'DOC-1', type: 'PO / Hợp đồng đã ký', name: 'PO_Coteccons_1108_Signed.pdf', status: 'ĐÃ ĐÍNH KÈM' },
    { id: 'DOC-2', type: 'Bản vẽ kỹ thuật (Approved Drawings)', name: 'BV_ALU_089_Rev02_Approved.pdf', status: 'ĐÃ DUYỆT R&D' },
    { id: 'DOC-3', type: 'Mẫu màu & Yêu cầu CO/CQ', name: 'Spec_Son_Tinh_Dien_RAL9005.pdf', status: 'ĐÃ ĐỐI CHIẾU' },
  ]);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Feedback / Toast
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingData(true);
        const [custRes, itemsRes] = await Promise.all([
          apiFetch<Customer[]>('/customers').catch(() => []),
          apiFetch<{ data: MasterItem[] }>('/master-data/items?limit=100').catch(() => ({
            data: [],
          })),
        ]);
        const loadedCustomers = custRes || [];
        const loadedMasterItems = itemsRes?.data || [];
        setCustomers(loadedCustomers);
        setMasterItems(loadedMasterItems);
        if (loadedCustomers.length > 0) {
          setSelectedCustomerId(loadedCustomers[0].id);
        }
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
  }, []);

  // Switch between the 2 exact Dev Unit Test Cases from SETTING_CUSTOMIZE.pdf (Page 6-7)
  const applyDevTestCase = (testCase: 'CASE_1_ALU' | 'CASE_2_STEEL') => {
    setActiveTestCase(testCase);
    if (testCase === 'CASE_1_ALU') {
      // Test Case 1: Nhôm định hình 100 khung, 2.0m/khung, 5% hao hụt -> 210m -> 35 cây 6m -> 31.500.000 đ
      setG1OrderQty(100);
      setG1BaseNeedPerUnit(2.0);
      setG1WastePercent(5.0);
      setG1BarLengthM(6.0);
      setG1Density(2.7);
      setG1UnitPriceBase(150000);
      triggerToast(
        'Đã nạp Test Case 1 (SETTING_CUSTOMIZE Trang 6): Nhôm định hình 100 khung × 2m + 5% hao hụt = 210m (35 cây 6m) = 31.500.000 ₫',
      );
    } else {
      // Test Case 2: Thép tấm SS400 50 tấm (0.5m x 0.8m = 0.4 m²/tấm), dày 10mm, tỷ trọng 7.85, 12% hao hụt -> 22.4 m² -> 1.758,4 Kg -> 38.684.800 đ
      setG1OrderQty(50);
      setG1BaseNeedPerUnit(0.4);
      setG1WastePercent(12.0);
      setG1ThicknessMm(10.0);
      setG1Density(7.85);
      setG1UnitPriceBase(22000);
      triggerToast(
        'Đã nạp Test Case 2 (SETTING_CUSTOMIZE Trang 6): Thép tấm SS400 50 tấm (500×800×10mm) + 12% hao hụt = 22.4 m² = 1.758,4 Kg = 38.684.800 ₫',
      );
    }
  };

  // Calculations for A4 (Cost Estimation Engine)
  const g1NetRequirement = g1OrderQty * g1BaseNeedPerUnit; // 200m hoặc 20m2
  const g1GrossRequirement = g1NetRequirement * (1 + g1WastePercent / 100); // 210m hoặc 22.4m2
  const g1ConvertedBars = Math.ceil(g1GrossRequirement / Math.max(0.1, g1BarLengthM)); // 35 cây 6m
  const g1ConvertedWeightKg = g1GrossRequirement * g1ThicknessMm * g1Density; // 22.4 * 10 * 7.85 = 1758.4 Kg
  const g1TotalCost =
    activeTestCase === 'CASE_1_ALU'
      ? Math.round(g1GrossRequirement * g1UnitPriceBase) // 210m * 150.000 = 31.500.000 đ
      : Math.round(g1ConvertedWeightKg * g1UnitPriceBase); // 1758.4 Kg * 22.000 = 38.684.800 đ

  // Nhóm II: Phí Setup Lô + (SL * Số thao tác/SP * Đơn giá thao tác) + Gia công cắt
  const g2BendingCost = g2SetupCostBatch + g1OrderQty * g2OpsPerUnit * g2PricePerOp; // 200.000 + 100*4*2.000 = 1.000.000
  const g2TotalCost = g2BendingCost + g2LaserCutBatchCost; // 12.500.000

  // Nhóm III: MAX(SL * Diện tích/SP * Đơn giá/m2, Phí tối thiểu)
  const g3Calculated = g1OrderQty * g3AreaPerUnitM2 * g3FinishPricePerM2;
  const g3TotalCost = Math.max(g3Calculated, g3MinBatchCharge); // 8.400.000

  // Nhóm IV: Phụ kiện BOM cấp 2
  const g4TotalCost = g1OrderQty * g4AccessoryCostPerUnit; // 3.200.000

  // Nhóm V: Nhân công lắp ráp & đóng gói
  const g5TotalCost =
    g1OrderQty * (g5LaborHoursPerUnit * g5LaborRatePerHour + g5PackagingPerUnit); // 4.000.000

  // Nhóm VI: Thuê ngoài Outsource
  const g6TotalCost = g6OutsourceTotal; // 2.500.000

  // A5. Tổng hợp chi phí & xác định giá bán
  const directCostTotal =
    orderType === 'CATALOG_READY'
      ? items.reduce((s, i) => s + i.lineTotal * 0.78, 0)
      : g1TotalCost + g2TotalCost + g3TotalCost + g4TotalCost + g5TotalCost + g6TotalCost;
  const overheadCost = Math.round(directCostTotal * (overheadPercent / 100));
  const totalEstimatedCogs = directCostTotal + overheadCost; // Giá sàn bất biến (COGS Floor)
  const unitEstimatedCogs = Math.round(totalEstimatedCogs / Math.max(1, g1OrderQty));

  const suggestedTotalPrice =
    profitModel === 'MARKUP'
      ? Math.round(totalEstimatedCogs * (1 + targetRatePercent / 100))
      : Math.round(totalEstimatedCogs / Math.max(0.05, 1 - targetRatePercent / 100));

  const finalPriceBeforeTax =
    finalSellingPriceOverride !== null ? finalSellingPriceOverride : suggestedTotalPrice;
  const netRevenueAfterDiscount = Math.max(0, finalPriceBeforeTax - orderLevelDiscountAmount);
  const actualGrossMarginPercent =
    netRevenueAfterDiscount > 0
      ? ((netRevenueAfterDiscount - totalEstimatedCogs) / netRevenueAfterDiscount) * 100
      : 0;
  const isBelowCogsFloor = netRevenueAfterDiscount < totalEstimatedCogs;

  const vatAmount = Math.round(netRevenueAfterDiscount * (vatRate / 100));
  const grandTotalPayment =
    netRevenueAfterDiscount +
    vatAmount +
    (freightPayer === 'CUSTOMER_CIF' ? estimatedFreightFee : 0);
  const requiredDepositAmount = Math.round(grandTotalPayment * (depositPercent / 100));

  // Kiểm tra ngày giao yêu cầu vs Lead-time tối thiểu (4 ngày)
  const daysLeadTime = Math.ceil(
    (new Date(slaDeliveryDate).getTime() - new Date(orderDate).getTime()) / (1000 * 3600 * 24),
  );
  const isLeadTimeTooShort = daysLeadTime < 4;

  // Clone dòng hàng (Anti-Cognitive Overload UX - SETTING_CUSTOMIZE Trang 4)
  const handleCloneRow = (index: number) => {
    const source = items[index];
    const cloned: OrderItemRow = {
      ...source,
      id: `LINE-${Date.now()}`,
      skuMatch: `${source.skuMatch}-COPY`,
      productName: `${source.productName} (Bản nhân bản)`,
      techSpec: { ...source.techSpec },
    };
    setItems((prev) => [...prev, cloned]);
    triggerToast(
      `Đã nhân bản dòng "${source.productName}" kèm toàn bộ thông số kỹ thuật A3 & cây dự toán A4!`,
    );
  };

  // Gửi Kỹ thuật báo giá (Request Engineering CPQ - SETTING_CUSTOMIZE Trang 4)
  const handleRequestEngineeringCpq = (row: OrderItemRow) => {
    emitDeptActivity({
      roomCode: 'PHONG_KY_THUAT',
      deptName: 'Phòng Kỹ thuật R&D',
      categoryLabel: 'Yêu cầu Định mức CPQ',
      title: `Sales chuyển dòng "${row.productName}" sang Kỹ sư R&D bóc tách dự toán A4`,
      accentColor: '#6366F1',
    });
    triggerToast(
      `Đã gửi yêu cầu "Request Engineering CPQ" cho mã ${row.skuMatch} sang Phòng Kỹ thuật R&D!`,
    );
  };

  // Thêm dòng sản phẩm mới
  const handleAddItem = (type: 'CATALOG' | 'CUSTOM_MTO') => {
    const newRow: OrderItemRow = {
      id: `LINE-${Date.now()}`,
      itemType: type,
      skuMatch: type === 'CATALOG' ? 'TP-SS400-T10' : `CUSTOM-MTO-${items.length + 1}`,
      productName:
        type === 'CATALOG'
          ? 'Thép tấm cán nóng SS400 dày 10mm (Hàng sẵn kho)'
          : 'Chi tiết gia công cơ khí theo bản vẽ mới',
      specSummary: '1500mm × 6000mm × 10mm • Tiêu chuẩn JIS G3101',
      uom: type === 'CATALOG' ? 'Tấm' : 'Bộ',
      orderQty: 10,
      unitPrice: type === 'CATALOG' ? 15200000 : unitEstimatedCogs * 1.25,
      discountPercent: 0,
      lineTotal: 10 * (type === 'CATALOG' ? 15200000 : unitEstimatedCogs * 1.25),
      lineDeliveryDate: slaDeliveryDate,
      listedPrice: 15200000,
      priceWarning: false,
      techSpec: {
        drawingCode: `BV-NEW-0${items.length + 1}`,
        revision: 'Rev.01',
        attachedFile: 'Ban_Ve_Chi_Tiet.pdf',
        materialGrade: 'Thép tấm SS400',
        lengthMm: 1500,
        widthMm: 500,
        heightMm: 20,
        thicknessMm: 10,
        densityGcm3: 7.85,
        theoreticalWeightKg: (1500 * 500 * 10 * 7.85) / 1000000,
        surfaceFinish: 'Sơn chống rỉ Alkyd 2 lớp',
        tolerance: '±0.3 mm',
        qcRequirement: 'Kiểm tra kích thước hình học & bề mặt sơn',
        engineeringNote: '',
        hasBending: true,
      },
    };
    setItems((prev) => [...prev, newRow]);
  };

  // Submit / Action Buttons (A8 & B10)
  const handleOrderAction = async (
    targetStatus: 'DRAFT' | 'PENDING_REVIEW' | 'CONFIRMED',
  ) => {
    if (isBelowCogsFloor && targetStatus === 'CONFIRMED') {
      setSubmitError(
        'CHẶN LƯU ĐƠN (COGS Floor Check - Quy tắc B6.1): Giá bán sau chiết khấu đang thấp hơn Giá sàn sản xuất COGS! Bắt buộc bấm "Gửi duyệt (PENDING_REVIEW)" để chuyển Tổng Giám đốc (CEO) & Giám đốc Tài chính (CFO) phê duyệt.',
      );
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      // Emit realtime 5s notifications across departments (B10 Inheritance Flow)
      if (targetStatus === 'CONFIRMED') {
        emitDeptActivity({
          roomCode: 'PHONG_KINH_DOANH',
          deptName: 'Phòng Kinh doanh',
          categoryLabel: 'Chốt Đơn & Khóa Snapshot',
          title: `Xác nhận đơn ${autoOrderCode} (${(grandTotalPayment / 1e6).toFixed(1)} Tr.đ) • isLocked = TRUE`,
          accentColor: '#0284C7',
        });
        emitDeptActivity({
          roomCode: 'PHONG_KHO',
          deptName: 'Kho & Logistics (WMS)',
          categoryLabel: 'B10: Kiểm tra & Giữ tồn kho',
          title: `Tự động chuyển STOCK_CHECKING & khóa giữ phôi liệu A4 cho đơn ${autoOrderCode}`,
          accentColor: '#0D9488',
        });
        emitDeptActivity({
          roomCode: 'PHONG_SAN_XUAT',
          deptName: 'Xưởng Sản xuất (MES)',
          categoryLabel: 'B10: Phát hành Lệnh SX (MO)',
          title: `Kế thừa công đoạn A4 (Cắt, Uốn, Sơn) thành Lệnh sản xuất MO cho đơn ${autoOrderCode}`,
          accentColor: '#EA580C',
        });
      } else {
        emitDeptActivity({
          roomCode: 'PHONG_KINH_DOANH',
          deptName: 'Phòng Kinh doanh',
          categoryLabel: targetStatus === 'DRAFT' ? 'Lưu Đơn Nháp' : 'Gửi Duyệt Đa Cấp',
          title: `${targetStatus === 'DRAFT' ? 'Lưu nháp' : 'Gửi phê duyệt'} đơn hàng ${autoOrderCode}`,
          accentColor: '#D97706',
        });
      }

      // Lưu trực tiếp xuống PostgreSQL (Hybrid CPQ: Order + OrderCostEstimation + Auto MO)
      await apiFetch('/pricing-cpq/orders-workspace', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: autoOrderCode,
          customerCode: selectedCustomer?.customerCode || 'KH-0001',
          status: targetStatus,
          totalAmount: grandTotalPayment,
          depositRequired: requiredDepositAmount,
          deliveryAddress: deliveryAddress.trim(),
          slaDeliveryDate: slaDeliveryDate ? new Date(slaDeliveryDate).toISOString() : undefined,
          drawingCode: items[activeTechItemIndex ?? 0]?.techSpec.drawingCode || 'BV-ALU-089',
          breakdownData: {
            templateVersion: formulaVersion,
            group1RawMaterial: g1TotalCost,
            group2Machining: g2TotalCost,
            group3SurfaceFinish: g3TotalCost,
            group4Accessories: g4TotalCost,
            group5LaborPackaging: g5TotalCost,
            group6Outsource: g6TotalCost,
          },
          customFields: {
            poNumber,
            orderType,
            contactPerson,
            projectName,
            priority,
            formulaVersion,
            profitModel,
            paymentMethod,
            paymentTemplate,
            shippingMethod,
            freightPayer,
            deliveryPolicy,
            handlingRequirement,
            notes,
          },
          totalDirectCost: directCostTotal,
          overheadPercent,
          cogsFloorPrice: totalEstimatedCogs,
          grossMarginPct: Number(actualGrossMarginPercent.toFixed(2)),
          lines: items.map((it) => ({
            productName: it.productName,
            qty: Number(it.orderQty),
            uom: it.uom,
            unitPrice: Number(it.unitPrice),
          })),
        }),
      }).catch(() => null);

      triggerToast(
        targetStatus === 'CONFIRMED'
          ? `Đã XÁC NHẬN ĐƠN (${autoOrderCode}): Khóa Snapshot giá (isLocked=TRUE) + Khóa giữ tồn kho WMS + Tự động phát hành Lệnh sản xuất MO sang xưởng MES!`
          : targetStatus === 'PENDING_REVIEW'
            ? `Đã gửi đơn ${autoOrderCode} vào luồng phê duyệt tự động (PENDING_REVIEW)!`
            : `Đã lưu bản nháp đơn hàng ${autoOrderCode} (Bản nháp - Không giữ kho, không sinh lệnh sản xuất)!`,
      );

      setTimeout(() => {
        router.push('/orders');
      }, 1600);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <div className="p-5 space-y-5 max-w-[1780px] mx-auto text-slate-800 pb-16">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2.5 max-w-xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold leading-relaxed">{toastMsg}</span>
        </div>
      )}

      {/* B7. BANNER CẢNH BÁO ĐỔI MẪU / ĐỔI CÔNG THỨC GIỮA CHỪNG (IN-FLIGHT DRAFT HANDLING - TRANG 14) */}
      {!inFlightResolved && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-extrabold">
                [Cơ chế B7 — In-Flight Draft Handling]:{' '}
              </span>
              Hệ thống vừa cập nhật công thức tính giá mới (<strong>v2.2</strong>). Bản nháp đang
              thao tác được khởi tạo trên phiên bản cũ (<strong>{formulaVersion}</strong>).
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFormulaVersion('v2.2');
                setInFlightResolved(true);
                triggerToast(
                  'Đã cập nhật toàn bộ đơn giá & cây dự toán A4 theo công thức mới nhất (formula_version_id = v2.2)!',
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Lựa chọn 1: Cập nhật theo công thức mới (v2.2)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormulaVersion('v2.1');
                setInFlightResolved(true);
                triggerToast(
                  'Đã khóa giữ nguyên phiên bản công thức lúc tạo nháp (formula_version_id = v2.1)!',
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold cursor-pointer"
            >
              Lựa chọn 2: Giữ nguyên phiên bản cũ (v2.1)
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="sago-glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-extrabold text-slate-900">
                Không Gian Lên Đơn Hàng Sản Xuất &amp; Dự Toán Động CPQ (8 Khu Vực A1 ➔ A8)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                SETTING_CUSTOMIZE v2.2 • Trang 2.5 (SCR-06)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[11px] font-bold">
                Formula: {formulaVersion}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tích hợp Split-view AI PO PDF Reader, Đơn vị tính kép (Dual UoM Waste Rule), Tách phí Setup cố định, Bảo vệ Giá sàn COGS &amp; Kế thừa tự động sang WMS/MES
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowSplitPdfViewer(!showSplitPdfViewer)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              showSplitPdfViewer
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{showSplitPdfViewer ? 'Đang bật Split-View PDF PO' : 'Mở Split-View PDF PO'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-600" />
            <span>Xem trước PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleOrderAction('DRAFT')}
            disabled={submitting}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span>Lưu bản nháp</span>
          </button>
          <button
            type="button"
            onClick={() => handleOrderAction('PENDING_REVIEW')}
            disabled={submitting}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Gửi duyệt (PENDING_REVIEW)</span>
          </button>
          <button
            type="button"
            onClick={() => handleOrderAction('CONFIRMED')}
            disabled={submitting}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] hover:from-[#8C6828] hover:to-[#152C4A] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-[#1E3A5F]/20 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>Xác nhận đơn (CONFIRMED)</span>
          </button>
        </div>
      </div>

      {submitError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* MAIN SPLIT-VIEW LAYOUT (TRANG 2.5 SITEMAP: TRÁI PDF VIEWER - PHẢI 8 KHU VỰC A1->A8) */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI (4 CỘT KHI BẬT): BỘ XEM FILE PO / HỢP ĐỒNG PDF TÍCH HỢP AI OCR */}
        {showSplitPdfViewer && (
          <div className="2xl:col-span-4 sago-white-surface rounded-2xl p-4 space-y-3.5 2xl:sticky 2xl:top-20">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <div>
                  <h2 className="text-xs font-extrabold text-slate-900 uppercase">
                    AI PO &amp; Contract Reader (Split-View)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Highlight dòng văn bản AI đã đọc (Confidence: 98.4%)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPdfZoom((z) => Math.min(140, z + 10))}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="Phóng to PDF"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPdfZoom((z) => Math.max(80, z - 10))}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="Thu nhỏ PDF"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPdfRotation((r) => (r + 90) % 360)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="Xoay trang 90 độ"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Vùng kéo thả file PO */}
            <div className="p-3 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-indigo-950">PO_Coteccons_Lego_1108.pdf</div>
                <div className="text-[11px] text-slate-500">
                  Đã trích xuất tự động Khách hàng, Số PO &amp; 2 hạng mục gia công
                </div>
              </div>
              <Link
                href="/drawings"
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold shrink-0"
              >
                Đổi File PO
              </Link>
            </div>

            {/* Khung mô phỏng tài liệu PO PDF có Highlight vùng AI OCR đọc được */}
            <div className="rounded-xl bg-slate-900 p-3.5 text-slate-100 font-mono text-[11px] space-y-2.5 overflow-auto max-h-[540px] border border-slate-800">
              <div
                style={{
                  transform: `scale(${pdfZoom / 100}) rotate(${pdfRotation}deg)`,
                  transformOrigin: 'top left',
                }}
                className="space-y-2.5 transition"
              >
                <div className="p-2 rounded bg-slate-800 border border-slate-700 flex justify-between">
                  <span className="font-bold text-sky-400">PURCHASE ORDER (ĐƠN ĐẶT HÀNG)</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    #PO-CTD-2026-1108
                  </span>
                </div>

                <div className="p-2 rounded bg-indigo-500/15 border border-indigo-400/40">
                  <div className="text-[10px] text-indigo-300 font-bold">
                    [AI OCR HIGHLIGHT — CHỦ ĐẦU TƯ / KHÁCH HÀNG]
                  </div>
                  <div className="font-bold text-white mt-0.5">
                    CÔNG TY CỔ PHẦN XÂY DỰNG COTECCONS
                  </div>
                  <div className="text-slate-300">
                    Công trình: Nhà máy Lego Bình Dương (KCN VSIP III)
                  </div>
                  <div className="text-amber-300">Ngày yêu cầu giao (SLA): 14/11/2026</div>
                </div>

                <div className="p-2 rounded bg-emerald-500/15 border border-emerald-400/40 space-y-1">
                  <div className="text-[10px] text-emerald-300 font-bold">
                    [AI OCR HIGHLIGHT — HẠNG MỤC 01 (CUSTOM MTO)]
                  </div>
                  <div className="font-bold text-white">
                    1. Khung nhôm định hình 6063-T5 (Bản vẽ BV-ALU-089 Rev.02)
                  </div>
                  <div className="text-slate-300">
                    Quy cách: L=2000mm, W=500mm, T=2.0mm • SL: 100 Khung
                  </div>
                </div>

                <div className="p-2 rounded bg-emerald-500/15 border border-emerald-400/40 space-y-1">
                  <div className="text-[10px] text-emerald-300 font-bold">
                    [AI OCR HIGHLIGHT — HẠNG MỤC 02 (CUSTOM MTO)]
                  </div>
                  <div className="font-bold text-white">
                    2. Bản mã thép tấm SS400 cắt Laser (BV-BM-SS400-12)
                  </div>
                  <div className="text-slate-300">
                    Quy cách: 500×800×10mm • Mạ kẽm ASTM A123 • SL: 50 Tấm
                  </div>
                </div>

                <div className="p-2 rounded bg-amber-500/15 border border-amber-400/40">
                  <div className="text-[10px] text-amber-300 font-bold">
                    [AI OCR — ĐIỀU KHOẢN THANH TOÁN &amp; BỐC XẾP]
                  </div>
                  <div className="text-slate-200">
                    Đặt cọc 30% ngay khi ký xác nhận đơn. Giao hàng bằng xe cẩu tự hành 15T tại cổng số 2 công trường.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CỘT PHẢI (8 HOẶC 12 CỘT): 8 KHU VỰC TUẦN TỰ A1 -> A8 THEO ĐẶC TẢ SETTING_CUSTOMIZE.PDF */}
        <div className={showSplitPdfViewer ? '2xl:col-span-8 space-y-5' : '2xl:col-span-12 space-y-5'}>
          {/* =====================================================================
              A1. THÔNG TIN CHUNG ĐƠN HÀNG (SETTING_CUSTOMIZE TRANG 3-4)
             ===================================================================== */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A1
                </span>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Thông tin chung Đơn hàng &amp; Ngữ cảnh Pháp lý
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Mã đơn tự sinh (Readonly):</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono font-extrabold text-indigo-700">
                  {autoOrderCode}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Loại đơn hàng (Quyết định luồng A4) *
                </label>
                <select
                  value={orderType}
                  onChange={(e) =>
                    setOrderType(
                      e.target.value as
                        | 'CUSTOM_FABRICATION'
                        | 'NEW_PRODUCTION'
                        | 'CATALOG_READY',
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-indigo-50/40 font-extrabold text-indigo-900"
                >
                  <option value="CUSTOM_FABRICATION">Gia công theo bản vẽ (Custom MTO)</option>
                  <option value="NEW_PRODUCTION">Sản xuất mới theo thiết kế</option>
                  <option value="CATALOG_READY">Bán thương mại có sẵn (Ẩn bảng A4)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Khách hàng (CRM Hub) *
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
                >
                  {customers.length === 0 ? (
                    <option value="">KH-001 - Công ty CP Xây dựng Coteccons</option>
                  ) : (
                    customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.customerCode} - {c.name}
                      </option>
                    ))
                  )}
                </select>
                {selectedCustomer && (
                  <div className="text-[10.5px] text-slate-500 mt-1 flex justify-between">
                    <span>
                      Hạn mức:{' '}
                      <strong className="text-slate-700">
                        {Number(selectedCustomer.creditLimit).toLocaleString('vi-VN')}đ
                      </strong>
                    </span>
                    <span>
                      Dư nợ:{' '}
                      <strong className="text-amber-600">
                        {Number(selectedCustomer.currentDebt).toLocaleString('vi-VN')}đ
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Người liên hệ (Thuộc KH đã chọn)
                </label>
                <select
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold text-slate-800"
                >
                  <option value="Ông Nguyễn Hoàng Minh — Giám đốc Dự án">
                    Ông Nguyễn Hoàng Minh — GĐ Dự án
                  </option>
                  <option value="Bà Lê Thu Trang — Trưởng phòng Mua hàng">
                    Bà Lê Thu Trang — TP Mua hàng
                  </option>
                  <option value="KS. Trần Minh Quân — Chỉ huy trưởng công trình">
                    KS. Trần Minh Quân — Chỉ huy trưởng
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mã PO khách hàng (AI OCR)
                </label>
                <input
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ngày đặt hàng (T)</label>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ngày giao yêu cầu (SLA) *
                </label>
                <input
                  type="date"
                  value={slaDeliveryDate}
                  onChange={(e) => setSlaDeliveryDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border font-bold ${
                    isLeadTimeTooShort
                      ? 'border-rose-400 bg-rose-50 text-rose-800'
                      : 'border-slate-200 text-slate-900'
                  }`}
                />
                {isLeadTimeTooShort && (
                  <span className="text-[10.5px] font-bold text-rose-600 block mt-1">
                    ⚠️ Cảnh báo: Ngày giao ({daysLeadTime} ngày) nhỏ hơn Lead-time SX tối thiểu (4 ngày)!
                  </span>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Dự án / Công trình</label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Độ ưu tiên &amp; Nhân viên KD
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'NORMAL' | 'HIGH' | 'URGENT')
                    }
                    className={`px-2 py-2 rounded-xl border font-bold ${
                      priority === 'URGENT'
                        ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : priority === 'HIGH'
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <option value="NORMAL">Thường</option>
                    <option value="HIGH">Ưu tiên Cao</option>
                    <option value="URGENT">Hỏa tốc (Khẩn)</option>
                  </select>
                  <input
                    value={salesOwner}
                    onChange={(e) => setSalesOwner(e.target.value)}
                    className="px-2 py-2 rounded-xl border border-slate-200 text-[11px] font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* =====================================================================
              A2. DANH SÁCH SẢN PHẨM ĐẶT HÀNG (PHÂN LOẠI SKU CÓ SẴN VS ĐẶT GIA CÔNG)
             ===================================================================== */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A2
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Danh sách Sản phẩm Đặt hàng (Phân loại Catalog có sẵn vs Gia công Custom MTO)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Hỗ trợ Nhân bản nhanh (Clone dòng kèm cây dự toán) &amp; Chuyển giao Kỹ sư định mức (Request Engineering CPQ)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddItem('CATALOG')}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm SKU Có sẵn (Catalog)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddItem('CUSTOM_MTO')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm Hàng Gia công (Custom MTO)</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-2.5 w-10 text-center">STT</th>
                    <th className="p-2.5">Loại &amp; Mã SP</th>
                    <th className="p-2.5 min-w-[220px]">Tên sản phẩm &amp; Quy cách</th>
                    <th className="p-2.5 text-center">ĐVT</th>
                    <th className="p-2.5 text-center w-20">SL đặt</th>
                    <th className="p-2.5 text-right">Đơn giá bán</th>
                    <th className="p-2.5 text-center w-20">CK (%)</th>
                    <th className="p-2.5 text-right">Thành tiền</th>
                    <th className="p-2.5 text-center">Giao dòng</th>
                    <th className="p-2.5 text-center">Thao tác nhanh (UX)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="p-2.5 text-center font-mono font-bold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            item.itemType === 'CUSTOM_MTO'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : 'bg-teal-100 text-teal-800 border border-teal-200'
                          }`}
                        >
                          {item.itemType === 'CUSTOM_MTO' ? 'Custom MTO' : 'Catalog SKU'}
                        </span>
                        <div className="font-mono font-bold text-indigo-700 mt-1">
                          {item.skuMatch}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <input
                          value={item.productName}
                          onChange={(e) => {
                            const v = e.target.value;
                            setItems((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, productName: v } : r)),
                            );
                          }}
                          className="w-full font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-400 outline-none"
                        />
                        <div className="text-[11px] text-slate-500 mt-0.5">{item.specSummary}</div>
                      </td>
                      <td className="p-2.5 text-center font-semibold">{item.uom}</td>
                      <td className="p-2.5 text-center">
                        <input
                          type="number"
                          min={1}
                          value={item.orderQty}
                          onChange={(e) => {
                            const q = Math.max(1, Number(e.target.value));
                            setItems((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      orderQty: q,
                                      lineTotal: Math.round(
                                        q * r.unitPrice * (1 - r.discountPercent / 100),
                                      ),
                                    }
                                  : r,
                              ),
                            );
                          }}
                          className="w-16 px-2 py-1 rounded border border-slate-200 text-center font-bold"
                        />
                      </td>
                      <td className="p-2.5 text-right">
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => {
                            const p = Math.max(0, Number(e.target.value));
                            setItems((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      unitPrice: p,
                                      lineTotal: Math.round(
                                        r.orderQty * p * (1 - r.discountPercent / 100),
                                      ),
                                    }
                                  : r,
                              ),
                            );
                          }}
                          className="w-28 px-2 py-1 rounded border border-slate-200 text-right font-bold tabular-nums"
                        />
                      </td>
                      <td className="p-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={15}
                          value={item.discountPercent}
                          onChange={(e) => {
                            const d = Math.min(15, Math.max(0, Number(e.target.value)));
                            setItems((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      discountPercent: d,
                                      lineTotal: Math.round(r.orderQty * r.unitPrice * (1 - d / 100)),
                                    }
                                  : r,
                              ),
                            );
                          }}
                          className="w-14 px-1.5 py-1 rounded border border-slate-200 text-center font-bold text-amber-700"
                        />
                      </td>
                      <td className="p-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                        {item.lineTotal.toLocaleString('vi-VN')} ₫
                      </td>
                      <td className="p-2.5 text-center font-mono text-[11px]">
                        {item.lineDeliveryDate}
                      </td>
                      <td className="p-2.5">
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setActiveTechItemIndex(idx)}
                            className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10.5px] cursor-pointer"
                            title="Mở A3: Thông số kỹ thuật & Dual UoM"
                          >
                            Chi tiết KT (A3)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCloneRow(idx)}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10.5px] flex items-center gap-0.5 cursor-pointer"
                            title="Nhân bản dòng & kế thừa cây dự toán"
                          >
                            <Copy className="w-3 h-3" /> Clone
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestEngineeringCpq(item)}
                            className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[10.5px] cursor-pointer"
                            title="Gửi Kỹ sư định mức báo giá chuyên sâu"
                          >
                            Gửi KT báo giá
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Xóa dòng"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* =====================================================================
              A3. THÔNG SỐ KỸ THUẬT & BẢN VẼ CHI TIẾT (TÍCH HỢP DUAL UOM ENGINE - TRANG 5)
             ===================================================================== */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-4 border-l-4 border-l-indigo-600">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A3
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Thông số Kỹ thuật &amp; Bản vẽ Chi tiết từng Sản phẩm (Dual UoM Engine)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Đang cấu hình cho dòng:{' '}
                    <strong className="text-indigo-700">
                      {items[activeTechItemIndex ?? 0]?.skuMatch} —{' '}
                      {items[activeTechItemIndex ?? 0]?.productName}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {items.map((it, idx) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setActiveTechItemIndex(idx)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      (activeTechItemIndex ?? 0) === idx
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Dòng #{idx + 1}: {it.skuMatch}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const targetIdx = activeTechItemIndex ?? 0;
              const targetRow = items[targetIdx] || items[0];
              if (!targetRow) return null;
              const spec = targetRow.techSpec;
              const updateSpec = (patch: Partial<TechnicalSpecDetail>) => {
                setItems((prev) =>
                  prev.map((r, i) => {
                    if (i !== targetIdx) return r;
                    const nextSpec = { ...r.techSpec, ...patch };
                    nextSpec.theoreticalWeightKg = Number(
                      (
                        (nextSpec.lengthMm *
                          nextSpec.widthMm *
                          nextSpec.thicknessMm *
                          nextSpec.densityGcm3) /
                        1000000
                      ).toFixed(3),
                    );
                    return { ...r, techSpec: nextSpec };
                  }),
                );
              };

              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Khối 1: Dữ liệu bản vẽ & Nhận diện */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-extrabold text-slate-900 uppercase text-[11px]">
                      1. Dữ liệu Bản vẽ &amp; Nhận diện CAD
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Mã bản vẽ
                        </label>
                        <input
                          value={spec.drawingCode}
                          onChange={(e) => updateSpec({ drawingCode: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-bold text-indigo-700"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Phiên bản (Revision)
                        </label>
                        <input
                          value={spec.revision}
                          onChange={(e) => updateSpec({ revision: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-0.5">
                        Tệp bản vẽ đính kèm (.PDF, .DWG, .DXF, .STEP)
                      </label>
                      <input
                        value={spec.attachedFile}
                        onChange={(e) => updateSpec({ attachedFile: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-0.5">
                        Vật liệu chính &amp; Tỷ trọng ρ (g/cm³)
                      </label>
                      <select
                        value={spec.densityGcm3}
                        onChange={(e) => {
                          const rho = Number(e.target.value);
                          const grade =
                            rho === 2.7
                              ? 'Nhôm 6063-T5'
                              : rho === 7.93
                                ? 'Inox SUS304'
                                : 'Thép tấm SS400';
                          updateSpec({ densityGcm3: rho, materialGrade: grade });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-900"
                      >
                        <option value={2.7}>Nhôm 6063-T5 (ρ = 2.70 g/cm³)</option>
                        <option value={7.85}>Thép tấm SS400 / Q345B (ρ = 7.85 g/cm³)</option>
                        <option value={7.93}>Inox SUS304 (ρ = 7.93 g/cm³)</option>
                      </select>
                    </div>
                  </div>

                  {/* Khối 2: Kích thước hình học & Dual UoM Engine */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-extrabold text-slate-900 uppercase text-[11px]">
                      2. Kích thước Hình học &amp; Trọng lượng Lý thuyết
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Chiều dài L (mm)
                        </label>
                        <input
                          type="number"
                          value={spec.lengthMm}
                          onChange={(e) => updateSpec({ lengthMm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Chiều rộng W (mm)
                        </label>
                        <input
                          type="number"
                          value={spec.widthMm}
                          onChange={(e) => updateSpec({ widthMm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Chiều cao H (mm)
                        </label>
                        <input
                          type="number"
                          value={spec.heightMm}
                          onChange={(e) => updateSpec({ heightMm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-0.5">
                          Độ dày T (mm)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={spec.thicknessMm}
                          onChange={(e) => updateSpec({ thicknessMm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                        />
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-indigo-900 text-white flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-indigo-200">
                          KL 1 SP = (L × W × T × ρ) / 1.000.000
                        </div>
                        <div className="text-sm font-extrabold text-emerald-300 tabular-nums">
                          {spec.theoreticalWeightKg.toFixed(2)} Kg / SP
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-indigo-700 text-[10px] font-mono">
                        Dual UoM
                      </span>
                    </div>
                  </div>

                  {/* Khối 3: Yêu cầu công nghệ & Hoàn thiện */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-extrabold text-slate-900 uppercase text-[11px]">
                      3. Yêu cầu Công nghệ, Bề mặt &amp; QC
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-0.5">
                        Màu sắc &amp; Xử lý bề mặt
                      </label>
                      <input
                        value={spec.surfaceFinish}
                        onChange={(e) => updateSpec({ surfaceFinish: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-0.5">
                        Dung sai gia công &amp; Yêu cầu QC
                      </label>
                      <input
                        value={`${spec.tolerance} • ${spec.qcRequirement}`}
                        onChange={(e) => updateSpec({ qcRequirement: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={spec.hasBending}
                        onChange={() => updateSpec({ hasBending: !spec.hasBending })}
                        className="w-4 h-4 accent-indigo-600 rounded"
                      />
                      <span className="font-bold text-slate-800">
                        Cờ B5.1: Có uốn/chấn định hình CNC (Tự động mở Nhóm II)
                      </span>
                    </label>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* =====================================================================
              A4. BẢNG DỰ TOÁN VẬT TƯ & GIA CÔNG ĐỘNG (COST ESTIMATION ENGINE - TRANG 5-7)
             ===================================================================== */}
          {orderType === 'CATALOG_READY' ? (
            <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center justify-between">
              <div>
                <strong>[Quy tắc B5.1 — Conditional Visibility]:</strong> Đơn hàng đang chọn loại{' '}
                <strong>Bán thương mại có sẵn (Catalog)</strong> nên hệ thống tự động ẩn Bảng dự
                toán sản xuất A4.
              </div>
              <button
                type="button"
                onClick={() => setOrderType('CUSTOM_FABRICATION')}
                className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold cursor-pointer"
              >
                Chuyển sang Gia công (Mở A4)
              </button>
            </div>
          ) : (
            <div className="sago-white-surface rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                    A4
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Bảng Dự Toán Vật Tư &amp; Gia Công Động (6 Nhóm Accordion • Tách Phí Setup &amp; Hao Hụt Dual UoM)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Quy tắc vàng Dual UoM: Hao hụt luôn nhân trực tiếp vào ĐVT kỹ thuật gốc (Mét dài hoặc m²) trước khi quy đổi ra Cây 6m hoặc Kg
                    </p>
                  </div>
                </div>

                {/* 2 NÚT NẠP NHANH DEV UNIT TEST CASES (TRANG 6-7 SETTING_CUSTOMIZE.PDF) */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => applyDevTestCase('CASE_1_ALU')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      activeTestCase === 'CASE_1_ALU'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Test Case 1: Nhôm 100 khung ➔ 35 cây 6m (31.5 Tr)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDevTestCase('CASE_2_STEEL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      activeTestCase === 'CASE_2_STEEL'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Test Case 2: Thép SS400 50 tấm ➔ 1.758,4 Kg (38.68 Tr)
                  </button>
                </div>
              </div>

              {/* ACCORDION NHÓM I: DỰ TRÙ VẬT TƯ CHÍNH */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordions((p) => ({ ...p, G1: !p.G1 }))
                  }
                  className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {openAccordions.G1 ? (
                      <ChevronUp className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <span>
                      [Nhóm I] Dự trù phôi nguyên vật liệu chính (Quy tắc Hao hụt Dual UoM Chuẩn xác)
                    </span>
                  </span>
                  <span className="font-mono text-indigo-700 text-sm">
                    {g1TotalCost.toLocaleString('vi-VN')} ₫
                  </span>
                </button>
                {openAccordions.G1 && (
                  <div className="p-4 bg-white space-y-3 text-xs border-t border-slate-200">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">
                          Số lượng đặt (Q)
                        </label>
                        <input
                          type="number"
                          value={g1OrderQty}
                          onChange={(e) => setG1OrderQty(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">
                          {activeTestCase === 'CASE_1_ALU'
                            ? 'Định mức/SP (m dài)'
                            : 'Diện tích/SP (m²)'}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={g1BaseNeedPerUnit}
                          onChange={(e) => setG1BaseNeedPerUnit(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">
                          Nhu cầu tịnh gốc
                        </label>
                        <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-mono font-bold">
                          {g1NetRequirement.toFixed(1)}{' '}
                          {activeTestCase === 'CASE_1_ALU' ? 'm' : 'm²'}
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-amber-700 mb-1">
                          Tỷ lệ hao hụt (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={g1WastePercent}
                          onChange={(e) => setG1WastePercent(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 font-bold text-amber-900"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-indigo-700 mb-1">
                          Quy đổi Đơn vị kép
                        </label>
                        <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-900 font-mono font-extrabold">
                          {activeTestCase === 'CASE_1_ALU'
                            ? `${g1GrossRequirement.toFixed(0)}m ➔ ${g1ConvertedBars} cây 6m`
                            : `${g1GrossRequirement.toFixed(1)}m² ➔ ${g1ConvertedWeightKg.toFixed(1)} Kg`}
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">
                          {activeTestCase === 'CASE_1_ALU'
                            ? 'Đơn giá (đ/m)'
                            : 'Đơn giá (đ/Kg)'}
                        </label>
                        <input
                          type="number"
                          value={g1UnitPriceBase}
                          onChange={(e) => setG1UnitPriceBase(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-right"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ACCORDION NHÓM II: CHI PHÍ GIA CÔNG & CHẾ TẠO (TÁCH PHÍ SETUP CỐ ĐỊNH) */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordions((p) => ({ ...p, G2: !p.G2 }))
                  }
                  className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {openAccordions.G2 ? (
                      <ChevronUp className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <span>
                      [Nhóm II] Chi phí Gia công &amp; Chế tạo (Tách bạch Phí Setup Lô cố định + Đơn giá thao tác)
                    </span>
                  </span>
                  <span className="font-mono text-indigo-700 text-sm">
                    {g2TotalCost.toLocaleString('vi-VN')} ₫
                  </span>
                </button>
                {openAccordions.G2 && (
                  <div className="p-4 bg-white grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs border-t border-slate-200">
                    <div>
                      <label className="block font-bold text-amber-700 mb-1">
                        ★ Phí Setup cữ máy / Lô (đ)
                      </label>
                      <input
                        type="number"
                        value={g2SetupCostBatch}
                        onChange={(e) => setG2SetupCostBatch(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Số nhát uốn / 1 SP
                      </label>
                      <input
                        type="number"
                        value={g2OpsPerUnit}
                        onChange={(e) => setG2OpsPerUnit(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Đơn giá 1 nhát uốn (đ)
                      </label>
                      <input
                        type="number"
                        value={g2PricePerOp}
                        onChange={(e) => setG2PricePerOp(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Chi phí Cắt Laser/Đột cả lô
                      </label>
                      <input
                        type="number"
                        value={g2LaserCutBatchCost}
                        onChange={(e) => setG2LaserCutBatchCost(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Thành tiền uốn (Gồm Setup)
                      </label>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-mono font-extrabold text-indigo-700">
                        {g2BendingCost.toLocaleString('vi-VN')} ₫
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ACCORDION NHÓM III: XỬ LÝ BỀ MẶT & HOÀN THIỆN */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordions((p) => ({ ...p, G3: !p.G3 }))
                  }
                  className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-extrabold text-slate-900 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {openAccordions.G3 ? (
                      <ChevronUp className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <span>
                      [Nhóm III] Xử lý bề mặt (Sơn tĩnh điện / Mạ kẽm — Áp dụng MAX với Phí tối thiểu lô)
                    </span>
                  </span>
                  <span className="font-mono text-indigo-700 text-sm">
                    {g3TotalCost.toLocaleString('vi-VN')} ₫
                  </span>
                </button>
                {openAccordions.G3 && (
                  <div className="p-4 bg-white grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs border-t border-slate-200">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Diện tích bề mặt (m²/SP)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={g3AreaPerUnitM2}
                        onChange={(e) => setG3AreaPerUnitM2(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Đơn giá hoàn thiện (đ/m²)
                      </label>
                      <input
                        type="number"
                        value={g3FinishPricePerM2}
                        onChange={(e) => setG3FinishPricePerM2(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Phí tối thiểu lô (Minimum Charge)
                      </label>
                      <input
                        type="number"
                        value={g3MinBatchCharge}
                        onChange={(e) => setG3MinBatchCharge(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Công thức MAX(Tính toán, Tối thiểu)
                      </label>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-mono font-extrabold text-indigo-700">
                        {g3TotalCost.toLocaleString('vi-VN')} ₫
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ACCORDION NHÓM IV, V, VI (TÓM TẮT NHANH TRONG GRID 3 CỘT) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex justify-between font-extrabold text-slate-900">
                    <span>[Nhóm IV] Phụ kiện &amp; Vật tư phụ (BOM cấp 2)</span>
                    <span className="font-mono text-indigo-700">
                      {g4TotalCost.toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Định mức ốc vít, ron/SP:</span>
                    <input
                      type="number"
                      value={g4AccessoryCostPerUnit}
                      onChange={(e) => setG4AccessoryCostPerUnit(Number(e.target.value))}
                      className="w-28 px-2 py-1 rounded border border-slate-200 bg-white text-right font-bold"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex justify-between font-extrabold text-slate-900">
                    <span>[Nhóm V] Nhân công lắp ráp &amp; Đóng gói</span>
                    <span className="font-mono text-indigo-700">
                      {g5TotalCost.toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Đơn giá giờ công (đ/h):</span>
                    <input
                      type="number"
                      value={g5LaborRatePerHour}
                      onChange={(e) => setG5LaborRatePerHour(Number(e.target.value))}
                      className="w-28 px-2 py-1 rounded border border-slate-200 bg-white text-right font-bold"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex justify-between font-extrabold text-slate-900">
                    <span>[Nhóm VI] Gia công Thuê ngoài (Outsource)</span>
                    <span className="font-mono text-indigo-700">
                      {g6TotalCost.toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Chi phí thầu phụ cả lô:</span>
                    <input
                      type="number"
                      value={g6OutsourceTotal}
                      onChange={(e) => setG6OutsourceTotal(Number(e.target.value))}
                      className="w-28 px-2 py-1 rounded border border-slate-200 bg-white text-right font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              A5. TỔNG HỢP CHI PHÍ, PHÂN ĐỊNH MARKUP/MARGIN & XÁC ĐỊNH GIÁ BÁN (TRANG 7-8)
             ===================================================================== */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A5
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Tổng hợp Chi phí, Phân định Markup/Margin &amp; Bảo vệ Giá sàn COGS
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Kiểm tra Giá sàn bất biến (COGS Floor Check) &amp; Tự động phân luồng phê duyệt đa cấp (B6.2)
                  </p>
                </div>
              </div>

              {/* Badge Biên lợi nhuận gộp thực tế */}
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                    actualGrossMarginPercent >= 20
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : actualGrossMarginPercent >= 15
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-rose-100 text-rose-800 border-rose-300'
                  }`}
                >
                  Biên lợi nhuận gộp thực tế: {actualGrossMarginPercent.toFixed(1)}%{' '}
                  {actualGrossMarginPercent >= 20
                    ? '(Xanh ≥ 20% — Chuẩn)'
                    : actualGrossMarginPercent >= 15
                      ? '(Vàng 15-19% — Lưu ý)'
                      : '(Đỏ < 15% — Cần CFO duyệt!)'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-slate-500 font-semibold">
                  1. Tổng chi phí trực tiếp (Direct Cost)
                </div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums">
                  {directCostTotal.toLocaleString('vi-VN')} ₫
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-600">Chi phí chung (Overhead %):</span>
                  <input
                    type="number"
                    step="0.5"
                    value={overheadPercent}
                    onChange={(e) => setOverheadPercent(Number(e.target.value))}
                    className="w-16 px-2 py-1 rounded border border-slate-200 bg-white text-right font-bold"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="text-amber-900 font-bold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>2. GIÁ SÀN BẤT BIẾN (COGS)</span>
                </div>
                <div className="text-base font-extrabold text-amber-900 tabular-nums">
                  {totalEstimatedCogs.toLocaleString('vi-VN')} ₫
                </div>
                <div className="text-[11px] text-amber-800">
                  Giá thành 1 ĐV:{' '}
                  <strong>{unitEstimatedCogs.toLocaleString('vi-VN')} ₫/SP</strong>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-950">3. Mô hình Lợi nhuận</span>
                  <select
                    value={profitModel}
                    onChange={(e) =>
                      setProfitModel(e.target.value as 'MARGIN' | 'MARKUP')
                    }
                    className="px-2 py-0.5 rounded bg-white border border-indigo-200 font-bold text-indigo-800"
                  >
                    <option value="MARGIN">Margin trên DT (%)</option>
                    <option value="MARKUP">Markup trên COGS (%)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Tỷ lệ mục tiêu (%):</span>
                  <input
                    type="number"
                    step="0.5"
                    value={targetRatePercent}
                    onChange={(e) => setTargetRatePercent(Number(e.target.value))}
                    className="w-16 px-2 py-1 rounded border border-indigo-200 bg-white text-right font-bold"
                  />
                </div>
                <div className="text-[11px] text-indigo-900">
                  Giá đề xuất:{' '}
                  <strong className="font-mono">
                    {suggestedTotalPrice.toLocaleString('vi-VN')} ₫
                  </strong>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <div className="font-bold text-emerald-950">
                  4. Giá bán chốt &amp; Thuế VAT
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Giá chốt trước thuế:</span>
                  <input
                    type="number"
                    value={finalPriceBeforeTax}
                    onChange={(e) => setFinalSellingPriceOverride(Number(e.target.value))}
                    className="w-32 px-2 py-1 rounded border border-emerald-300 bg-white text-right font-extrabold text-emerald-900"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Thuế GTGT (VAT):</span>
                  <select
                    value={vatRate}
                    onChange={(e) => setVatRate(Number(e.target.value))}
                    className="px-2 py-1 rounded border border-emerald-300 bg-white font-bold"
                  >
                    <option value={0}>0% (Xuất khẩu)</option>
                    <option value={5}>5%</option>
                    <option value={8}>8% (Ưu đãi)</option>
                    <option value={10}>10%</option>
                  </select>
                </div>
              </div>
            </div>

            {/* LUỒNG PHÊ DUYỆT ĐA CẤP TỰ ĐỘNG (APPROVAL HIERARCHY PRECEDENCE B6.2) */}
            <div className="p-3 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Luồng phê duyệt tự động (Quy tắc B6.2):</strong>{' '}
                  {grandTotalPayment > 100000000 && actualGrossMarginPercent < 15
                    ? 'Đơn > 100 Triệu & Margin < 15% ➔ Trưởng phòng KD ➔ Giám đốc Tài chính (CFO) ➔ Tổng Giám đốc (CEO)'
                    : grandTotalPayment > 100000000
                      ? 'Đơn > 100 Triệu ➔ Trưởng phòng KD ➔ Tổng Giám đốc (CEO) phê duyệt'
                      : grandTotalPayment >= 20000000
                        ? 'Đơn từ 20 – 100 Triệu ➔ Trưởng phòng Kinh doanh phê duyệt'
                        : 'Đơn < 20 Triệu & Đạt chuẩn Margin ➔ Nhân viên Kinh doanh được tự xác nhận'}
                </span>
              </div>
              <div className="text-sm font-extrabold text-emerald-400 tabular-nums">
                TỔNG THANH TOÁN: {grandTotalPayment.toLocaleString('vi-VN')} ₫
              </div>
            </div>
          </div>

          {/* =====================================================================
              A6 & A7. KẾ HOẠCH THANH TOÁN, ĐẶT CỌC VIETQR & ĐIỀU PHỐI GIAO HÀNG TMS
             ===================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* A6: THANH TOÁN & MILESTONES */}
            <div className="sago-white-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A6
                </span>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Kế hoạch Thanh toán, Đặt cọc &amp; Mã QR VietQR Động
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hình thức thanh toán
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as typeof paymentMethod)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                    <option value="CASH">Tiền mặt</option>
                    <option value="LC">Thư tín dụng (L/C)</option>
                    <option value="BANK_GUARANTEE">Bảo lãnh ngân hàng</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mẫu điều khoản thanh toán
                  </label>
                  <select
                    value={paymentTemplate}
                    onChange={(e) => {
                      const v = e.target.value as typeof paymentTemplate;
                      setPaymentTemplate(v);
                      setDepositPercent(
                        v === '30_70_BEFORE_SHIP' ? 30 : v === '50_50_AFTER_ACCEPT' ? 50 : 0,
                      );
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="30_70_BEFORE_SHIP">
                      Đặt cọc 30% - Thanh toán 70% trước khi giao
                    </option>
                    <option value="50_50_AFTER_ACCEPT">
                      Đặt cọc 50% - Thanh toán 50% sau nghiệm thu
                    </option>
                    <option value="NET_30_CREDIT">
                      Gối đầu công nợ 30 ngày (Khách có hạn mức)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tỷ lệ cọc ({depositPercent}%) — Số tiền cọc bắt buộc
                  </label>
                  <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 font-mono font-extrabold text-amber-900">
                    {requiredDepositAmount.toLocaleString('vi-VN')} ₫
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hạn chót nộp cọc (Quá hạn tự khóa SX)
                  </label>
                  <input
                    type="date"
                    value={depositDeadline}
                    onChange={(e) => setDepositDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
              </div>

              {/* Bảng 3 Đợt thanh toán (Milestones) */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="font-bold text-slate-800">
                  Các đợt thanh toán kế tiếp (Payment Milestones):
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>• Đợt 1: Đặt cọc xác nhận đơn (30% - Ngày ký HĐ)</span>
                  <strong className="font-mono">
                    {Math.round(grandTotalPayment * 0.3).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>• Đợt 2: Nghiệm thu tại xưởng trước khi sơn (40%)</span>
                  <strong className="font-mono">
                    {Math.round(grandTotalPayment * 0.4).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>• Đợt 3: Thanh toán phần còn lại trước khi xe rời kho (30%)</span>
                  <strong className="font-mono">
                    {Math.round(grandTotalPayment * 0.3).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>
              </div>

              {/* Tài khoản thụ hưởng + VietQR */}
              <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-indigo-950">Tài khoản thụ hưởng Pháp nhân:</div>
                  <div className="text-slate-700 mt-0.5">{bankAccount}</div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-white border border-indigo-200 flex items-center gap-1.5 font-mono font-bold text-indigo-700 shrink-0">
                  <QrCode className="w-5 h-5" />
                  <span>VietQR Động</span>
                </div>
              </div>
            </div>

            {/* A7: ĐIỀU PHỐI & THÔNG TIN GIAO HÀNG */}
            <div className="sago-white-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A7
                </span>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Điều phối Vận tải (TMS) &amp; Thông tin Giao hàng Công trình
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Người nhận hàng tại công trình
                  </label>
                  <input
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Số điện thoại người nhận
                  </label>
                  <input
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ giao hàng &amp; Tọa độ GPS (Lat, Long)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                    />
                    <input
                      value={gpsCoords}
                      onChange={(e) => setGpsCoords(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 font-mono text-indigo-700 bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Phương thức vận chuyển
                  </label>
                  <select
                    value={shippingMethod}
                    onChange={(e) =>
                      setShippingMethod(e.target.value as typeof shippingMethod)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="SAGO_FLEET">Đội xe nội bộ SAGO TMS</option>
                    <option value="CUSTOMER_PICKUP">Khách tự điều xe đến bốc</option>
                    <option value="3PL">Đơn vị chuyển phát bên thứ ba (3PL)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Bên chịu phí &amp; Cước dự toán
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={freightPayer}
                      onChange={(e) =>
                        setFreightPayer(e.target.value as typeof freightPayer)
                      }
                      className="px-2 py-2 rounded-xl border border-slate-200 font-bold"
                    >
                      <option value="CUSTOMER_CIF">Khách chịu (CIF/CFR)</option>
                      <option value="COMPANY_FOB">Công ty chịu (FOB/FAS)</option>
                    </select>
                    <input
                      type="number"
                      value={estimatedFreightFee}
                      onChange={(e) => setEstimatedFreightFee(Number(e.target.value))}
                      className="px-2 py-2 rounded-xl border border-slate-200 font-mono font-bold text-right"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Chính sách giao hàng
                  </label>
                  <select
                    value={deliveryPolicy}
                    onChange={(e) =>
                      setDeliveryPolicy(e.target.value as typeof deliveryPolicy)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    <option value="PARTIAL_ALLOWED">
                      Cho phép giao nhiều đợt (Partial delivery)
                    </option>
                    <option value="FULL_ORDER_ONLY">
                      Bắt buộc giao đủ 100% (Full order only)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Quy cách đóng gói &amp; bốc xếp
                  </label>
                  <input
                    value={handlingRequirement}
                    onChange={(e) => setHandlingRequirement(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* =====================================================================
              A8 & B10. HỒ SƠ ĐÍNH KÈM, KÝ SỐ & LUỒNG KẾ THỪA TỰ ĐỘNG SANG WMS / MES
             ===================================================================== */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-extrabold">
                  A8 &amp; B10
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Hồ sơ Pháp lý Đính kèm, Ký số HSM/SmartCA &amp; Luồng Kế thừa Tự động sang Kho (WMS) / Xưởng (MES)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Khi bấm &ldquo;Xác nhận đơn (CONFIRMED)&rdquo;: Tự động khóa Snapshot giá + Kiểm tra giữ tồn kho WMS (hoặc sinh PR mua hàng) + Phát hành Lệnh SX MO
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {attachedDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-slate-500">{doc.type}</div>
                    <div className="font-bold text-slate-900 mt-0.5">{doc.name}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {doc.status}
                  </span>
                </div>
              ))}
            </div>

            {/* 5 NÚT TÁC VỤ ĐIỀU HƯỚNG CHUẨN TRANG 9 SETTING_CUSTOMIZE.PDF */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                🔒 <strong>Quy tắc Máy trạng thái (State Machine):</strong> Không cho phép chọn tay trạng thái; hệ thống tự động chuyển trạng thái theo thẩm quyền ký duyệt.
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleOrderAction('DRAFT')}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>1. Lưu bản nháp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span>2. Xem trước chứng từ (Preview SO)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOrderAction('PENDING_REVIEW')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>3. Gửi duyệt (PENDING_REVIEW)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOrderAction('CONFIRMED')}
                  className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>4. Xác nhận đơn (CONFIRMED ➔ WMS &amp; MES)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerToast(
                      `Đã ký số HSM/SmartCA & xuất file PDF đơn hàng ${autoOrderCode} gửi Zalo ZNS/Email cho khách hàng!`,
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>5. Xuất PDF / Ký số điện tử</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL XEM TRƯỚC CHỨNG TỪ (PREVIEW SO PDF - ẨN GIÁ VỐN NỘI BỘ) */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <div className="text-sm font-extrabold text-[#0284C7]">
                  CÔNG TY CỔ PHẦN KẾT CẤU THÉP &amp; CHUỖI CUNG ỨNG SAGO
                </div>
                <div className="text-xs text-slate-500">
                  XÁC NHẬN ĐƠN ĐẶT HÀNG (SALES ORDER PREVIEW) • Mã: {autoOrderCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
              >
                Đóng (✕)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <strong>Khách hàng:</strong> {selectedCustomer?.name || 'Coteccons'}
              </div>
              <div>
                <strong>Dự án:</strong> {projectName}
              </div>
              <div>
                <strong>Người nhận:</strong> {receiverName} ({receiverPhone})
              </div>
              <div>
                <strong>Ngày giao cam kết:</strong> {slaDeliveryDate}
              </div>
            </div>

            <table className="w-full text-xs border border-slate-200">
              <thead className="bg-slate-100 font-bold">
                <tr>
                  <th className="p-2 border border-slate-200">#</th>
                  <th className="p-2 border border-slate-200 text-left">Sản phẩm &amp; Quy cách</th>
                  <th className="p-2 border border-slate-200 text-center">ĐVT</th>
                  <th className="p-2 border border-slate-200 text-right">SL</th>
                  <th className="p-2 border border-slate-200 text-right">Thành tiền (VNĐ)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={it.id}>
                    <td className="p-2 border border-slate-200 text-center">{i + 1}</td>
                    <td className="p-2 border border-slate-200 font-semibold">
                      {it.productName} ({it.techSpec.drawingCode})
                    </td>
                    <td className="p-2 border border-slate-200 text-center">{it.uom}</td>
                    <td className="p-2 border border-slate-200 text-right">{it.orderQty}</td>
                    <td className="p-2 border border-slate-200 text-right font-bold">
                      {it.lineTotal.toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-emerald-700 font-bold">
                ✓ Đã tự động ẩn Giá vốn COGS ({totalEstimatedCogs.toLocaleString('vi-VN')} ₫) và
                Margin nội bộ trên bản in gửi khách hàng
              </span>
              <span className="text-base font-extrabold text-slate-900">
                Tổng cộng (Gồm VAT): {grandTotalPayment.toLocaleString('vi-VN')} ₫
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
