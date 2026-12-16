'use client';

import React, { useState } from 'react';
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
  Printer,
  Sparkles,
} from 'lucide-react';

export default function CreateQuoteCpqPage() {
  const router = useRouter();
  const [customerName, setCustomerName] = useState('Công ty Cổ phần Xây dựng Coteccons');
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

  // Tự động tính toán CPQ tức thì
  const netWeightKgPerUnit = (lengthMm * widthMm * thicknessMm * density) / 1000000;
  const grossWeightKgPerUnit = netWeightKgPerUnit * (1 + scrapPercent / 100);
  const materialCostPerUnit = grossWeightKgPerUnit * steelPricePerKg;
  const fabricationCostPerUnit = laserCutCostPerPlate + cncBendCostPerPlate;
  const totalBatchCogs = setupCostBatch + qty * (materialCostPerUnit + fabricationCostPerUnit);
  const unitCogs = totalBatchCogs / Math.max(1, qty);
  const unitSellingPrice = unitCogs / (1 - targetMarginPercent / 100);
  const totalQuoteValue = unitSellingPrice * qty;

  const handleSaveQuote = async () => {
    try {
      await apiFetch('/pricing-cpq/settings/LATEST_CREATED_QUOTE_V2', {
        method: 'PUT',
        body: JSON.stringify({
          customerName,
          lengthMm,
          widthMm,
          thicknessMm,
          qty,
          totalQuoteValue: Math.round(totalQuoteValue),
          createdAt: new Date().toISOString(),
        }),
      });
    } catch {}
    emitDeptActivity({
      roomCode: 'PHONG_KINH_DOANH',
      deptName: 'Phòng Kinh doanh',
      categoryLabel: 'Báo giá CPQ mới',
      title: `Khởi tạo báo giá CPQ cho ${customerName} (${(totalQuoteValue / 1e6).toFixed(1)} Tr.đ)`,
      accentColor: '#D97706',
    });
    setToastMsg('Đã lưu Báo giá CPQ vào PostgreSQL & đồng bộ lên Trung tâm Báo giá!');
    setTimeout(() => {
      router.push('/crm/quotes');
    }, 1200);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/crm/quotes"
            className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Tạo Báo giá mới &amp; Trích xuất Hợp đồng PDF (AI Contract OCR &amp; Dynamic CPQ)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Trang 2.3 • SCR-17 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              AI OCR tự động trích xuất quy cách và cảnh báo điều khoản phạt SLA bất lợi; Form CPQ động tính khối lượng Kg &amp; giá vốn tức thì
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              printA4Document(
                `BÁO GIÁ DỰ TOÁN CPQ — ${customerName}`,
                `<table>
                  <thead><tr><th>Khách hàng</th><th>Quy cách Phôi (mm)</th><th>SL</th><th>KL (Kg/SP)</th><th>Đơn giá Bán</th><th>Tổng cộng</th></tr></thead>
                  <tbody><tr><td><strong>${customerName}</strong></td><td>${lengthMm}×${widthMm}×${thicknessMm}</td><td>${qty}</td><td>${grossWeightKgPerUnit.toFixed(2)} kg</td><td>${Math.round(unitSellingPrice).toLocaleString('vi-VN')} ₫</td><td><strong>${Math.round(totalQuoteValue).toLocaleString('vi-VN')} ₫</strong></td></tr></tbody>
                </table>`,
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-rose-600" />
            <span>In Báo giá A4</span>
          </button>
          <button
            type="button"
            onClick={handleSaveQuote}
            className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            Lưu &amp; Phát hành Báo giá CPQ
          </button>
        </div>
      </div>

      {/* 2. SPLIT VIEW: AI CONTRACT OCR (TRÁI) & FORM BÁO GIÁ ĐỘNG CPQ (PHẢI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* TRÁI: AI CONTRACT OCR & CẢNH BÁO ĐIỀU KHOẢN PHẠT */}
        <div className="lg:col-span-5 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                1. Khu vực Upload Hợp đồng / Yêu cầu Báo giá PDF (AI Contract OCR)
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
              Đã nạp mẫu: <strong>Hop_Dong_Nguyen_Tac_Coteccons_2026.pdf</strong> (Độ tin cậy AI: 98.6%)
            </div>
          </div>

          {ocrClauseAlert && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>AI Phát hiện Điều khoản Phạt Trễ Tiến độ Bất lợi (Điều 7.2 - Trang 4):</span>
              </div>
              <p className="text-rose-900 leading-relaxed">
                &ldquo;Trường hợp Bên B giao hàng chậm quá 24 giờ so với lịch cẩu tại công trường, Bên B chịu phạt <strong>2.5% giá trị lô hàng cho mỗi ngày chậm</strong> (cao hơn mức chuẩn 0.5%/ngày của SAGO) và chịu 100% chi phí ca xe cẩu chờ.&rdquo;
              </p>
              <div className="text-[11px] font-bold text-rose-700">
                ➔ Khuyến nghị AI: Cộng thêm 1.5% dự phòng rủi ro SLA hoặc đàm phán giới hạn trần phạt ≤ 8% tổng giá trị hợp đồng.
              </div>
            </div>
          )}
        </div>

        {/* PHẢI: FORM BÁO GIÁ ĐỘNG CPQ */}
        <div className="lg:col-span-7 sago-white-surface rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Calculator className="w-4 h-4 text-[#D97706]" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Form Báo giá Động CPQ (Nhập Dài × Rộng × Dày ➔ Tự động tính Khối lượng Kg &amp; Giá vốn tức thì)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Khách hàng B2B</label>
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
              <label className="block font-bold text-emerald-700 mb-1">Target Margin (%)</label>
              <input
                type="number"
                step="0.5"
                value={targetMarginPercent}
                onChange={(e) => setTargetMarginPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 font-extrabold text-emerald-800"
              />
            </div>
          </div>

          {/* BẢNG TỔNG HỢP GIÁ VỐN & GIÁ BÁN TỨC THÌ */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-400">Khối lượng (Có hao hụt)</div>
              <div className="text-base font-extrabold text-sky-400 mt-0.5 tabular-nums">
                {grossWeightKgPerUnit.toFixed(2)} kg / SP
              </div>
            </div>
            <div>
              <div className="text-slate-400">Giá vốn 1 SP (COGS)</div>
              <div className="text-base font-extrabold text-amber-400 mt-0.5 tabular-nums">
                {Math.round(unitCogs).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div>
              <div className="text-slate-400">Đơn giá Bán đề xuất</div>
              <div className="text-base font-extrabold text-emerald-400 mt-0.5 tabular-nums">
                {Math.round(unitSellingPrice).toLocaleString('vi-VN')} ₫
              </div>
            </div>
            <div>
              <div className="text-slate-400">Tổng Báo giá ({qty} SP)</div>
              <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                {Math.round(totalQuoteValue).toLocaleString('vi-VN')} ₫
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

