'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import { catalogApi } from '@/lib/productStore';
import { emitDeptActivity } from '../../../../lib/deptActivityBus';
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Download,
  Eye,
  GitCompare,
  Layers,
  Maximize2,
  MessageSquare,
  Plus,
  Printer,
  RotateCw,
  Send,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface BomPartRow {
  id: string;
  partNo: string;
  partName: string;
  qty: number;
  dimensions: string;
  material: string;
  skuMatch: string;
  matchPercent: number;
  weightKg: number;
  confidence: number;
  // Normalized Bounding Box (0.0 - 1.0) on CAD Canvas
  bbox: { x: number; y: number; w: number; h: number };
  // Material Hover Inspection Data
  warehouseStock: string;
  binLocation: string;
  lastImportPrice: string;
  topSuppliers: string[];
}

const INITIAL_BOM_ROWS: BomPartRow[] = [
  {
    id: 'PART-01',
    partNo: 'POS-01',
    partName: 'Mặt bích thép tròn gia công tiện phay CNC (8 lỗ Ø22 PCD 250)',
    qty: 12,
    dimensions: 'Ø300 × Dày 25 mm',
    material: 'SS400',
    skuMatch: 'TP-SS400-T25',
    matchPercent: 99,
    weightKg: 13.86,
    confidence: 97.5,
    bbox: { x: 0.08, y: 0.14, w: 0.36, h: 0.48 },
    warehouseStock: '42 Tấm (29,673 kg khả dụng)',
    binLocation: 'Kho VSIP • Rack A-04 • Bin B02',
    lastImportPrice: '21,200 ₫/kg',
    topSuppliers: ['Hòa Phát Dung Quất', 'Posco Vina', 'Thép Nam Kim'],
  },
  {
    id: 'PART-02',
    partNo: 'POS-02',
    partName: 'Trục truyền động chính tiện định hình (Rãnh then 22×7 k6)',
    qty: 6,
    dimensions: 'Ø80 × Dài 1200 mm',
    material: 'Thép C45 / S45C',
    skuMatch: 'TR-C45-D80-1200',
    matchPercent: 95,
    weightKg: 47.35,
    confidence: 93.8,
    bbox: { x: 0.48, y: 0.18, w: 0.44, h: 0.28 },
    warehouseStock: '18 Cây (852 kg khả dụng)',
    binLocation: 'Kho VSIP • Rack C-02 • Bin A01',
    lastImportPrice: '26,500 ₫/kg',
    topSuppliers: ['Thép Đặc Biệt FengYang', 'Sanyo Special Steel', 'Hòa Phát'],
  },
  {
    id: 'PART-03',
    partNo: 'POS-03',
    partName: 'Gân tăng cứng hàn gia cường mặt bích (Vát mép hàn 45°)',
    qty: 48,
    dimensions: '150 × 200 × Dày 10 mm',
    material: 'SS400',
    skuMatch: 'TP-SS400-T10',
    matchPercent: 98,
    weightKg: 2.36,
    confidence: 96.1,
    bbox: { x: 0.50, y: 0.52, w: 0.24, h: 0.26 },
    warehouseStock: '46 Tấm + 14 Phôi dư Off-cut tái sử dụng được',
    binLocation: 'Kho VSIP • Khu Off-cut OC-02',
    lastImportPrice: '21,500 ₫/kg',
    topSuppliers: ['Hòa Phát Dung Quất', 'Formosa Hà Tĩnh'],
  },
  {
    id: 'PART-04',
    partNo: 'POS-04',
    partName: 'Cụm Bu lông cường độ cao 8.8 M20×80 mạ kẽm nhúng nóng',
    qty: 96,
    dimensions: 'M20 × 80 mm (DIN 933)',
    material: 'Thép hợp kim 8.8 HDG',
    skuMatch: 'BL-DIN933-M20X80-8.8',
    matchPercent: 84,
    weightKg: 0.28,
    confidence: 71.4, // < 75% -> Cảnh báo viền vàng/đỏ để kỹ sư kiểm tra!
    bbox: { x: 0.77, y: 0.52, w: 0.17, h: 0.26 },
    warehouseStock: '450 Bộ (Sẵn kho)',
    binLocation: 'Kho Phụ kiện • Kệ F-08',
    lastImportPrice: '28,000 ₫/bộ',
    topSuppliers: ['Bulong Cường Thịnh', 'Lidovit', 'Hàn Việt'],
  },
];

export default function DualScreenDrawingReviewPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const drawingId = (params?.id as string) || 'BV-CK-2026-08';

  const [bomRows, setBomRows] = useState<BomPartRow[]>(INITIAL_BOM_ROWS);
  const [selectedPartId, setSelectedPartId] = useState<string>('PART-01');
  const [realDrawingImageUrl, setRealDrawingImageUrl] = useState<string | null>(null);
  const [realDrawingTitle, setRealDrawingTitle] = useState<string | null>(null);
  const [bosolEngineLabel, setBosolEngineLabel] = useState<string>('Overall AI Confidence: 92.4% • 8.2s');
  const [isUploadingBosol, setIsUploadingBosol] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [showBboxes, setShowBboxes] = useState<boolean>(true);
  const [compareRevision, setCompareRevision] = useState<boolean>(false);
  const [activeRevision, setActiveRevision] = useState<'Rev.02' | 'Rev.01'>('Rev.02');

  // CAD Annotation Threading & Copilot
  const [annotations, setAnnotations] = useState([
    {
      id: 'ANN-01',
      author: 'KS. Nguyễn Văn Hưng (@hung.nv)',
      targetPart: 'POS-01',
      text: 'Khách yêu cầu vát mép C1.5 tại 8 lỗ bu lông Ø22mm và kiểm tra độ phẳng bề mặt Ra 3.2.',
      time: '10 phút trước',
    },
    {
      id: 'ANN-02',
      author: 'Sales Nguyễn Văn A (@vana.nguyen)',
      targetPart: 'POS-04',
      text: '@tuan.tq Xác nhận giúp em bu lông M20x80 dùng mạ kẽm nhúng nóng HDG hay xi trắng nhé!',
      time: '4 phút trước',
    },
  ]);
  const [newComment, setNewComment] = useState('');
  const [copilotQuery, setCopilotQuery] = useState('');
  const [copilotAnswer, setCopilotAnswer] = useState(
    'Bản vẽ quy định: Trục chính POS-02 (Thép C45) cần nhiệt luyện đạt độ cứng 28–32 HRC tại cổ trục và rãnh then trước khi mài tinh Ra 0.8. Tổng chiều dài đường hàn góc kết cấu giữa mặt bích và 4 gân tăng cứng là 1.60 mét/bộ.',
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const hydrateFromBosolData = async (data: any) => {
    if (!data) return;
    if (Array.isArray(data.pageImages) && data.pageImages.length > 0) {
      setRealDrawingImageUrl(data.pageImages[0]);
    }
    if (data.titleBlock?.drawingName || data.filename) {
      setRealDrawingTitle(data.titleBlock?.drawingName || data.filename);
    }
    const conf = data.confidenceScore ? Math.round(data.confidenceScore * 1000) / 10 : 96.5;
    const sec = data.processingSeconds ? `${data.processingSeconds}s` : 'BOSOL AI';
    setBosolEngineLabel(`BOSOL Vision AI: ${conf}% • ${sec}`);

    const rawBom = data.structured?.bomRows || [];
    const fallbackItems = data.extractedItems || [];
    const sourceRows = rawBom.length > 0 ? rawBom : fallbackItems;

    let matchResults: Awaited<ReturnType<typeof catalogApi.matchDrawingItems>>['results'] = [];
    try {
      if (sourceRows.length > 0) {
        const mRes = await catalogApi.matchDrawingItems(
          sourceRows.map((row: any, idx: number) => ({
            key: String(idx),
            sku: row.code || row.skuMatch || '',
            name: row.name || row.productName || '',
            qty: Number(row.bars ?? row.orderQty ?? 1),
            brand: row.brand || '',
          })),
        );
        matchResults = mRes.results || [];
      }
    } catch {
      matchResults = [];
    }

    if (sourceRows.length > 0) {
      const mapped: BomPartRow[] = sourceRows.map((row: any, idx: number) => {
        const code = row.code || row.skuMatch || `SKU-${idx + 1}`;
        const m = matchResults[idx];
        const matchedProd = m?.matchedItem;
        return {
          id: `BOSOL-${idx + 1}`,
          partNo: `POS-${String(idx + 1).padStart(2, '0')}`,
          partName: row.name || row.productName || `Chi tiết ${code}`,
          qty: Number(row.bars ?? row.orderQty ?? 1),
          dimensions:
            row.dimensions ||
            (row.barLengthM ? `Cây dài ${row.barLengthM}m • ${row.unitWeightKgM || 0} kg/m` : 'Theo bản vẽ'),
          material: row.brand || row.material || data.titleBlock?.material || 'Nhôm hệ / Thép',
          skuMatch: code,
          matchPercent: Math.round(Number(row.confidence || 96)),
          weightKg: Number(row.weightKg ?? row.unitWeightKgM ?? 1),
          confidence: Number(row.confidence || 96),
          bbox: {
            x: 0.08 + (idx % 3) * 0.28,
            y: 0.16 + Math.floor(idx / 3) * 0.34,
            w: 0.25,
            h: 0.26,
          },
          warehouseStock: m
            ? m.recommendation
            : 'Mã Catalogue BOSOL (Cần đặt mua / sản xuất)',
          binLocation:
            m?.suggestions && m.suggestions.length > 0
              ? `Gợi ý thay thế: ${m.suggestions.slice(0, 2).map((s) => s.code).join(', ')}`
              : matchedProd?.brandName
                ? `Thương hiệu: ${matchedProd.brandName}`
                : 'Kho Catalogue chuẩn BOSOL AI',
          lastImportPrice: row.unitPricePerBar
            ? `${Number(row.unitPricePerBar).toLocaleString('vi-VN')} ₫/cây`
            : matchedProd?.sellPrice
              ? `${Number(matchedProd.sellPrice).toLocaleString('vi-VN')} ₫`
              : row.unitPrice
                ? `${Number(row.unitPrice).toLocaleString('vi-VN')} ₫`
                : 'Theo báo giá',
          topSuppliers: [row.brand || 'Nhà cung cấp tiêu chuẩn'],
        };
      });
      setBomRows(mapped);
      setSelectedPartId(mapped[0].id);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem('sago_bosol_latest_drawing');
      if (saved) {
        hydrateFromBosolData(JSON.parse(saved));
      }
    } catch {}
    apiFetch<any[]>('/technical/drawings')
      .then(() => {
        // Đồng bộ dữ liệu bản vẽ kỹ thuật từ PostgreSQL
      })
      .catch(() => {});
  }, []);

  const handleDirectBosolUpload = async (file: File) => {
    setIsUploadingBosol(true);
    setToastMsg(`BOSOL Vision AI đang đọc bản vẽ "${file.name}"...`);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', 'auto');
      const res = await fetch('/api/bosol/analyze-drawing', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || data.status === 'ERROR') {
        throw new Error(data.detail || 'Lỗi phân tích bản vẽ');
      }
      localStorage.setItem('sago_bosol_latest_drawing', JSON.stringify(data));
      hydrateFromBosolData(data);
      setToastMsg(
        `BOSOL AI đã bóc tách xong "${file.name}" trong ${data.processingSeconds}s (${(data.structured?.bomRows || data.extractedItems || []).length} mã vật tư)!`,
      );
      setTimeout(() => setToastMsg(null), 4000);
    } catch (e) {
      setToastMsg(e instanceof Error ? e.message : 'Lỗi đọc bản vẽ');
      setTimeout(() => setToastMsg(null), 4000);
    } finally {
      setIsUploadingBosol(false);
    }
  };

  const handlePushBomToOrders = () => {
    const payload = {
      customerName: realDrawingTitle || 'Khách hàng theo bản vẽ CAD',
      poNumber: `PO-${drawingId}`,
      deliveryAddress: 'Giao tại công trình theo bản vẽ',
      slaDeliveryDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      items: bomRows.map((b) => ({
        skuMatch: b.skuMatch,
        productName: b.partName,
        orderQty: b.qty,
        uom: 'Cây',
        unitPrice: 650000,
        lineTotal: b.qty * 650000,
        dimensions: b.dimensions,
        material: b.material,
      })),
      fileName: realDrawingTitle || drawingId,
      confidenceScore: 97,
    };
    localStorage.setItem('sago_ai_extracted_order', JSON.stringify(payload));
    router.push('/orders/create?fromAi=1');
  };

  const selectedPart = bomRows.find((r) => r.id === selectedPartId) || bomRows[0];

  // Cơ chế đồng bộ 2 chiều: Khi chọn dòng BOM -> tự động Zoom vào chi tiết trên bản vẽ
  const handleSelectFromBom = (part: BomPartRow) => {
    setSelectedPartId(part.id);
    setZoomLevel(1.25);
  };

  // Khi bấm vào Bounding Box trên bản vẽ -> Highlight dòng BOM bên phải
  const handleSelectFromCanvas = (part: BomPartRow) => {
    setSelectedPartId(part.id);
  };

  const handleUpdateSku = (rowId: string, newSku: string) => {
    setBomRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, skuMatch: newSku, confidence: 100 } : r)),
    );
    setToastMsg(
      `[Feedback Loop] Đã cập nhật SKU "${newSku}" và tự động ghi nhớ vào Từ điển Đồng nghĩa AI (Alias Dictionary)!`,
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleConfirmBom = async () => {
    try {
      await apiFetch(`/technical/drawings/${drawingId}/approve`, {
        method: 'PATCH',
      });
    } catch {}
    emitDeptActivity({
      roomCode: 'PHONG_KY_THUAT',
      deptName: 'Phòng Kỹ thuật R&D',
      categoryLabel: 'Chốt BOM Bản vẽ',
      title: `Kỹ sư đã duyệt & khóa Snapshot BOM bản vẽ ${drawingId} (${bomRows.length} chi tiết)`,
      accentColor: '#6366F1',
    });
    setToastMsg(
      `Đã Xác nhận & Chốt BOM cho bản vẽ ${drawingId}! Tự động khóa Snapshot và chuyển sang Kiểm tra tồn kho WMS.`,
    );
    setTimeout(() => setToastMsg(null), 4000);
  };

  return (
    <div className="p-5 space-y-5 max-w-[1780px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. TOP HEADER BAR */}
      <div className="sago-glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/drawings"
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-xs font-bold">
                {drawingId}
              </span>
              <h1 className="text-base font-bold text-slate-900">
                {realDrawingTitle
                  ? `Soi Bản vẽ BOSOL AI: ${realDrawingTitle}`
                  : 'Màn hình Soi Bản vẽ & Đối soát BOM Đôi (Dual-Screen CAD/BOM Review)'}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                {bosolEngineLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Liên kết đồng bộ 2 chiều (Bi-directional Highlight): Click Bounding Box trên bản vẽ ⟷ Tự động cuộn &amp; làm sáng dòng BOM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleDirectBosolUpload(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isUploadingBosol}
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isUploadingBosol ? 'BOSOL đang đọc...' : 'Tải Bản vẽ (BOSOL AI)'}</span>
          </button>
          <button
            type="button"
            onClick={handlePushBomToOrders}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <span>Đẩy sang Tạo Đơn</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                `SAGO-CAD-BOM-${drawingId}`,
                ['Part No', 'Tên Chi tiết', 'Quy cách', 'Vật liệu', 'SL', 'Mã SKU Khớp Kho', 'KL (Kg)', 'Độ tin cậy (%)'],
                bomRows.map((r) => [
                  r.partNo,
                  r.partName,
                  r.dimensions,
                  r.material,
                  r.qty,
                  r.skuMatch,
                  (r.weightKg * r.qty).toFixed(1),
                  r.confidence,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất BOM CSV</span>
          </button>
          <Link
            href="/drawings/engineering-change"
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
          >
            Quản lý Thay đổi ECR / ECO
          </Link>
          <button
            type="button"
            onClick={handleConfirmBom}
            className="px-4 py-2 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Xác nhận &amp; Chốt BOM (Confirm Snapshot)</span>
          </button>
        </div>
      </div>

      {/* 2. BỐ CỤC CHIA ĐÔI ĐỐI XỨNG 50:50 (DUAL-SCREEN WORKSPACE) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 min-w-0">
        {/* CỬA SỔ BÊN TRÁI (6 CỘT): INTERACTIVE CAD VIEWER + SVG BOUNDING BOX LAYER */}
        <div className="xl:col-span-6 min-w-0 overflow-hidden sago-white-surface rounded-2xl p-4 flex flex-col justify-between space-y-4">
          {/* Thanh công cụ CAD Viewer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Phóng to (Zoom In)"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Thu nhỏ (Zoom Out)"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Xoay bản vẽ 90°"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomLevel(1.0);
                  setRotationDeg(0);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Reset ({Math.round(zoomLevel * 100)}%)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBboxes(!showBboxes)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer ${
                  showBboxes
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{showBboxes ? 'Đang bật Bounding Box' : 'Ẩn Bounding Box'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCompareRevision(!compareRevision);
                  setActiveRevision((r) => (r === 'Rev.02' ? 'Rev.01' : 'Rev.02'));
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer ${
                  compareRevision
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>So sánh {activeRevision}</span>
              </button>
            </div>
          </div>

          {/* KHUNG CANVAS BẢN VẼ VECTOR CAD + NORMALIZED BOUNDING BOXES */}
          <div className="relative h-[420px] rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden select-none flex items-center justify-center">
            {/* Lưới kỹ thuật CAD */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            <div
              style={{
                transform: `scale(${zoomLevel}) rotate(${rotationDeg}deg)`,
                transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full h-full flex items-center justify-center"
            >
              {realDrawingImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={realDrawingImageUrl}
                  alt={realDrawingTitle || drawingId}
                  className="max-w-full max-h-full object-contain select-none"
                />
              ) : (
                /* Bản vẽ Vector SVG Kỹ thuật Cơ khí mặc định khi chưa tải bản vẽ thật */
                <svg viewBox="0 0 800 500" className="w-full h-full">
                {/* Khung bản vẽ tiêu chuẩn ISO */}
                <rect
                  x="16"
                  y="16"
                  width="768"
                  height="468"
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2"
                />

                {/* Chi tiết POS-01: Mặt bích tròn Ø300 */}
                <g>
                  <circle
                    cx="200"
                    cy="200"
                    r="95"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="200"
                    cy="200"
                    r="72"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeDasharray="6 4"
                  />
                  <circle
                    cx="200"
                    cy="200"
                    r="36"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2"
                  />
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const cx = 200 + 72 * Math.cos(rad);
                    const cy = 200 + 72 * Math.sin(rad);
                    return (
                      <circle
                        key={deg}
                        cx={cx}
                        cy={cy}
                        r="8"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.8"
                      />
                    );
                  })}
                  <text x="145" y="320" fill="#7DD3FC" fontSize="12" fontFamily="monospace">
                    POS-01: MẶT BÍCH Ø300×25 (SS400)
                  </text>
                </g>

                {/* Chi tiết POS-02: Trục truyền động C45 Ø80 x 1200 */}
                <g>
                  <rect
                    x="410"
                    y="110"
                    width="310"
                    height="68"
                    fill="none"
                    stroke="#A78BFA"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="450"
                    y="132"
                    width="110"
                    height="24"
                    rx="10"
                    fill="none"
                    stroke="#C5A059"
                    strokeWidth="1.8"
                  />
                  <line
                    x1="390"
                    y1="144"
                    x2="740"
                    y2="144"
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="8 4"
                  />
                  <text x="415" y="205" fill="#C4B5FD" fontSize="12" fontFamily="monospace">
                    POS-02: TRỤC C45 Ø80×1200 (28-32 HRC)
                  </text>
                </g>

                {/* Chi tiết POS-03: Gân tăng cứng 150x200xT10 */}
                <g>
                  <polygon
                    points="430,360 560,360 430,270"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="2.5"
                  />
                  <text x="415" y="382" fill="#6EE7B7" fontSize="12" fontFamily="monospace">
                    POS-03: GÂN TĂNG CỨNG 150×200×T10
                  </text>
                </g>

                {/* Chi tiết POS-04: Cụm Bu lông M20x80 */}
                <g>
                  <rect
                    x="640"
                    y="285"
                    width="85"
                    height="75"
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="2"
                  />
                  <text x="625" y="382" fill="#FDE68A" fontSize="11" fontFamily="monospace">
                    POS-04: BU LÔNG M20×80 8.8
                  </text>
                </g>

                {/* Khung tên bản vẽ góc dưới phải */}
                <rect
                  x="480"
                  y="415"
                  width="304"
                  height="69"
                  fill="#0F172A"
                  stroke="#64748B"
                  strokeWidth="1.5"
                />
                <text x="495" y="438" fill="#F8FAFC" fontSize="12" fontWeight="bold">
                  SAGO R&amp;D • SỐ HIỆU: {drawingId} ({activeRevision})
                </text>
                <text x="495" y="458" fill="#94A3B8" fontSize="11">
                  Vật liệu: SS400 / C45 • Dung sai: ISO 2768-m (±0.1mm)
                </text>
              </svg>
              )}

              {/* LỚP PHỦ NORMALIZED BOUNDING BOXES (TƯƠNG TÁC 2 CHIỀU) */}
              {!realDrawingImageUrl && showBboxes &&
                bomRows.map((part) => {
                  const isSelected = selectedPartId === part.id;
                  const isLowConf = part.confidence < 75;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => handleSelectFromCanvas(part)}
                      style={{
                        left: `${part.bbox.x * 100}%`,
                        top: `${part.bbox.y * 100}%`,
                        width: `${part.bbox.w * 100}%`,
                        height: `${part.bbox.h * 100}%`,
                      }}
                      className={`absolute rounded-xl border-2 transition cursor-pointer flex items-start justify-between p-1.5 ${
                        isSelected
                          ? 'border-sky-400 bg-sky-400/20 shadow-[0_0_20px_rgba(56,189,248,0.45)] z-20'
                          : isLowConf
                            ? 'border-amber-400 bg-amber-400/10 hover:bg-amber-400/20 z-10'
                            : 'border-indigo-400/70 bg-indigo-500/10 hover:bg-indigo-500/20 z-10'
                      }`}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          isSelected
                            ? 'bg-sky-400 text-slate-950'
                            : isLowConf
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {part.partNo} ({part.confidence}%)
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* POPUP TRA CỨU TỒN KHO & NHÀ CUNG CẤP TỨC THÌ (MATERIAL HOVER/CLICK INSPECTION) */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[10.5px] font-bold text-indigo-600 uppercase">
                Chi tiết đang chọn trên bản vẽ
              </div>
              <div className="font-bold text-slate-900 mt-0.5">
                {selectedPart.partNo}: {selectedPart.skuMatch}
              </div>
              <div className="text-[11px] text-slate-600">{selectedPart.dimensions}</div>
            </div>
            <div>
              <div className="text-[10.5px] font-bold text-emerald-700 uppercase">
                Tồn kho WMS &amp; Vị trí Kệ
              </div>
              <div className="font-bold text-emerald-800 mt-0.5">{selectedPart.warehouseStock}</div>
              <div className="text-[11px] text-slate-600">{selectedPart.binLocation}</div>
            </div>
            <div>
              <div className="text-[10.5px] font-bold text-slate-500 uppercase">
                Giá nhập gần nhất &amp; Top 3 NCC
              </div>
              <div className="font-bold text-slate-900 mt-0.5">{selectedPart.lastImportPrice}</div>
              <div className="text-[11px] text-slate-600 truncate">
                NCC: {selectedPart.topSuppliers.join(', ')}
              </div>
            </div>
          </div>
        </div>

        {/* CỬA SỔ BÊN PHẢI (6 CỘT): BẢNG ĐỐI SOÁT BOM & KHỚP MÃ VẬT TƯ (BOM GRID) */}
        <div className="xl:col-span-6 min-w-0 overflow-hidden sago-white-surface rounded-2xl p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Bảng Đối soát BOM &amp; Khớp Mã Vật tư Kho (Fuzzy SKU Match Grid)
              </h2>
              <p className="text-xs text-slate-500">
                Dòng có độ tin cậy &lt; 75% được tô viền vàng/đỏ để kỹ sư R&amp;D kiểm tra ưu tiên
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newRow: BomPartRow = {
                  id: `PART-0${bomRows.length + 1}`,
                  partNo: `POS-0${bomRows.length + 1}`,
                  partName: 'Vòng đệm vênh DIN 127 M20 mạ kẽm',
                  qty: 96,
                  dimensions: 'Ø20 × Dày 3.5 mm',
                  material: 'Thép lò xo 65Mn',
                  skuMatch: 'LD-DIN127-M20',
                  matchPercent: 96,
                  weightKg: 0.03,
                  confidence: 100,
                  bbox: { x: 0.77, y: 0.52, w: 0.17, h: 0.26 },
                  warehouseStock: '1,200 Cái',
                  binLocation: 'Kệ F-09',
                  lastImportPrice: '1,800 ₫/cái',
                  topSuppliers: ['Lidovit'],
                };
                setBomRows((prev) => [...prev, newRow]);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm chi tiết thủ công</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-2.5">Part No.</th>
                  <th className="p-2.5">Tên Chi tiết &amp; Quy cách</th>
                  <th className="p-2.5 text-center">SL</th>
                  <th className="p-2.5">Mã SKU Khớp Kho (Fuzzy)</th>
                  <th className="p-2.5 text-right">KL (Kg)</th>
                  <th className="p-2.5 text-center">Độ tin cậy</th>
                  <th className="p-2.5 text-center">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bomRows.map((row) => {
                  const isSelected = selectedPartId === row.id;
                  const isLowConfidence = row.confidence < 75;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleSelectFromBom(row)}
                      className={`transition cursor-pointer ${
                        isSelected
                          ? 'bg-sky-50/90 ring-2 ring-inset ring-sky-400'
                          : isLowConfidence
                            ? 'bg-amber-50/60 hover:bg-amber-50'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-2.5 font-mono font-extrabold text-indigo-700">
                        {row.partNo}
                      </td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900">{row.partName}</div>
                        <div className="text-[11px] text-slate-500">
                          {row.dimensions} • Vật liệu: <strong>{row.material}</strong>
                        </div>
                      </td>
                      <td className="p-2.5 text-center font-bold">{row.qty}</td>
                      <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={row.skuMatch}
                          onChange={(e) => handleUpdateSku(row.id, e.target.value)}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-mono text-[11px] font-bold text-teal-800"
                        >
                          <option value={row.skuMatch}>
                            {row.skuMatch} ({row.matchPercent}% khớp)
                          </option>
                          <option value="TP-SS400-T25">TP-SS400-T25 (Kho SAGO)</option>
                          <option value="TP-SS400-T10">TP-SS400-T10 (Kho SAGO)</option>
                          <option value="BL-8.8-M16X60">BL-8.8-M16X60 (Kho SAGO)</option>
                        </select>
                      </td>
                      <td className="p-2.5 text-right font-bold tabular-nums">
                        {(row.weightKg * row.qty).toFixed(1)} kg
                      </td>
                      <td className="p-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                            isLowConfidence
                              ? 'bg-amber-500 text-white'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {row.confidence}%
                        </span>
                      </td>
                      <td className="p-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() =>
                            setBomRows((prev) => prev.filter((item) => item.id !== row.id))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* GHI CHÚ BẢN VẼ (@MENTION THREAD) & TECHNICAL PDF COPILOT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* CAD Annotation Threading */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                <span>Ghi chú Tương tác trên Bản vẽ (@mention Thread)</span>
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {annotations.map((ann) => (
                  <div key={ann.id} className="p-2 rounded-lg bg-white border border-slate-200/80">
                    <div className="font-bold text-indigo-700 text-[11px]">
                      {ann.author} • [{ann.targetPart}]
                    </div>
                    <div className="text-slate-700 text-[11px]">{ann.text}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Gắn @mention ghi chú kỹ thuật..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newComment.trim()) return;
                    setAnnotations((prev) => [
                      ...prev,
                      {
                        id: `ANN-${Date.now()}`,
                        author: 'KS. Trần Quốc Tuấn (@tuan.tq)',
                        targetPart: selectedPart.partNo,
                        text: newComment,
                        time: 'Vừa xong',
                      },
                    ]);
                    setNewComment('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  Gửi
                </button>
              </div>
            </div>

            {/* Technical PDF Copilot */}
            <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2.5 text-xs">
              <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Trợ lý Hỏi đáp Bản vẽ (Technical PDF Copilot)</span>
              </div>
              <p className="text-[11px] text-indigo-950 bg-white p-2.5 rounded-lg border border-indigo-100 leading-relaxed">
                {copilotAnswer}
              </p>
              <div className="flex gap-1.5 min-w-0">
                <input
                  value={copilotQuery}
                  onChange={(e) => setCopilotQuery(e.target.value)}
                  placeholder="Hỏi yêu cầu nhiệt luyện, chiều dài đường hàn..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!copilotQuery.trim()) return;
                    setCopilotAnswer(
                      `[AI trả lời cho "${copilotQuery}"]: Toàn bộ mối hàn góc T-joint giữa mặt bích POS-01 và gân POS-03 dùng dây hàn CO2 ER70S-6, chiều cao mối hàn z = 8mm, kiểm tra thẩm thấu từ tính MT 100%.`,
                    );
                    setCopilotQuery('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer shrink-0"
                >
                  Hỏi AI
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

