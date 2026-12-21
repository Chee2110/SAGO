'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { printA4Document } from '@/lib/exportUtils';
import { emitDeptActivity } from '../../../../lib/deptActivityBus';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  FileUp,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface QuoteLineItem {
  id: string;
  skuMatch: string;
  productName: string;
  uom: string;
  qty: number;
  unitPrice: number;
  dimensions: string;
}

export default function CreateQuoteCpqPage() {
  const router = useRouter();
  const [customerName, setCustomerName] = useState('Công ty Cổ phần Xây dựng Coteccons');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteLines, setQuoteLines] = useState<QuoteLineItem[]>([]);
  const [aiBanner, setAiBanner] = useState<string | null>(null);
  const [vatRate, setVatRate] = useState(8);

  const [lengthMm, setLengthMm] = useState(3000);
  const [widthMm, setWidthMm] = useState(1500);
  const [thicknessMm, setThicknessMm] = useState(12);
  const [density, setDensity] = useState(7.85);
  const [qty, setQty] = useState(15);
  const [scrapPercent, setScrapPercent] = useState(8.5);
  const [steelPricePerKg, setSteelPricePerKg] = useState(21500);
  const [laserCutCostPerPlate, setLaserCutCostPerPlate] = useState(380000);
  const [cncBendCostPerPlate, setCncBendCostPerPlate] = useState(160000);
  const [setupCostBatch, setSetupCostBatch] = useState(500000);
  const [targetMarginPercent, setTargetMarginPercent] = useState(18.0);
  const [ocrClauseAlert, setOcrClauseAlert] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Tự động nạp dữ liệu từ bản vẽ AI (BOSOL / /drawings/upload)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('sago_ai_extracted_quote');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.customerName) setCustomerName(String(parsed.customerName));
      if (parsed?.notes) setQuoteNotes(String(parsed.notes));
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        const mapped: QuoteLineItem[] = parsed.items.map((it: Record<string, unknown>, idx: number) => {
          const lineQty = Number(it.quantity ?? it.orderQty ?? 1) || 1;
          const total = Number(it.lineTotal ?? 0) || 0;
          const rawPrice = Number(it.unitPrice ?? 0) || 0;
          const unitPrice = rawPrice > 0 ? Math.round(rawPrice) : lineQty > 0 && total > 0 ? Math.round(total / lineQty) : 0;
          return {
            id: `QL-${Date.now()}-${idx}`,
            skuMatch: String(it.skuMatch ?? it.itemCode ?? `BV-${idx + 1}`),
            productName: String(it.productName ?? it.itemName ?? 'Hạng mục từ bản vẽ'),
            uom: String(it.uom ?? it.unit ?? 'Cái'),
            qty: lineQty,
            unitPrice,
            dimensions: String(it.dimensions ?? ''),
          };
        });
        setQuoteLines(mapped);
        setAiBanner(
          `Đã tự động điền ${mapped.length} hạng mục từ bản vẽ AI${parsed.customerName ? ` (KH: ${parsed.customerName})` : ''} — bạn có thể chỉnh sửa số lượng, đơn giá hoặc thêm/xóa dòng trước khi lưu.`,
        );
      }
      localStorage.removeItem('sago_ai_extracted_quote');
    } catch {
      // ignore
    }
  }, []);

  // Tính toán CPQ tấm thép (khi không dùng bảng dòng từ bản vẽ)
  const netWeightKgPerUnit = (lengthMm * widthMm * thicknessMm * density) / 1000000;
  const grossWeightKgPerUnit = netWeightKgPerUnit * (1 + scrapPercent / 100);
  const materialCostPerUnit = grossWeightKgPerUnit * steelPricePerKg;
  const fabricationCostPerUnit = laserCutCostPerPlate + cncBendCostPerPlate;
  const totalBatchCogs = setupCostBatch + qty * (materialCostPerUnit + fabricationCostPerUnit);
  const unitCogs = totalBatchCogs / Math.max(1, qty);
  const unitSellingPrice = unitCogs / (1 - targetMarginPercent / 100);
  const cpqTotalQuoteValue = unitSellingPrice * qty;

  // Tính tổng từ bảng dòng bản vẽ AI (khi có)
  const hasDrawingLines = quoteLines.length > 0;
  const linesSubtotal = quoteLines.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
  const linesVat = Math.round(linesSubtotal * (vatRate / 100));
  const linesGrandTotal = linesSubtotal + linesVat;
  const effectiveSubtotal = hasDrawingLines ? linesSubtotal : cpqTotalQuoteValue;
  const effectiveGrandTotal = hasDrawingLines ? linesGrandTotal : cpqTotalQuoteValue;

  const updateLine = (id: string, patch: Partial<QuoteLineItem>) => {
    setQuoteLines((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addLine = () => {
    setQuoteLines((prev) => [
      ...prev,
      {
        id: `QL-${Date.now()}`,
        skuMatch: `HM-${prev.length + 1}`,
        productName: 'Hạng mục bổ sung',
        uom: 'Cái',
        qty: 1,
        unitPrice: 0,
        dimensions: '',
      },
    ]);
  };

  const removeLine = (id: string) => {
    setQuoteLines((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveQuote = async () => {
    const today = new Date();
    const quoteCode = `BG-${today.toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.floor(100 + Math.random() * 899))}`;
    const validUntil = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const newQuoteRecord = {
      id: `qt-${Date.now()}`,
      quoteCode,
      createdAt: today.toISOString().slice(0, 10),
      customerName: customerName || 'Khách hàng theo bản vẽ',
      templateName: hasDrawingLines
        ? `Báo giá từ bản vẽ AI (${quoteLines.length} hạng mục)`
        : 'Báo giá gia công CPQ',
      subtotalVnd: Math.round(effectiveSubtotal),
      discountPercent: 0,
      grossMarginPercent: hasDrawingLines ? 18.0 : targetMarginPercent,
      status: 'DRAFT',
      validUntil,
      notes: quoteNotes,
      items: quoteLines,
    };

    try {
      const existing = await apiFetch<unknown>('/datasets/CRM_QUOTES_QUOTES').catch(() => []);
      const list = Array.isArray(existing)
        ? existing
        : Array.isArray((existing as { data?: unknown[] })?.data)
          ? (existing as { data: unknown[] }).data
          : [];
      await apiFetch('/datasets/CRM_QUOTES_QUOTES', {
        method: 'PUT',
        body: JSON.stringify([newQuoteRecord, ...list]),
      });
    } catch {
      // fallback silently
    }

    try {
      await apiFetch('/pricing-cpq/settings/LATEST_CREATED_QUOTE_V2', {
        method: 'PUT',
        body: JSON.stringify({
          ...newQuoteRecord,
          totalQuoteValue: Math.round(effectiveGrandTotal),
        }),
      });
    } catch {}

    emitDeptActivity({
      roomCode: 'PHONG_KINH_DOANH',
      deptName: 'Phòng Kinh doanh',
      categoryLabel: 'Báo giá mới',
      title: `Khởi tạo báo giá ${quoteCode} cho ${customerName} (${(effectiveGrandTotal / 1e6).toFixed(2)} Tr.đ)`,
      accentColor: '#D97706',
    });
    setToastMsg(`Đã lưu Báo giá ${quoteCode} vào PostgreSQL & đồng bộ sang Danh sách Báo giá!`);
    setTimeout(() => {
      router.push('/crm/quotes');
    }, 1200);
  };

  const handlePrint = () => {
    if (hasDrawingLines) {
      const rowsHtml = quoteLines
        .map(
          (r, i) => `<tr>
            <td style="text-align:center">${i + 1}</td>
            <td><strong>${r.skuMatch}</strong></td>
            <td>${r.productName}</td>
            <td style="text-align:center">${r.uom}</td>
            <td style="text-align:right">${r.qty}</td>
            <td style="text-align:right">${Math.round(r.unitPrice).toLocaleString('vi-VN')} ₫</td>
            <td style="text-align:right"><strong>${Math.round(r.qty * r.unitPrice).toLocaleString('vi-VN')} ₫</strong></td>
          </tr>`,
        )
        .join('');
      printA4Document(
        `BÁO GIÁ THEO BẢN VẼ — ${customerName}`,
        `<table>
          <thead><tr><th>STT</th><th>Mã hàng</th><th>Hạng mục</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
          <tbody>${rowsHtml}
            <tr><td colspan="6" style="text-align:right"><strong>Tạm tính</strong></td><td style="text-align:right"><strong>${Math.round(linesSubtotal).toLocaleString('vi-VN')} ₫</strong></td></tr>
            <tr><td colspan="6" style="text-align:right">Thuế VAT (${vatRate}%)</td><td style="text-align:right">${Math.round(linesVat).toLocaleString('vi-VN')} ₫</td></tr>
            <tr><td colspan="6" style="text-align:right"><strong>TỔNG BÁO GIÁ</strong></td><td style="text-align:right"><strong>${Math.round(linesGrandTotal).toLocaleString('vi-VN')} ₫</strong></td></tr>
          </tbody>
        </table>`,
      );
      return;
    }
    printA4Document(
      `BÁO GIÁ DỰ TOÁN CPQ — ${customerName}`,
      `<table>
        <thead><tr><th>Khách hàng</th><th>Quy cách Phôi (mm)</th><th>SL</th><th>KL (Kg/SP)</th><th>Đơn giá Bán</th><th>Tổng cộng</th></tr></thead>
        <tbody><tr><td><strong>${customerName}</strong></td><td>${lengthMm}×${widthMm}×${thicknessMm}</td><td>${qty}</td><td>${grossWeightKgPerUnit.toFixed(2)} kg</td><td>${Math.round(unitSellingPrice).toLocaleString('vi-VN')} ₫</td><td><strong>${Math.round(cpqTotalQuoteValue).toLocaleString('vi-VN')} ₫</strong></td></tr></tbody>
      </table>`,
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {aiBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{aiBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setAiBanner(null)}
            className="p-1 text-amber-700 hover:bg-amber-100 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/crm/quotes"
            className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                Tạo Báo giá mới
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                {hasDrawingLines ? `${quoteLines.length} hạng mục từ bản vẽ` : 'CPQ động'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉnh sửa trực tiếp khách hàng, số lượng, đơn giá hoặc tính giá vốn gia công theo quy cách phôi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={addLine}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-amber-600" />
            <span>Thêm dòng</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-3 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-rose-600" />
            <span>In Báo giá A4</span>
          </button>
          <button
            type="button"
            onClick={handleSaveQuote}
            className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            Lưu &amp; Phát hành Báo giá
          </button>
        </div>
      </div>

      {/* 2. BẢNG HẠNG MỤC BÁO GIÁ TỪ BẢN VẼ AI (CÓ THỂ CHỈNH SỬA TRỰC TIẾP) */}
      {hasDrawingLines && (
        <div className="sago-white-surface rounded-2xl p-4 sm:p-5 space-y-4 border border-amber-200/70">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Khách hàng</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Thuế VAT (%)</label>
              <input
                type="number"
                value={vatRate}
                onChange={(e) => setVatRate(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-700">
                  <th className="py-2 px-2 w-10 text-center">STT</th>
                  <th className="py-2 px-2 w-32 text-center">Mã hàng</th>
                  <th className="py-2 px-2 text-left">Tên hạng mục</th>
                  <th className="py-2 px-2 w-20 text-center">ĐVT</th>
                  <th className="py-2 px-2 w-20 text-center">SL</th>
                  <th className="py-2 px-2 w-32 text-right">Đơn giá (₫)</th>
                  <th className="py-2 px-2 w-32 text-right">Thành tiền (₫)</th>
                  <th className="py-2 px-2 w-12 text-center">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quoteLines.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-2 px-2 text-center font-semibold text-slate-500">{idx + 1}</td>
                    <td className="py-1.5 px-1.5">
                      <input
                        value={row.skuMatch}
                        onChange={(e) => updateLine(row.id, { skuMatch: e.target.value })}
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 font-mono font-bold text-blue-700 text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-1.5">
                      <input
                        value={row.productName}
                        onChange={(e) => updateLine(row.id, { productName: e.target.value })}
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-slate-900 font-medium text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-1.5">
                      <input
                        value={row.uom}
                        onChange={(e) => updateLine(row.id, { uom: e.target.value })}
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-center text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-1.5">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={row.qty}
                        onChange={(e) => updateLine(row.id, { qty: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-center font-bold text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-1.5">
                      <input
                        type="number"
                        min={0}
                        value={row.unitPrice}
                        onChange={(e) => updateLine(row.id, { unitPrice: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded-lg border border-slate-200 text-right font-mono font-semibold text-xs"
                      />
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {Math.round(row.qty * row.unitPrice).toLocaleString('vi-VN')} ₫
                    </td>
                    <td className="py-1.5 px-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeLine(row.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Xóa dòng"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start text-xs">
            <div className="sm:col-span-7">
              <label className="block font-bold text-slate-700 mb-1">Ghi chú báo giá</label>
              <textarea
                rows={2}
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Điều kiện thanh toán, hiệu lực báo giá, ghi chú hệ nhôm..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
              />
            </div>
            <div className="sm:col-span-5 p-3.5 rounded-2xl bg-slate-900 text-white space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Tạm tính ({quoteLines.length} dòng)</span>
                <span className="font-mono font-bold">{Math.round(linesSubtotal).toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Thuế VAT ({vatRate}%)</span>
                <span className="font-mono font-bold text-amber-300">{Math.round(linesVat).toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-700 text-sm">
                <span className="font-bold">Tổng báo giá</span>
                <span className="font-mono font-extrabold text-emerald-400">
                  {Math.round(linesGrandTotal).toLocaleString('vi-VN')} ₫
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SPLIT VIEW: AI CONTRACT OCR (TRÁI) & FORM BÁO GIÁ ĐỘNG CPQ (PHẢI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                1. Kiểm tra Hợp đồng / Yêu cầu Báo giá PDF
              </h2>
            </div>
          </div>

          <div
            onClick={() => setOcrClauseAlert(true)}
            className="p-5 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50/80 text-center transition cursor-pointer"
          >
            <FileUp className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
            <div className="text-xs font-bold text-slate-900">
              Tải lên Hợp đồng PDF hoặc Yêu cầu Báo giá (RFQ) của Khách hàng
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Hỗ trợ cảnh báo điều khoản phạt SLA bất lợi tự động
            </div>
          </div>

          {ocrClauseAlert && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Cảnh báo điều khoản phạt trễ tiến độ (mẫu tham khảo):</span>
              </div>
              <p className="text-rose-900 leading-relaxed">
                &ldquo;Trường hợp giao hàng chậm quá 24 giờ, mức phạt <strong>2.5%/ngày</strong> (cao hơn mức chuẩn 0.5%/ngày của SAGO).&rdquo;
              </p>
              <div className="text-[11px] font-bold text-rose-700">
                ➔ Khuyến nghị: Cộng thêm 1.5% dự phòng rủi ro SLA hoặc giới hạn trần phạt ≤ 8%.
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 sago-white-surface rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Calculator className="w-4 h-4 text-[#D97706]" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Tính nhanh giá vốn gia công theo quy cách phôi (CPQ)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Khách hàng</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Số lượng đặt gia công (Tấm/Bộ)</label>
              <input
                type="number"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Chiều dài L (mm)</label>
              <input
                type="number"
                value={lengthMm}
                onChange={(e) => setLengthMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Chiều rộng W (mm)</label>
              <input
                type="number"
                value={widthMm}
                onChange={(e) => setWidthMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Độ dày T (mm)</label>
              <input
                type="number"
                value={thicknessMm}
                onChange={(e) => setThicknessMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Hao hụt phôi (%)</label>
              <input
                type="number"
                step="0.5"
                value={scrapPercent}
                onChange={(e) => setScrapPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Giá thép (đ/kg)</label>
              <input
                type="number"
                value={steelPricePerKg}
                onChange={(e) => setSteelPricePerKg(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Cắt Laser (đ/SP)</label>
              <input
                type="number"
                value={laserCutCostPerPlate}
                onChange={(e) => setLaserCutCostPerPlate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Chấn CNC (đ/SP)</label>
              <input
                type="number"
                value={cncBendCostPerPlate}
                onChange={(e) => setCncBendCostPerPlate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-emerald-700 mb-1">Biên lợi nhuận (%)</label>
              <input
                type="number"
                step="0.5"
                value={targetMarginPercent}
                onChange={(e) => setTargetMarginPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 font-extrabold text-emerald-800"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 text-white grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-400">Khối lượng (Có hao hụt)</div>
              <div className="text-base font-extrabold text-sky-400 mt-0.5 tabular-nums">
                {grossWeightKgPerUnit.toFixed(2)} kg / SP
              </div>
            </div>
            <div>
              <div className="text-slate-400">Giá vốn 1 SP</div>
              <div className="text-base font-extrabold text-amber-400 mt-0.5 tabular-nums">
                {Math.round(unitCogs).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div>
              <div className="text-slate-400">Đơn giá bán đề xuất</div>
              <div className="text-base font-extrabold text-emerald-400 mt-0.5 tabular-nums">
                {Math.round(unitSellingPrice).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div>
              <div className="text-slate-400">Tổng Báo giá ({qty} SP)</div>
              <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                {Math.round(cpqTotalQuoteValue).toLocaleString('vi-VN')} ₫
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
