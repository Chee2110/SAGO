'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { exportToCsv } from '@/lib/exportUtils';
import { catalogApi, DrawingItemMatchResult, DrawingMatchResponse } from '@/lib/productStore';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  Layers,
  Loader2,
  Play,
  ShoppingCart,
  Sparkles,
  UploadCloud,
  AlertTriangle,
  Image as ImageIcon,
} from 'lucide-react';

interface BosolHealth {
  status: string;
  ollamaOnline?: boolean;
  visionModel?: string;
  catalogProductsCount?: number;
  pairedSamplesCount?: number;
  visualSignaturesCount?: number;
}

interface BosolBomRow {
  stt: number;
  code: string;
  name: string;
  brand: string;
  color: string;
  dimensions: string;
  imageUrl?: string;
  barLengthM: number;
  bars: number;
  unitWeightKgM: number;
  weightKg: number;
  unitPricePerKg: number;
  unitPricePerBar: number;
  amountVnd: number;
  confidence: number;
}

interface BosolAnalyzeResponse {
  status: string;
  analysisMode: string;
  filename: string;
  fileMd5: string;
  pageCount: number;
  isCadDrawing: boolean;
  usedVlmCache?: boolean;
  engine: string;
  confidenceScore: number;
  processingSeconds: number;
  pageImages: string[];
  visualMatches: Array<{
    code: string;
    brand: string;
    name: string;
    weight_kg_m?: number;
    dimensions_raw?: string;
    image_url?: string;
    similarity: number;
  }>;
  vlmRawText: string;
  reportMarkdown: string;
  titleBlock: {
    drawingName?: string;
    drawingNumber?: string;
    customerName?: string;
    author?: string;
    material?: string;
    poNumber?: string;
  };
  structured?: {
    specs?: Record<string, unknown>;
    bendingRows?: Array<{
      stt: number;
      symbol: string;
      title: string;
      r_mm: number;
      sl: number;
      arc_mm: number;
      leg_mm: number;
      bill_m: number;
      unit_price: number;
      amount_vnd: number;
    }>;
    bomRows?: BosolBomRow[];
    totals?: {
      totalBendingSets?: number;
      totalBendingM?: number;
      bendingAmountVnd?: number;
      totalBars?: number;
      totalWeightKg?: number;
      materialAmountVnd?: number;
      assemblyAmountVnd?: number;
      subtotalVnd?: number;
      vat10Vnd?: number;
      vat8Vnd?: number;
      grandTotalVnd?: number;
    };
  };
  extractedItems: Array<Record<string, unknown>>;
}

const PIPELINE_STEPS = [
  '1. Nhận tệp Bản vẽ CAD (PDF) / Ảnh mặt cắt',
  '2. Xoay ngang 90° & Cắt vùng làm việc 85%',
  '3. Qwen2.5-VL đọc nét chữ AutoCAD & Công thức phôi',
  '4. Đối chiếu 6.979 mã Catalogue & Mặt cắt',
  '5. Python tính BOM + Nhân công uốn + VAT',
];

