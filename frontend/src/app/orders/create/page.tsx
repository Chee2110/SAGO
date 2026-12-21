'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Eye,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Truck,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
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
  techSpec: TechnicalSpecDetail;
}

const fmtVnd = (n: number) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`;

export default function CreateOrderCpqWorkspacePage() {
  const router = useRouter();

  // Master data from PostgreSQL
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // UI toggles (default clean & compact!)
  const [showPdfDrawer, setShowPdfDrawer] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [pdfRotation, setPdfRotation] = useState(0);
  const [showCostPanel, setShowCostPanel] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [activeTechItemIndex, setActiveTechItemIndex] = useState<number | null>(null);

  // Formula version notice
  const [formulaVersion, setFormulaVersion] = useState<'v2.1' | 'v2.2'>('v2.1');
  const [inFlightResolved, setInFlightResolved] = useState(false);

  // 1. Thông tin chung
  const [autoOrderCode] = useState('SO-202612-0006');
  const [orderType, setOrderType] = useState<
    'CUSTOM_FABRICATION' | 'NEW_PRODUCTION' | 'CATALOG_READY'
  >('CUSTOM_FABRICATION');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [contactPerson, setContactPerson] = useState('Ông Nguyễn Hoàng Minh — GĐ Dự án');
  const [poNumber, setPoNumber] = useState('PO-CTD-2026-1108');
  const [orderDate, setOrderDate] = useState('2026-12-21');
  const [slaDeliveryDate, setSlaDeliveryDate] = useState('2026-12-29');
  const [projectName, setProjectName] = useState('Nhà máy Lego Bình Dương — Giai đoạn 2');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('HIGH');
  const [notes, setNotes] = useState(
    'Kèm chứng chỉ chất lượng gốc (CO/CQ) và kiểm tra ngoại quan trước khi xuất xưởng.',
  );

  // 2. Danh sách sản phẩm
  const [items, setItems] = useState<OrderItemRow[]>([
    {
      id: 'LINE-1',
      itemType: 'CUSTOM_MTO',
      skuMatch: 'CUSTOM-ALU-001',
      productName: 'Khung nhôm định hình hệ mặt dựng 6063-T5 gia công CNC',
      specSummary: '2.000 × 500 × 2.0 mm • Sơn đen mờ',
      uom: 'Khung',
      orderQty: 100,
      unitPrice: 965000,
      discountPercent: 2,
      lineTotal: 100 * 965000 * 0.98,
      lineDeliveryDate: '2026-12-29',
      listedPrice: 950000,
      techSpec: {
        drawingCode: 'BV-ALU-089',
        revision: 'Rev.02',
        attachedFile: 'BV_Khung_Nhom_6063_Rev02.dwg',
        materialGrade: 'Nhôm 6063-T5',
        lengthMm: 2000,
        widthMm: 500,
        heightMm: 30,
        thicknessMm: 2.0,
        densityGcm3: 2.7,
        theoreticalWeightKg: (2000 * 500 * 2.0 * 2.7) / 1000000,
        surfaceFinish: 'Sơn tĩnh điện đen mờ (RAL 9005)',
        tolerance: '±0.2 mm',
        qcRequirement: 'Kiểm tra 100% kích thước then chốt',
        engineeringNote: 'Phay rãnh thoát nước 4×25mm ở cạnh dưới khung.',
        hasBending: true,
      },
    },
    {
      id: 'LINE-2',
      itemType: 'CUSTOM_MTO',
      skuMatch: 'CUSTOM-SS400-002',
      productName: 'Bản mã thép tấm SS400 cắt Laser & đột lỗ neo',
      specSummary: '500 × 800 × 10 mm • Mạ kẽm nhúng nóng',
      uom: 'Tấm',
      orderQty: 50,
      unitPrice: 980000,
      discountPercent: 0,
      lineTotal: 50 * 980000,
      lineDeliveryDate: '2026-12-29',
      listedPrice: 950000,
      techSpec: {
        drawingCode: 'BV-BM-SS400-12',
        revision: 'Rev.01',
        attachedFile: 'Ban_Ma_Chan_Cot_SS400_T10.dxf',
        materialGrade: 'Thép tấm SS400',
        lengthMm: 500,
        widthMm: 800,
        heightMm: 10,
        thicknessMm: 10.0,
        densityGcm3: 7.85,
        theoreticalWeightKg: (500 * 800 * 10.0 * 7.85) / 1000000,
        surfaceFinish: 'Mạ kẽm nhúng nóng ASTM A123',
        tolerance: '±0.5 mm',
        qcRequirement: 'Đo chiều dày lớp kẽm bằng máy Elcometer',
        engineeringNote: 'Vát mép C2 bốn góc, làm sạch bavia lỗ Ø22.',
        hasBending: false,
      },
    },
  ]);

  // 3. Dự toán chi phí sản xuất
  const [activeTestCase, setActiveTestCase] = useState<'CASE_1_ALU' | 'CASE_2_STEEL'>('CASE_1_ALU');
  const [g1OrderQty, setG1OrderQty] = useState(100);
  const [g1BaseNeedPerUnit, setG1BaseNeedPerUnit] = useState(2.0);
  const [g1WastePercent, setG1WastePercent] = useState(5.0);
  const [g1BarLengthM, setG1BarLengthM] = useState(6.0);
  const [g1ThicknessMm, setG1ThicknessMm] = useState(10.0);
  const [g1Density, setG1Density] = useState(2.7);
  const [g1UnitPriceBase, setG1UnitPriceBase] = useState(150000);
  const [g2SetupCostBatch, setG2SetupCostBatch] = useState(200000);
  const [g2OpsPerUnit, setG2OpsPerUnit] = useState(4);
  const [g2PricePerOp, setG2PricePerOp] = useState(2000);
  const [g2LaserCutBatchCost, setG2LaserCutBatchCost] = useState(11500000);
  const [g3AreaPerUnitM2, setG3AreaPerUnitM2] = useState(1.2);
  const [g3FinishPricePerM2, setG3FinishPricePerM2] = useState(70000);
  const [g3MinBatchCharge, setG3MinBatchCharge] = useState(3000000);
  const [g4AccessoryCostPerUnit, setG4AccessoryCostPerUnit] = useState(32000);
  const [g5LaborHoursPerUnit, setG5LaborHoursPerUnit] = useState(0.5);
  const [g5LaborRatePerHour, setG5LaborRatePerHour] = useState(70000);
  const [g5PackagingPerUnit, setG5PackagingPerUnit] = useState(5000);
  const [g6OutsourceTotal, setG6OutsourceTotal] = useState(2500000);

  // 4. Tổng hợp giá & lợi nhuận
  const [overheadPercent, setOverheadPercent] = useState(8.0);
  const [profitModel, setProfitModel] = useState<'MARGIN' | 'MARKUP'>('MARGIN');
  const [targetRatePercent, setTargetRatePercent] = useState(20.0);
  const [finalSellingPriceOverride, setFinalSellingPriceOverride] = useState<number | null>(null);
  const [orderLevelDiscountAmount, setOrderLevelDiscountAmount] = useState(0);
  const [vatRate, setVatRate] = useState<number>(8);

  // 5. Thanh toán & Giao hàng
  const [paymentMethod, setPaymentMethod] = useState<
    'BANK_TRANSFER' | 'CASH' | 'LC' | 'BANK_GUARANTEE'
  >('BANK_TRANSFER');
  const [depositPercent, setDepositPercent] = useState(30);
  const [depositDeadline, setDepositDeadline] = useState('2026-12-23');
  const [receiverName, setReceiverName] = useState('KS. Trần Minh Quân');
  const [receiverPhone, setReceiverPhone] = useState('0909 812 456');
  const [deliveryAddress, setDeliveryAddress] = useState('Lô A2, KCN VSIP III, Tân Uyên, Bình Dương');
  const [shippingMethod, setShippingMethod] = useState<'SAGO_FLEET' | 'CUSTOMER_PICKUP' | '3PL'>(
    'SAGO_FLEET',
  );
  const [estimatedFreightFee, setEstimatedFreightFee] = useState(3500000);
  const [freightPayer, setFreightPayer] = useState<'COMPANY_FOB' | 'CUSTOMER_CIF'>('CUSTOMER_CIF');
  const [deliveryPolicy, setDeliveryPolicy] = useState<'PARTIAL_ALLOWED' | 'FULL_ORDER_ONLY'>(
    'PARTIAL_ALLOWED',
  );
  const [handlingRequirement, setHandlingRequirement] = useState(
    'Xe cẩu tự hành 15 tấn + 2 nhân công bốc xếp',
  );

  // Attached docs
  const [attachedDocs] = useState([
    { id: 'DOC-1', label: 'PO / Hợp đồng đã ký', name: 'PO_Coteccons_1108_Signed.pdf' },
    { id: 'DOC-2', label: 'Bản vẽ kỹ thuật', name: 'BV_ALU_089_Rev02_Approved.pdf' },
    { id: 'DOC-3', label: 'Mẫu màu & CO/CQ', name: 'Spec_Son_RAL9005.pdf' },
  ]);

  // Feedback
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [aiBanner, setAiBanner] = useState<string | null>(null);
  const [pendingCustomerName, setPendingCustomerName] = useState<string>('');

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
        const loadedCustomers = Array.isArray(custRes) ? custRes : [];
        setCustomers(loadedCustomers);
        setMasterItems(Array.isArray(itemsRes?.data) ? itemsRes.data : []);
        if (loadedCustomers.length > 0) {
          setSelectedCustomerId(loadedCustomers[0].id);
        }
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
  }, []);

  // Load AI-extracted payload if redirected from /chat or /drawings
  useEffect(() => {
    try {
      const raw = localStorage.getItem('sago_ai_extracted_order');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.poNumber) setPoNumber(String(parsed.poNumber));
      if (parsed?.deliveryAddress) setDeliveryAddress(String(parsed.deliveryAddress));
      if (parsed?.slaDeliveryDate) setSlaDeliveryDate(String(parsed.slaDeliveryDate));
      if (parsed?.notes) setNotes(String(parsed.notes));
      if (parsed?.materialSystem) setProjectName(String(parsed.materialSystem));
      if (parsed?.customerName) {
        setPendingCustomerName(String(parsed.customerName));
        setContactPerson(String(parsed.customerName));
      }
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        setItems(
          parsed.items.map((it: Record<string, unknown>, idx: number) => {
            const qty = Number(it.quantity ?? it.orderQty ?? 1) || 1;
            const total = Number(it.lineTotal ?? 0) || 0;
            const rawPrice = Number(it.unitPrice ?? 0) || 0;
            const price = rawPrice > 0 ? rawPrice : qty > 0 && total > 0 ? Math.round(total / qty) : 0;
            return {
              id: `AI-${Date.now()}-${idx}`,
              itemType: 'CATALOG' as const,
              skuMatch: String(it.itemCode ?? it.skuMatch ?? `AI-${idx + 1}`),
              productName: String(it.itemName ?? it.productName ?? 'Vật tư từ bản vẽ'),
              specSummary: String(it.dimensions ?? ''),
              uom: String(it.unit ?? it.uom ?? 'Cái'),
              orderQty: qty,
              unitPrice: price,
              discountPercent: 0,
              lineTotal: Math.round(qty * price),
              lineDeliveryDate: String(parsed.slaDeliveryDate || slaDeliveryDate),
              techSpec: {
                drawingCode: String(parsed.poNumber ?? 'BV-AI'),
                revision: 'Rev.01',
                attachedFile: String(parsed.fileName ?? ''),
                materialGrade: String(parsed.materialSystem ?? ''),
                lengthMm: 0,
                widthMm: 0,
                heightMm: 0,
                thicknessMm: 0,
                densityGcm3: 2.7,
                theoreticalWeightKg: 0,
                surfaceFinish: String(it.color ?? ''),
                tolerance: '±0.5 mm',
                qcRequirement: '',
                engineeringNote: String(parsed.notes ?? ''),
                hasBending: String(it.skuMatch ?? '').startsWith('NC-UON'),
              },
            };
          }),
        );
        const info = `Đã tự động điền ${parsed.items.length} hạng mục từ bản vẽ AI${parsed.customerName ? ` (KH: ${parsed.customerName})` : ''} — bạn có thể chỉnh sửa trước khi tạo đơn.`;
        setAiBanner(info);
        triggerToast(info);
      }
      localStorage.removeItem('sago_ai_extracted_order');
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tự động khớp khách hàng thật trong PostgreSQL theo tên đọc từ bản vẽ
  useEffect(() => {
    if (!pendingCustomerName || customers.length === 0) return;
    const norm = pendingCustomerName.toLowerCase().trim();
    const matched = customers.find((c) => c.name.toLowerCase().includes(norm) || norm.includes(c.name.toLowerCase()));
    if (matched) {
      setSelectedCustomerId(matched.id);
      if (matched.address) setDeliveryAddress(matched.address);
    }
  }, [pendingCustomerName, customers]);

  const applyTestCase = (tc: 'CASE_1_ALU' | 'CASE_2_STEEL') => {
    setActiveTestCase(tc);
    if (tc === 'CASE_1_ALU') {
      setG1OrderQty(100);
      setG1BaseNeedPerUnit(2.0);
      setG1WastePercent(5.0);
      setG1BarLengthM(6.0);
      setG1Density(2.7);
      setG1UnitPriceBase(150000);
      triggerToast('Đã nạp mẫu tính Nhôm: 100 khung × 2m + 5% hao hụt = 35 cây 6m.');
    } else {
      setG1OrderQty(50);
      setG1BaseNeedPerUnit(0.4);
      setG1WastePercent(12.0);
      setG1ThicknessMm(10.0);
      setG1Density(7.85);
      setG1UnitPriceBase(22000);
      triggerToast('Đã nạp mẫu tính Thép tấm: 50 tấm + 12% hao hụt = 1.758,4 Kg.');
    }
  };

  // Cost estimation calculations
  const g1NetRequirement = g1OrderQty * g1BaseNeedPerUnit;
  const g1GrossRequirement = g1NetRequirement * (1 + g1WastePercent / 100);
  const g1ConvertedBars = Math.ceil(g1GrossRequirement / Math.max(0.1, g1BarLengthM));
  const g1ConvertedWeightKg = g1GrossRequirement * g1ThicknessMm * g1Density;
  const g1TotalCost =
    activeTestCase === 'CASE_1_ALU'
      ? Math.round(g1GrossRequirement * g1UnitPriceBase)
      : Math.round(g1ConvertedWeightKg * g1UnitPriceBase);

  const g2TotalCost = g2SetupCostBatch + g1OrderQty * g2OpsPerUnit * g2PricePerOp + g2LaserCutBatchCost;
  const g3TotalCost = Math.max(g1OrderQty * g3AreaPerUnitM2 * g3FinishPricePerM2, g3MinBatchCharge);
  const g4TotalCost = g1OrderQty * g4AccessoryCostPerUnit;
  const g5TotalCost = g1OrderQty * (g5LaborHoursPerUnit * g5LaborRatePerHour + g5PackagingPerUnit);
  const g6TotalCost = g6OutsourceTotal;

  const itemsSubtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const directCostTotal =
    orderType === 'CATALOG_READY'
      ? Math.round(itemsSubtotal * 0.78)
      : g1TotalCost + g2TotalCost + g3TotalCost + g4TotalCost + g5TotalCost + g6TotalCost;
  const overheadCost = Math.round(directCostTotal * (overheadPercent / 100));
  const totalEstimatedCogs = directCostTotal + overheadCost;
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

  const daysLeadTime = Math.ceil(
    (new Date(slaDeliveryDate).getTime() - new Date(orderDate).getTime()) / 86400000,
  );
  const isLeadTimeTooShort = Number.isFinite(daysLeadTime) && daysLeadTime < 4;

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const customerDebtRatio =
    selectedCustomer && Number(selectedCustomer.creditLimit) > 0
      ? Math.round((Number(selectedCustomer.currentDebt) / Number(selectedCustomer.creditLimit)) * 100)
      : 0;

  const updateItemField = (idx: number, patch: Partial<OrderItemRow>) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        next.lineTotal = Math.round(next.orderQty * next.unitPrice * (1 - next.discountPercent / 100));
        return next;
      }),
    );
  };

  const handleCloneRow = (idx: number) => {
    const src = items[idx];
    setItems((prev) => [
      ...prev,
      {
        ...src,
        id: `LINE-${Date.now()}`,
        skuMatch: `${src.skuMatch}-COPY`,
        productName: `${src.productName} (Bản sao)`,
        techSpec: { ...src.techSpec },
      },
    ]);
    triggerToast(`Đã nhân bản "${src.productName}".`);
  };

  const handleAddItem = (type: 'CATALOG' | 'CUSTOM_MTO') => {
    const firstCatalog = masterItems[0];
    const unitPrice =
      type === 'CATALOG'
        ? Number(firstCatalog?.unitPrice || 500000)
        : Math.round(unitEstimatedCogs * 1.25);
    const qty = 10;
    setItems((prev) => [
      ...prev,
      {
        id: `LINE-${Date.now()}`,
        itemType: type,
        itemId: type === 'CATALOG' ? firstCatalog?.id : undefined,
        skuMatch: type === 'CATALOG' ? firstCatalog?.sku || 'SKU-NEW' : `MTO-${prev.length + 1}`,
        productName:
          type === 'CATALOG'
            ? firstCatalog?.name || 'Hàng hóa trong kho'
            : 'Chi tiết gia công theo bản vẽ',
        specSummary: type === 'CATALOG' ? 'Hàng sẵn kho' : 'Gia công theo yêu cầu',
        uom: type === 'CATALOG' ? firstCatalog?.primaryUom || 'Chiếc' : 'Bộ',
        orderQty: qty,
        unitPrice,
        discountPercent: 0,
        lineTotal: qty * unitPrice,
        lineDeliveryDate: slaDeliveryDate,
        techSpec: {
          drawingCode: `BV-0${prev.length + 1}`,
          revision: 'Rev.01',
          attachedFile: '',
          materialGrade: 'Nhôm 6063-T5',
          lengthMm: 1500,
          widthMm: 500,
          heightMm: 20,
          thicknessMm: 2,
          densityGcm3: 2.7,
          theoreticalWeightKg: 0,
          surfaceFinish: 'Sơn tĩnh điện',
          tolerance: '±0.3 mm',
          qcRequirement: '',
          engineeringNote: '',
          hasBending: false,
        },
      },
    ]);
  };

  const handleOrderAction = async (targetStatus: 'DRAFT' | 'PENDING_REVIEW' | 'CONFIRMED') => {
    if (isBelowCogsFloor && targetStatus === 'CONFIRMED') {
      setSubmitError(
        'Giá bán sau chiết khấu đang thấp hơn chi phí gốc. Vui lòng chọn "Gửi duyệt" thay vì "Xác nhận đơn".',
      );
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      await apiFetch('/pricing-cpq/orders-workspace', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber: autoOrderCode,
          customerCode: selectedCustomer?.customerCode || 'KH-B2B-001',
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

      emitDeptActivity({
        roomCode: 'PHONG_KINH_DOANH',
        deptName: 'Phòng Kinh doanh',
        categoryLabel: targetStatus === 'CONFIRMED' ? 'Xác nhận đơn hàng' : 'Cập nhật đơn hàng',
        title: `${targetStatus === 'CONFIRMED' ? 'Xác nhận' : targetStatus === 'PENDING_REVIEW' ? 'Gửi duyệt' : 'Lưu nháp'} đơn ${autoOrderCode}`,
        accentColor: targetStatus === 'CONFIRMED' ? '#059669' : '#D97706',
      });

      triggerToast(
        targetStatus === 'CONFIRMED'
          ? `Đã xác nhận đơn ${autoOrderCode} và lưu vào PostgreSQL!`
          : targetStatus === 'PENDING_REVIEW'
            ? `Đã gửi duyệt đơn ${autoOrderCode}!`
            : `Đã lưu nháp đơn ${autoOrderCode}!`,
      );
      setTimeout(() => router.push('/orders'), 1200);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 max-w-[1480px] mx-auto space-y-4 text-slate-800 pb-12">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-medium max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {aiBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{aiBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setAiBanner(null)}
            className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* HEADER: gọn 1 hàng, dễ hiểu */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-11 lg:pl-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/orders"
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">Tạo đơn hàng mới</h1>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-700">
                {autoOrderCode}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
                Bảng giá {formulaVersion}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Điền thông tin khách hàng, thêm hàng hóa và kiểm tra tổng tiền ở cột bên phải.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowPdfDrawer(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            <span>Xem file PO</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            <span>Xem trước</span>
          </button>
        </div>
      </div>

      {/* Slim Formula Update Notice (chỉ hiện 1 dòng nhỏ gọn) */}
      {!inFlightResolved && (
        <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Có bản công thức giá mới <strong>v2.2</strong> (đơn hiện dùng <strong>{formulaVersion}</strong>).
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFormulaVersion('v2.2');
                setInFlightResolved(true);
                triggerToast('Đã cập nhật theo công thức giá v2.2.');
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Cập nhật v2.2
            </button>
            <button
              type="button"
              onClick={() => setInFlightResolved(true)}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-semibold cursor-pointer"
            >
              Giữ {formulaVersion}
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (8/12): CÁC KHỐI NHẬP LIỆU GỌN GÀNG */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* 1. THÔNG TIN CHUNG */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">1. Thông tin chung</h2>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
                {[
                  { id: 'CATALOG_READY', label: 'Hàng có sẵn' },
                  { id: 'CUSTOM_FABRICATION', label: 'Gia công' },
                  { id: 'NEW_PRODUCTION', label: 'Sản xuất mới' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOrderType(opt.id as typeof orderType)}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      orderType === opt.id
                        ? 'bg-white text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Khách hàng <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:border-blue-500 focus:outline-hidden"
                >
                  {loadingData ? (
                    <option>Đang tải danh sách khách hàng...</option>
                  ) : customers.length === 0 ? (
                    <option value="">Chưa có khách hàng trong PostgreSQL</option>
                  ) : (
                    customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.customerCode} — {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mã đơn đặt của khách (PO)
                </label>
                <input
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Người liên hệ
                </label>
                <input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tên công trình / Dự án
                </label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ngày đặt hàng
                </label>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ngày giao hàng yêu cầu
                </label>
                <input
                  type="date"
                  value={slaDeliveryDate}
                  onChange={(e) => setSlaDeliveryDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border focus:outline-hidden ${
                    isLeadTimeTooShort ? 'border-amber-400 bg-amber-50' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mức độ ưu tiên
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as typeof priority)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:border-blue-500 focus:outline-hidden"
                >
                  <option value="NORMAL">Bình thường</option>
                  <option value="HIGH">Ưu tiên cao</option>
                  <option value="URGENT">Khẩn cấp</option>
                </select>
              </div>

              <div className="sm:col-span-2 xl:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ghi chú đơn hàng
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Yêu cầu đặc biệt về kiểm định, đóng gói, chứng từ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            </div>
          </section>

          {/* 2. DANH SÁCH SẢN PHẨM */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                2. Danh sách hàng hóa ({items.length} dòng)
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddItem('CATALOG')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Hàng có sẵn
                </button>
                <button
                  type="button"
                  onClick={() => handleAddItem('CUSTOM_MTO')}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Gia công theo bản vẽ
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table data-no-enhance="true" className="w-full table-fixed text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="px-2.5 py-2 text-center font-semibold">Sản phẩm</th>
                    <th className="px-1 py-2 text-center font-semibold w-[64px]">SL</th>
                    <th className="px-1 py-2 text-center font-semibold w-[56px]">ĐVT</th>
                    <th className="px-1 py-2 text-center font-semibold w-[104px]">Đơn giá (đ)</th>
                    <th className="px-1 py-2 text-center font-semibold w-[52px]">CK %</th>
                    <th className="px-2 py-2 text-center font-semibold w-[112px]">Thành tiền</th>
                    <th className="px-1 py-2 text-center font-semibold w-[80px]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row, idx) => (
                    <React.Fragment key={row.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2 overflow-hidden">
                          <input
                            value={row.productName}
                            onChange={(e) => updateItemField(idx, { productName: e.target.value })}
                            className="w-full font-semibold text-slate-900 bg-transparent focus:bg-white focus:ring-1 focus:ring-blue-400 rounded px-1 py-0.5 outline-hidden truncate"
                          />
                          <div className="flex items-center gap-1.5 px-1 mt-0.5 overflow-hidden">
                            <span className="font-mono text-[10.5px] text-blue-700 font-semibold whitespace-nowrap shrink-0">
                              {row.skuMatch}
                            </span>
                            {row.specSummary && (
                              <span className="text-[10.5px] text-slate-400 truncate">
                                • {row.specSummary}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-1 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={row.orderQty}
                            onChange={(e) =>
                              updateItemField(idx, {
                                orderQty: Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1),
                              })
                            }
                            className="w-full text-center px-1 py-1 rounded-lg border border-slate-200 focus:border-blue-500 outline-hidden font-mono"
                          />
                        </td>
                        <td className="px-1 py-2 text-center text-slate-600 whitespace-nowrap">{row.uom}</td>
                        <td className="px-1 py-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={row.unitPrice.toLocaleString('vi-VN')}
                            onChange={(e) =>
                              updateItemField(idx, {
                                unitPrice: Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0),
                              })
                            }
                            className="w-full text-right px-2 py-1 rounded-lg border border-slate-200 focus:border-blue-500 outline-hidden font-mono"
                          />
                        </td>
                        <td className="px-1 py-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.discountPercent}
                            onChange={(e) =>
                              updateItemField(idx, {
                                discountPercent: Math.min(
                                  100,
                                  Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, '')) || 0),
                                ),
                              })
                            }
                            className="w-full text-center px-1 py-1 rounded-lg border border-slate-200 focus:border-blue-500 outline-hidden font-mono"
                          />
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                          {fmtVnd(row.lineTotal)}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center justify-center gap-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTechItemIndex(activeTechItemIndex === idx ? null : idx)
                              }
                              title="Thông số kỹ thuật"
                              className={`p-1 rounded-md cursor-pointer ${
                                activeTechItemIndex === idx
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600'
                              }`}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCloneRow(idx)}
                              title="Nhân bản dòng"
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                              title="Xóa dòng"
                              className="p-1 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Technical Spec Row */}
                      {activeTechItemIndex === idx && (
                        <tr className="bg-indigo-50/40">
                          <td colSpan={7} className="p-3">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11.5px]">
                              <div>
                                <span className="text-slate-500 font-medium block mb-0.5">Mã bản vẽ</span>
                                <input
                                  value={row.techSpec.drawingCode}
                                  onChange={(e) =>
                                    updateItemField(idx, {
                                      techSpec: { ...row.techSpec, drawingCode: e.target.value },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-indigo-200 bg-white font-mono"
                                />
                              </div>
                              <div>
                                <span className="text-slate-500 font-medium block mb-0.5">Chất liệu</span>
                                <input
                                  value={row.techSpec.materialGrade}
                                  onChange={(e) =>
                                    updateItemField(idx, {
                                      techSpec: { ...row.techSpec, materialGrade: e.target.value },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-indigo-200 bg-white"
                                />
                              </div>
                              <div>
                                <span className="text-slate-500 font-medium block mb-0.5">Dài × Rộng × Dày (mm)</span>
                                <div className="flex gap-1">
                                  <input
                                    type="number"
                                    value={row.techSpec.lengthMm}
                                    onChange={(e) =>
                                      updateItemField(idx, {
                                        techSpec: { ...row.techSpec, lengthMm: Number(e.target.value) },
                                      })
                                    }
                                    className="w-full px-1.5 py-1 rounded-lg border border-indigo-200 bg-white text-center"
                                  />
                                  <input
                                    type="number"
                                    value={row.techSpec.widthMm}
                                    onChange={(e) =>
                                      updateItemField(idx, {
                                        techSpec: { ...row.techSpec, widthMm: Number(e.target.value) },
                                      })
                                    }
                                    className="w-full px-1.5 py-1 rounded-lg border border-indigo-200 bg-white text-center"
                                  />
                                  <input
                                    type="number"
                                    value={row.techSpec.thicknessMm}
                                    onChange={(e) =>
                                      updateItemField(idx, {
                                        techSpec: { ...row.techSpec, thicknessMm: Number(e.target.value) },
                                      })
                                    }
                                    className="w-full px-1.5 py-1 rounded-lg border border-indigo-200 bg-white text-center"
                                  />
                                </div>
                              </div>
                              <div>
                                <span className="text-slate-500 font-medium block mb-0.5">Hoàn thiện bề mặt</span>
                                <input
                                  value={row.techSpec.surfaceFinish}
                                  onChange={(e) =>
                                    updateItemField(idx, {
                                      techSpec: { ...row.techSpec, surfaceFinish: e.target.value },
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-indigo-200 bg-white"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. DỰ TOÁN CHI PHÍ SẢN XUẤT (thu gọn mặc định cho thoáng mắt) */}
          {orderType !== 'CATALOG_READY' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCostPanel((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Calculator className="w-4 h-4 text-teal-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    3. Dự toán chi phí sản xuất
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-semibold font-mono">
                    {fmtVnd(directCostTotal)}
                  </span>
                </div>
                <span className="text-xs text-slate-500 inline-flex items-center gap-1 font-medium">
                  {showCostPanel ? 'Thu gọn' : 'Mở chỉnh chi tiết'}
                  {showCostPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showCostPanel && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-slate-500">Nạp nhanh công thức mẫu:</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyTestCase('CASE_1_ALU')}
                        className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                          activeTestCase === 'CASE_1_ALU'
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Mẫu Nhôm (cây 6m)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyTestCase('CASE_2_STEEL')}
                        className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                          activeTestCase === 'CASE_2_STEEL'
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Mẫu Thép tấm (kg)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Vật tư chính</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g1TotalCost)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <label>
                          Số lượng
                          <input type="number" value={g1OrderQty} onChange={(e) => setG1OrderQty(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Hao hụt (%)
                          <input type="number" value={g1WastePercent} onChange={(e) => setG1WastePercent(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Định mức/SP
                          <input type="number" step="0.1" value={g1BaseNeedPerUnit} onChange={(e) => setG1BaseNeedPerUnit(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Đơn giá
                          <input type="number" value={g1UnitPriceBase} onChange={(e) => setG1UnitPriceBase(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                      </div>
                      <div className="text-[10.5px] text-slate-500">
                        {activeTestCase === 'CASE_1_ALU'
                          ? `Tổng cần: ${g1GrossRequirement.toFixed(1)}m (${g1ConvertedBars} cây ${g1BarLengthM}m)`
                          : `Tổng nặng: ${g1ConvertedWeightKg.toFixed(1)} Kg`}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Gia công &amp; Cắt</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g2TotalCost)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <label>
                          Phí setup lô
                          <input type="number" value={g2SetupCostBatch} onChange={(e) => setG2SetupCostBatch(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Cắt Laser/lô
                          <input type="number" value={g2LaserCutBatchCost} onChange={(e) => setG2LaserCutBatchCost(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Số bước/SP
                          <input type="number" value={g2OpsPerUnit} onChange={(e) => setG2OpsPerUnit(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Đơn giá/bước
                          <input type="number" value={g2PricePerOp} onChange={(e) => setG2PricePerOp(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Sơn / Mạ hoàn thiện</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g3TotalCost)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <label>
                          Diện tích/SP (m²)
                          <input type="number" step="0.1" value={g3AreaPerUnitM2} onChange={(e) => setG3AreaPerUnitM2(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label>
                          Đơn giá/m²
                          <input type="number" value={g3FinishPricePerM2} onChange={(e) => setG3FinishPricePerM2(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                        <label className="col-span-2">
                          Phí tối thiểu / lô
                          <input type="number" value={g3MinBatchCharge} onChange={(e) => setG3MinBatchCharge(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                        </label>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Phụ kiện / SP</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g4TotalCost)}</span>
                      </div>
                      <input type="number" value={g4AccessoryCostPerUnit} onChange={(e) => setG4AccessoryCostPerUnit(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px]" />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Nhân công &amp; đóng gói</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g5TotalCost)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <input type="number" step="0.1" value={g5LaborHoursPerUnit} onChange={(e) => setG5LaborHoursPerUnit(Number(e.target.value))} title="Giờ công / SP" className="px-2 py-1 rounded border border-slate-200 bg-white" />
                        <input type="number" value={g5LaborRatePerHour} onChange={(e) => setG5LaborRatePerHour(Number(e.target.value))} title="Lương / giờ" className="px-2 py-1 rounded border border-slate-200 bg-white" />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>Thuê ngoài</span>
                        <span className="font-mono text-teal-700">{fmtVnd(g6TotalCost)}</span>
                      </div>
                      <input type="number" value={g6OutsourceTotal} onChange={(e) => setG6OutsourceTotal(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px]" />
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 4. THANH TOÁN & GIAO HÀNG */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">4. Thanh toán &amp; đặt cọc</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="col-span-2">
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Hình thức thanh toán</span>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                    <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                    <option value="CASH">Tiền mặt</option>
                    <option value="LC">Thư tín dụng (L/C)</option>
                    <option value="BANK_GUARANTEE">Bảo lãnh ngân hàng</option>
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Tỷ lệ đặt cọc (%)</span>
                  <input type="number" min={0} max={100} value={depositPercent} onChange={(e) => setDepositPercent(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Hạn đặt cọc</span>
                  <input type="date" value={depositDeadline} onChange={(e) => setDepositDeadline(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </label>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Tệp đính kèm ({attachedDocs.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {attachedDocs.map((d) => (
                    <span key={d.id} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-[11px] text-slate-700">
                      <FileText className="w-3 h-3 text-slate-500" />
                      {d.label}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm font-bold text-slate-900">5. Giao hàng</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Người nhận hàng</span>
                  <input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Số điện thoại</span>
                  <input value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </label>
                <label className="col-span-2">
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Địa chỉ giao hàng</span>
                  <input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Đơn vị vận chuyển</span>
                  <select value={shippingMethod} onChange={(e) => setShippingMethod(e.target.value as typeof shippingMethod)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                    <option value="SAGO_FLEET">Xe công ty</option>
                    <option value="CUSTOMER_PICKUP">Khách tự đến lấy</option>
                    <option value="3PL">Thuê ngoài</option>
                  </select>
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">Ai trả phí xe?</span>
                  <select value={freightPayer} onChange={(e) => setFreightPayer(e.target.value as typeof freightPayer)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                    <option value="CUSTOMER_CIF">Khách hàng trả</option>
                    <option value="COMPANY_FOB">Công ty hỗ trợ</option>
                  </select>
                </label>
              </div>
              <input
                value={handlingRequirement}
                onChange={(e) => setHandlingRequirement(e.target.value)}
                placeholder="Yêu cầu bốc xếp / xe cẩu..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[11.5px]"
              />
            </section>
          </div>
        </div>

        {/* RIGHT STICKY SUMMARY (4/12) — LUÔN HIỆN KHI CUỘN */}
        <aside className="lg:col-span-4 lg:sticky lg:top-4 space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5 text-xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Tóm tắt đơn hàng</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isBelowCogsFloor
                    ? 'bg-rose-100 text-rose-700'
                    : actualGrossMarginPercent >= 15
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                Lãi {actualGrossMarginPercent.toFixed(1)}%
              </span>
            </div>

            {selectedCustomer && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 leading-snug">{selectedCustomer.name}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Đã dùng hạn mức nợ</span>
                  <span className={`font-bold ${customerDebtRatio >= 90 ? 'text-rose-600' : 'text-slate-700'}`}>
                    {customerDebtRatio}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${customerDebtRatio >= 90 ? 'bg-rose-500' : 'bg-blue-500'}`}
                    style={{ width: `${Math.min(100, customerDebtRatio)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">Chi phí chung (%)</span>
                <input
                  type="number"
                  value={overheadPercent}
                  onChange={(e) => setOverheadPercent(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                />
              </label>
              <label>
                <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">
                  {profitModel === 'MARGIN' ? 'Lợi nhuận (%)' : 'Cộng thêm (%)'}
                </span>
                <input
                  type="number"
                  value={targetRatePercent}
                  onChange={(e) => {
                    setTargetRatePercent(Number(e.target.value));
                    setFinalSellingPriceOverride(null);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                />
              </label>
              <label>
                <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">Giảm giá đơn (đ)</span>
                <input
                  type="number"
                  value={orderLevelDiscountAmount}
                  onChange={(e) => setOrderLevelDiscountAmount(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                />
              </label>
              <label>
                <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">Thuế VAT (%)</span>
                <select
                  value={vatRate}
                  onChange={(e) => setVatRate(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option value={0}>0%</option>
                  <option value={8}>8%</option>
                  <option value={10}>10%</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5 pt-2.5 border-t border-slate-100 text-[12px]">
              <div className="flex justify-between text-slate-500">
                <span>Giá vốn ước tính</span>
                <span className="font-mono font-semibold text-slate-700">{fmtVnd(totalEstimatedCogs)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tiền hàng trước thuế</span>
                <span className="font-mono font-semibold text-slate-900">{fmtVnd(netRevenueAfterDiscount)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Thuế VAT ({vatRate}%)</span>
                <span className="font-mono">{fmtVnd(vatAmount)}</span>
              </div>
              {freightPayer === 'CUSTOMER_CIF' && (
                <div className="flex justify-between text-slate-500">
                  <span>Phí vận chuyển</span>
                  <span className="font-mono">{fmtVnd(estimatedFreightFee)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-200">
                <span className="font-bold text-slate-900">Tổng thanh toán</span>
                <span className="text-lg font-extrabold font-mono text-blue-700">
                  {fmtVnd(grandTotalPayment)}
                </span>
              </div>
              <div className="flex justify-between text-[11.5px] bg-blue-50 text-blue-900 px-2.5 py-1.5 rounded-lg font-semibold">
                <span>Đặt cọc cần thu ({depositPercent}%)</span>
                <span className="font-mono">{fmtVnd(requiredDepositAmount)}</span>
              </div>
            </div>

            {isLeadTimeTooShort && (
              <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Thời gian giao ngắn ({daysLeadTime} ngày &lt; 4 ngày khuyến nghị).</span>
              </div>
            )}

            {isBelowCogsFloor && (
              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Đang dưới giá vốn — cần bấm <strong>Gửi duyệt</strong>.</span>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleOrderAction('CONFIRMED')}
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Xác nhận đơn hàng</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleOrderAction('PENDING_REVIEW')}
                  disabled={submitting}
                  className="py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi duyệt</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOrderAction('DRAFT')}
                  disabled={submitting}
                  className="py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu nháp</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* OPTIONAL SLIDE-OVER PDF PO VIEWER (chỉ mở khi bấm "Xem file PO") */}
      {showPdfDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">Đọc file PO (AI OCR)</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setPdfZoom((z) => Math.min(140, z + 10))} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"><ZoomIn className="w-4 h-4" /></button>
                <button onClick={() => setPdfZoom((z) => Math.max(80, z - 10))} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"><ZoomOut className="w-4 h-4" /></button>
                <button onClick={() => setPdfRotation((r) => (r + 90) % 360)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"><RotateCw className="w-4 h-4" /></button>
                <button onClick={() => setShowPdfDrawer(false)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer ml-1"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-slate-100 flex items-start justify-center">
              <div
                style={{ transform: `scale(${pdfZoom / 100}) rotate(${pdfRotation}deg)`, transformOrigin: 'top center' }}
                className="w-full bg-slate-900 text-slate-100 rounded-xl p-5 space-y-3 text-xs shadow-lg transition-transform"
              >
                <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                  <span className="font-bold text-sky-400">PURCHASE ORDER</span>
                  <span className="font-mono text-emerald-400">#{poNumber}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-[10px] text-amber-300 font-bold mb-1">KHÁCH HÀNG</div>
                  <div className="font-bold">{selectedCustomer?.name || 'Công ty Cổ phần Xây dựng Coteccons'}</div>
                  <div className="text-slate-400 mt-0.5">{projectName}</div>
                </div>
                {items.map((it, i) => (
                  <div key={it.id} className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-700/50">
                    <div className="text-[10px] text-emerald-300 font-bold">HẠNG MỤC {i + 1}</div>
                    <div className="font-semibold mt-0.5">{it.productName}</div>
                    <div className="text-slate-300 mt-0.5">SL: {it.orderQty} {it.uom} • {it.specSummary}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL (ẩn giá vốn nội bộ) */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Xem trước đơn đặt hàng ({autoOrderCode})</h3>
                <p className="text-[11px] text-slate-500">Bản gửi khách hàng — đã ẩn giá vốn nội bộ.</p>
              </div>
              <button onClick={() => setShowPreviewModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <div><strong>Khách hàng:</strong> {selectedCustomer?.name || '-'}</div>
              <div><strong>Mã PO:</strong> {poNumber}</div>
              <div><strong>Dự án:</strong> {projectName}</div>
              <div><strong>Hạn giao:</strong> {slaDeliveryDate}</div>
            </div>
            <table data-no-enhance="true" className="w-full border border-slate-200 text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2 text-left">Hàng hóa</th>
                  <th className="p-2 text-center">SL</th>
                  <th className="p-2 text-right">Đơn giá</th>
                  <th className="p-2 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b border-slate-100">
                    <td className="p-2 font-medium">{it.productName}</td>
                    <td className="p-2 text-center">{it.orderQty} {it.uom}</td>
                    <td className="p-2 text-right font-mono">{fmtVnd(it.unitPrice)}</td>
                    <td className="p-2 text-right font-mono font-bold">{fmtVnd(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-right space-y-1">
              <div>Trước thuế: <strong className="font-mono">{fmtVnd(netRevenueAfterDiscount)}</strong></div>
              <div>VAT ({vatRate}%): <strong className="font-mono">{fmtVnd(vatAmount)}</strong></div>
              <div className="text-base text-blue-700 font-extrabold font-mono">
                Tổng cộng: {fmtVnd(grandTotalPayment)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