export default function DrawingMultiPageUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [health, setHealth] = useState<BosolHealth | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<BosolAnalyzeResponse | null>(null);
  const [matchSummary, setMatchSummary] = useState<DrawingMatchResponse['summary'] | null>(null);
  const [bomMatchMap, setBomMatchMap] = useState<Record<string, DrawingItemMatchResult>>({});

  useEffect(() => {
    fetch('/api/bosol/health')
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth({ status: 'offline', ollamaOnline: false }));

    try {
      const saved = localStorage.getItem('sago_bosol_latest_drawing');
      if (saved) {
        const parsed = JSON.parse(saved) as BosolAnalyzeResponse;
        if (parsed && parsed.filename) {
          setAnalysis(parsed);
          setStepIndex(4);
        }
      }
    } catch {}
  }, []);

  const runRealBosolAnalysis = async (file: File) => {
    setSelectedFile(file);
    setErrorMsg(null);
    setIsProcessing(true);
    setStepIndex(0);

    const timers = [
      setTimeout(() => setStepIndex(1), 600),
      setTimeout(() => setStepIndex(2), 1800),
      setTimeout(() => setStepIndex(3), 4200),
    ];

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
        throw new Error(data.detail || `Lỗi phân tích bản vẽ (HTTP ${res.status})`);
      }

      // Đối chiếu trực tiếp với TOÀN BỘ 4.798 mã & 22.792 biến thể màu trên PostgreSQL SAGO
      const rawExtracted = (data.extractedItems || []) as Array<Record<string, unknown>>;
      const rawBomRows = ((data.structured?.bomRows || []) as Array<Record<string, unknown>>);
      const sourceForMatch = rawBomRows.length > 0 ? rawBomRows : rawExtracted;

      let matchRes: DrawingMatchResponse | null = null;
      try {
        if (sourceForMatch.length > 0) {
          matchRes = await catalogApi.matchDrawingItems(
            sourceForMatch.map((row, idx) => ({
              key: String(idx),
              sku: String(row.code || row.skuMatch || ''),
              name: String(row.name || row.productName || ''),
              color: String(row.color || ''),
              qty: Number(row.bars ?? row.orderQty ?? 1),
              brand: String(row.brand || ''),
            })),
          );
        }
      } catch {
        matchRes = null;
      }

      const nextBomMap: Record<string, DrawingItemMatchResult> = {};
      if (matchRes) {
        matchRes.results.forEach((r) => {
          nextBomMap[r.key] = r;
        });
        setMatchSummary(matchRes.summary);
        setBomMatchMap(nextBomMap);
      } else {
        setMatchSummary(null);
        setBomMatchMap({});
      }

      const enrichedItems = rawExtracted.map((item: Record<string, unknown>, idx: number) => {
        const m = nextBomMap[String(idx)];
        const found = m?.matchedItem;
        return {
          ...item,
          sourceType: found ? 'IN_WAREHOUSE' : 'MARKET_STANDARD',
          sourceTypeName: m ? m.recommendation : 'Mã Catalogue thị trường',
          sagoStockQty: found?.stockQty ?? 0,
          sagoMatch: m || null,
        };
      });

      const finalData: BosolAnalyzeResponse = {
        ...data,
        extractedItems: enrichedItems,
      };

      setAnalysis(finalData);
      setStepIndex(4);
      localStorage.setItem('sago_bosol_latest_drawing', JSON.stringify(finalData));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi không xác định khi bóc tách bản vẽ.');
      setStepIndex(-1);
    } finally {
      timers.forEach(clearTimeout);
      setIsProcessing(false);
    }
  };

  const buildDrawingTransferPayload = () => {
    if (!analysis) return null;
    return {
      customerName: analysis.titleBlock?.customerName || 'Khách hàng theo bản vẽ CAD',
      poNumber: analysis.titleBlock?.poNumber || `PO-BV-${analysis.fileMd5.toUpperCase()}`,
      deliveryAddress: 'Theo địa chỉ giao hàng công trình',
      slaDeliveryDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      notes: analysis.titleBlock?.drawingName || '',
      materialSystem: analysis.titleBlock?.material || '',
      items: analysis.extractedItems || [],
      fileName: analysis.filename,
      confidenceScore: Math.round((analysis.confidenceScore || 0.96) * 100),
      source: 'BOSOL_AI_DRAWING',
    };
  };

  const handlePushToOrder = () => {
    const payload = buildDrawingTransferPayload();
    if (!payload) return;
    localStorage.setItem('sago_ai_extracted_order', JSON.stringify(payload));
    router.push('/orders/create?fromAi=1');
  };

  const handlePushToQuote = () => {
    const payload = buildDrawingTransferPayload();
    if (!payload) return;
    localStorage.setItem('sago_ai_extracted_quote', JSON.stringify(payload));
    router.push('/crm/quotes/create?fromAi=1');
  };

  const bomRows = analysis?.structured?.bomRows || [];
  const bendingRows = analysis?.structured?.bendingRows || [];
  const totals = analysis?.structured?.totals;
  const visualMatches = analysis?.visualMatches || [];

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto pb-20">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#4338CA] text-white flex items-center justify-center shadow-md shrink-0">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">
                Upload &amp; Bóc Tách Bản Vẽ Kỹ Thuật Thực Tế (SAGO × BOSOL Vision AI)
              </h1>
              {health?.status === 'healthy' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap inline-flex items-center gap-1">
                  <Cpu className="w-3 h-3" />
                  <span>
                    BOSOL AI Online • {health.visionModel} •{' '}
                    {(health.catalogProductsCount || 0).toLocaleString('vi-VN')} Catalogue
                  </span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap">
                  Đang kiểm tra BOSOL Engine (Port 8001)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tải lên Bản vẽ CAD (.PDF) hoặc Ảnh mặt cắt (.PNG/.JPG) để tự động xoay chuẩn 90°, đọc nét AutoCAD bằng Qwen2.5-VL, đối chiếu 6.979 mã Catalogue &amp; tính BOM bằng Python
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {bomRows.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  `SAGO-BOSOL-BOM-${analysis?.fileMd5 || 'export'}`,
                  ['STT', 'Mã hàng', 'Tên hàng', 'Thương hiệu', 'Cây (m)', 'SL (cây)', 'Đơn trọng (kg/m)', 'Tổng Kg', 'Thành tiền (VNĐ)'],
                  bomRows.map((b) => [
                    b.stt,
                    b.code,
                    b.name,
                    b.brand,
                    b.barLengthM,
                    b.bars,
                    b.unitWeightKgM,
                    b.weightKg,
                    b.amountVnd,
                  ]),
                )
              }
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-700" />
              <span>Xuất BOM CSV</span>
            </button>
          )}

          {analysis && (
            <>
              <button
                type="button"
                onClick={handlePushToOrder}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Chuyển thành Đơn hàng</span>
              </button>
              <button
                type="button"
                onClick={handlePushToQuote}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Chuyển thành Báo giá</span>
              </button>
            </>
          )}

          <Link
            href="/drawings/review"
            className="px-4 py-2 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mở Dual-Screen Review</span>
          </Link>
        </div>
      </div>

      {/* 2. VÙNG KÉO THẢ FILE THẬT & TIẾN TRÌNH 5 BƯỚC BOSOL */}
      <div className="sago-white-surface rounded-2xl p-6 space-y-5 border border-slate-200/80">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) runRealBosolAnalysis(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`p-7 rounded-2xl border-2 border-dashed transition text-center cursor-pointer ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50/80'
              : 'border-indigo-300 bg-indigo-50/35 hover:bg-indigo-50/65'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) runRealBosolAnalysis(f);
              e.target.value = '';
            }}
          />

          {isProcessing ? (
            <div className="space-y-2">
              <Loader2 className="w-10 h-10 text-indigo-600 mx-auto animate-spin" />
              <div className="text-sm font-extrabold text-indigo-900">
                BOSOL Vision AI đang đọc &amp; bóc tách file: {selectedFile?.name}...
              </div>
              <div className="text-xs text-slate-600">
                Đang tiền xử lý xoay ngang bản vẽ CAD, chạy Qwen2.5-VL 7B và tra cứu 6.979 mã Catalogue
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <UploadCloud className="w-10 h-10 text-indigo-600 mx-auto" />
              <div className="text-sm font-extrabold text-slate-900">
                Kéo thả hoặc bấm để chọn Bản vẽ CAD (.PDF) hoặc Ảnh bản vẽ / Ảnh mặt cắt (.PNG, .JPG)
              </div>
              <div className="text-xs text-slate-500">
                {analysis ? (
                  <>
                    Tệp vừa bóc tách:{' '}
                    <strong className="text-indigo-700 font-mono">{analysis.filename}</strong> (
                    {analysis.pageCount} trang • xử lý trong{' '}
                    <strong>{analysis.processingSeconds}s</strong> • Độ tin cậy{' '}
                    <strong>{Math.round(analysis.confidenceScore * 100)}%</strong>)
                  </>
                ) : (
                  'Chạy trực tiếp trên bộ máy BOSOL AI nhân bản nội bộ (không cần gửi dữ liệu ra ngoài)'
                )}
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 5-STEP BOSOL PIPELINE */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {PIPELINE_STEPS.map((label, idx) => {
            const done = idx <= stepIndex;
            const active = isProcessing && idx === stepIndex;
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${
                  active
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                    : done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                {active ? (
                  <Loader2 className="w-4 h-4 shrink-0 text-indigo-600 animate-spin" />
                ) : (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`}
                  />
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. KẾT QUẢ THẬT TỪ BOSOL AI: ẢNH BẢN VẼ ĐÃ XOAY CHUẨN + BẢNG BOM & NHÂN CÔNG */}
      {analysis && (
        <div className="space-y-5">
          {/* Preview ảnh bản vẽ chuẩn hóa + Tóm tắt giá trị */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 sago-white-surface rounded-2xl p-4 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-indigo-600" />
                  <span>Bản vẽ đã chuẩn hóa góc xoay (BOSOL Preprocessor)</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                  {analysis.pageCount} trang • {analysis.analysisMode}
                </span>
              </div>

              {analysis.pageImages?.length > 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-950/95 p-2 overflow-hidden flex items-center justify-center min-h-[280px] max-h-[420px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={analysis.pageImages[0]}
                    alt={analysis.filename}
                    className="max-h-[400px] w-auto object-contain rounded-lg"
                  />
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">Không có ảnh xem trước</div>
              )}
            </div>

            <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 border border-slate-200/80 space-y-4">
              <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Thông tin Bóc tách &amp; Tổng hợp Dự toán (Python Engine)</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500">Khách hàng / Hạng mục</div>
                  <div className="font-extrabold text-slate-900 mt-0.5">
                    {analysis.titleBlock?.customerName || 'Theo bản vẽ'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500">Hệ nhôm / Vật liệu</div>
                  <div className="font-extrabold text-teal-800 mt-0.5">
                    {analysis.titleBlock?.material || 'Theo bản vẽ'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div className="text-blue-700 font-semibold">Tổng Vật tư BOM</div>
                  <div className="text-base font-extrabold text-blue-900 mt-0.5">
                    {(totals?.totalBars || bomRows.length).toLocaleString('vi-VN')} cây •{' '}
                    {(totals?.totalWeightKg || 0).toLocaleString('vi-VN')} kg
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-emerald-700 font-semibold">Tổng thanh toán dự kiến (gồm VAT)</div>
                  <div className="text-base font-extrabold text-emerald-900 mt-0.5">
                    {(totals?.grandTotalVnd || 0).toLocaleString('vi-VN')} ₫
                  </div>
                </div>
              </div>

              {analysis.vlmRawText && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 max-h-[175px] overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Thông số Qwen2.5-VL đọc trực tiếp từ Bản vẽ:
                  </div>
                  <pre className="whitespace-pre-wrap text-[11px] text-slate-800 font-sans leading-relaxed">
                    {analysis.vlmRawText}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Nếu có kết quả Visual Profile Matcher (ảnh mặt cắt) */}
          {visualMatches.length > 0 && (
            <div className="sago-white-surface rounded-2xl p-5 border border-teal-200 space-y-3">
              <div className="font-extrabold text-sm text-teal-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>Kết quả Nhận diện Ảnh Mặt cắt (Visual Matcher — 6.979 Mặt cắt Catalogue)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {visualMatches.slice(0, 5).map((vm, idx) => (
                  <div
                    key={`${vm.code}-${idx}`}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
                  >
                    {vm.image_url && (
                      <div className="h-24 bg-white rounded-lg border border-slate-200 flex items-center justify-center p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={vm.image_url}
                          alt={vm.code}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono font-extrabold text-indigo-700">{vm.code}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10.5px]">
                        {(vm.similarity * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="font-bold text-slate-800 line-clamp-2">{vm.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {vm.brand} • {vm.weight_kg_m || 0} kg/m
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tổng hợp Đối chiếu Kho SAGO (4.798 mã & 22.792 biến thể màu) */}
          {matchSummary && (
            <div className="sago-white-surface rounded-2xl p-4 border border-teal-200 bg-gradient-to-r from-teal-50/60 via-white to-blue-50/40 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-sm text-teal-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>Gợi ý theo Tồn kho Thực tế SAGO (Đối chiếu toàn bộ 4.798 mã / 22.792 màu)</span>
                </div>
                <span className="text-xs font-extrabold text-emerald-700 tabular-nums">
                  Dự toán theo giá kho SAGO: {matchSummary.estimatedTotalSellValue.toLocaleString('vi-VN')} ₫
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-500">Tổng dòng bóc tách</div>
                  <div className="text-base font-extrabold text-slate-900">{matchSummary.totalLines}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-emerald-700 font-semibold">Đủ hàng xuất kho</div>
                  <div className="text-base font-extrabold text-emerald-800">{matchSummary.enoughStock}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-amber-700 font-semibold">Thiếu số lượng</div>
                  <div className="text-base font-extrabold text-amber-800">{matchSummary.shortageLines}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-rose-700 font-semibold">Hết hàng</div>
                  <div className="text-base font-extrabold text-rose-800">{matchSummary.outOfStockLines}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-indigo-700 font-semibold">Chưa có đúng mã</div>
                  <div className="text-base font-extrabold text-indigo-800">{matchSummary.notFound}</div>
                </div>
              </div>
            </div>
          )}

          {/* Bảng Dự trù Vật tư BOM (Phần II) */}
          {bomRows.length > 0 && (
            <div className="sago-white-surface rounded-2xl overflow-hidden border border-slate-200/80">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Bảng Dự trù Vật tư BOM &amp; Gợi ý Kho SAGO ({bomRows.length} mã vật tư)
                  </h2>
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  Tổng vật tư: {(totals?.materialAmountVnd || 0).toLocaleString('vi-VN')} ₫
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3">STT</th>
                      <th className="p-3">Mặt cắt</th>
                      <th className="p-3">Mã hàng</th>
                      <th className="p-3">Tên thanh nhôm / Vật tư</th>
                      <th className="p-3">Thương hiệu</th>
                      <th className="p-3 text-right">SL (cây)</th>
                      <th className="p-3 text-right">Đơn trọng</th>
                      <th className="p-3 text-right">Tổng Kg</th>
                      <th className="p-3 text-right">Thành tiền (VNĐ)</th>
                      <th className="p-3 min-w-[240px]">Tồn kho &amp; Gợi ý SAGO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bomRows.map((b, idx) => {
                      const m = bomMatchMap[String(idx)];
                      return (
                      <tr key={`${b.stt}-${b.code}`} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-600">{b.stt}</td>
                        <td className="p-3">
                          {b.imageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={b.imageUrl}
                              alt={b.code}
                              className="w-10 h-10 object-contain bg-white rounded border border-slate-200 p-0.5"
                            />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="p-3 font-mono font-extrabold text-indigo-700 whitespace-nowrap">
                          {b.code}
                        </td>
                        <td className="p-3 font-bold text-slate-900">{b.name}</td>
                        <td className="p-3 text-slate-700">{b.brand}</td>
                        <td className="p-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {b.bars} cây ({b.barLengthM}m)
                        </td>
                        <td className="p-3 text-right font-mono text-slate-700 whitespace-nowrap">
                          {b.unitWeightKgM} kg/m
                        </td>
                        <td className="p-3 text-right font-bold text-teal-800 whitespace-nowrap">
                          {b.weightKg.toLocaleString('vi-VN')} kg
                        </td>
                        <td className="p-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {b.amountVnd.toLocaleString('vi-VN')} ₫
                        </td>
                        <td className="p-3 text-[11px] space-y-1">
                          {!m ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <>
                              <div>
                                {m.stockStatus === 'ENOUGH' && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold whitespace-nowrap">
                                    Đủ hàng • Tồn {(m.matchedItem?.stockQty || 0).toLocaleString('vi-VN')} {m.matchedItem?.uom}
                                  </span>
                                )}
                                {m.stockStatus === 'PARTIAL' && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold whitespace-nowrap">
                                    Thiếu {m.shortageQty.toLocaleString('vi-VN')} {m.matchedItem?.uom}
                                  </span>
                                )}
                                {m.stockStatus === 'OUT_OF_STOCK' && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold whitespace-nowrap">
                                    Hết hàng trong kho
                                  </span>
                                )}
                                {m.stockStatus === 'NOT_FOUND' && (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold whitespace-nowrap">
                                    Chưa có đúng mã
                                  </span>
                                )}
                              </div>
                              <div className="text-slate-600 leading-snug">{m.recommendation}</div>
                              {m.suggestions.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {m.suggestions.slice(0, 3).map((s) => (
                                    <Link
                                      key={s.id}
                                      href={`/products/new?edit=${encodeURIComponent(s.id)}`}
                                      title={`${s.name} • Tồn: ${s.stockQty.toLocaleString('vi-VN')} ${s.uom} • Giá: ${s.sellPrice.toLocaleString('vi-VN')} ₫`}
                                      className="px-1.5 py-0.5 rounded bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 font-mono font-bold text-[10px] whitespace-nowrap"
                                    >
                                      {s.code} ({s.stockQty.toLocaleString('vi-VN')})
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bảng Nhân công uốn vòm (Phần I) */}
          {bendingRows.length > 0 && (
            <div className="sago-white-surface rounded-2xl overflow-hidden border border-slate-200/80">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Bảng Nhân công Uốn vòm / Gia công ({bendingRows.length} hạng mục)
                  </h2>
                </div>
                <span className="text-xs font-bold text-amber-800">
                  Tổng nhân công uốn: {(totals?.bendingAmountVnd || 0).toLocaleString('vi-VN')} ₫
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3">Ký hiệu</th>
                      <th className="p-3">Hạng mục gia công</th>
                      <th className="p-3 text-right">Bán kính R</th>
                      <th className="p-3 text-right">SL (bộ)</th>
                      <th className="p-3 text-right">Cung lốc (mm)</th>
                      <th className="p-3 text-right">Chiều dài tính tiền</th>
                      <th className="p-3 text-right">Thành tiền (VNĐ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bendingRows.map((br) => (
                      <tr key={`${br.stt}-${br.symbol}`} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-extrabold text-amber-700">{br.symbol}</td>
                        <td className="p-3 font-bold text-slate-900">{br.title}</td>
                        <td className="p-3 text-right font-mono">{br.r_mm} mm</td>
                        <td className="p-3 text-right font-bold">{br.sl}</td>
                        <td className="p-3 text-right font-mono">
                          {br.arc_mm.toLocaleString('vi-VN')} mm
                        </td>
                        <td className="p-3 text-right font-extrabold text-indigo-700">
                          {br.bill_m} m
                        </td>
                        <td className="p-3 text-right font-extrabold text-slate-900">
                          {br.amount_vnd.toLocaleString('vi-VN')} ₫
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
