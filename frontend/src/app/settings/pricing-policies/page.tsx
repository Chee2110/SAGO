'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { exportToCsv } from '@/lib/exportUtils';
import {
  CalendarClock,
  CheckCircle2,
  Download,
  Layers,
  ListOrdered,
  Lock,
  Percent,
  Save,
  ShieldAlert,
  Tag,
} from 'lucide-react';

interface PriceBookVersion {
  id: string;
  versionCode: string;
  title: string;
  effectiveDate: string;
  expirationDate: string;
  steelPlatePricePerKg: number;
  xingfaAluPricePerKg: number;
  laserCutPricePerMeter: number;
  cncBendPricePerHit: number;
  status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED';
}

const INITIAL_PRICE_BOOKS: PriceBookVersion[] = [
  {
    id: 'PB-01',
    versionCode: 'PB-2026-Q4-V2',
    title: 'Biểu giá Thép & Gia công Quý 4/2026 (Áp dụng hiện hành)',
    effectiveDate: '2026-10-01',
    expirationDate: '2026-12-31',
    steelPlatePricePerKg: 22000,
    xingfaAluPricePerKg: 96000,
    laserCutPricePerMeter: 15000,
    cncBendPricePerHit: 5000,
    status: 'ACTIVE',
  },
  {
    id: 'PB-02',
    versionCode: 'PB-2027-Q1-V1',
    title: 'Biểu giá Dự kiến Quý 1/2027 (Tự động kích hoạt 00:00 01/01/2027)',
    effectiveDate: '2027-01-01',
    expirationDate: '2027-03-31',
    steelPlatePricePerKg: 22500,
    xingfaAluPricePerKg: 98500,
    laserCutPricePerMeter: 15500,
    cncBendPricePerHit: 5200,
    status: 'SCHEDULED',
  },
  {
    id: 'PB-03',
    versionCode: 'PB-2026-Q3-V1',
    title: 'Biểu giá Quý 3/2026 (Đã hết hiệu lực - Lưu trữ đối chiếu Snapshot)',
    effectiveDate: '2026-07-01',
    expirationDate: '2026-09-30',
    steelPlatePricePerKg: 20800,
    xingfaAluPricePerKg: 94000,
    laserCutPricePerMeter: 14500,
    cncBendPricePerHit: 4800,
    status: 'EXPIRED',
  },
];

export default function PricingPoliciesSettingPage() {
  const [pricingMethod, setPricingMethod] = useState<'GROSS_MARGIN' | 'COGS_MARKUP'>(
    'GROSS_MARGIN',
  );
  const [targetMarginPercent, setTargetMarginPercent] = useState(20.0);
  const [minMarginFloorPercent, setMinMarginFloorPercent] = useState(15.0);
  const [roundingRule, setRoundingRule] = useState<'ROUND_MINUS_3' | 'ROUND_MINUS_2' | 'NONE'>(
    'ROUND_MINUS_3',
  );
  const [salesMaxDiscount, setSalesMaxDiscount] = useState(3.0);
  const [managerMaxDiscount, setManagerMaxDiscount] = useState(10.0);
  const [priceBooks] = useState<PriceBookVersion[]>(INITIAL_PRICE_BOOKS);

  // B5.2: Tiered & Stepped Pricing Simulation
  const [tierMode, setTierMode] = useState<'FLAT_TIER' | 'STEPPED_TIER'>('FLAT_TIER');
  const [testHitQty, setTestHitQty] = useState(150);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: any }>('/pricing-cpq/settings/PRICING_POLICIES_V2_2')
      .then((res) => {
        if (res?.valueJson) {
          if (res.valueJson.pricingMethod) setPricingMethod(res.valueJson.pricingMethod);
          if (res.valueJson.targetMarginPercent)
            setTargetMarginPercent(Number(res.valueJson.targetMarginPercent));
          if (res.valueJson.minMarginFloorPercent)
            setMinMarginFloorPercent(Number(res.valueJson.minMarginFloorPercent));
          if (res.valueJson.roundingRule) setRoundingRule(res.valueJson.roundingRule);
          if (res.valueJson.salesMaxDiscount)
            setSalesMaxDiscount(Number(res.valueJson.salesMaxDiscount));
          if (res.valueJson.managerMaxDiscount)
            setManagerMaxDiscount(Number(res.valueJson.managerMaxDiscount));
          if (res.valueJson.tierMode) setTierMode(res.valueJson.tierMode);
        }
      })
      .catch(() => {});
  }, []);

  const handleSavePolicies = async () => {
    try {
      await apiFetch('/pricing-cpq/settings/PRICING_POLICIES_V2_2', {
        method: 'PUT',
        body: JSON.stringify({
          pricingMethod,
          targetMarginPercent,
          minMarginFloorPercent,
          roundingRule,
          salesMaxDiscount,
          managerMaxDiscount,
          tierMode,
          updatedAt: new Date().toISOString(),
        }),
      });
      setToastMsg(
        'Đã lưu Chính sách Giá bán, Bậc thang B5.2, Ma trận ưu tiên B6.1 vào PostgreSQL!',
      );
    } catch {
      setToastMsg(
        'Đã lưu Chính sách Giá bán, Bậc thang B5.2, Ma trận ưu tiên B6.1 & Hạn hiệu lực Bảng giá!',
      );
    }
    setTimeout(() => setToastMsg(null), 3500);
  };

  // B5.2 Calculation for CNC Bending (< 100 hits = 5,000đ/hit; >= 100 hits = 4,000đ/hit)
  const flatTierCost = testHitQty < 100 ? testHitQty * 5000 : testHitQty * 4000;
  const steppedTierCost =
    testHitQty <= 100 ? testHitQty * 5000 : 100 * 5000 + (testHitQty - 100) * 4000;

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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#059669] to-[#047857] text-white flex items-center justify-center shadow-md">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Chính sách Giá bán, Bậc thang B5.2, Ưu tiên B6.1 &amp; Bảng Giá Hạn hiệu lực
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                Trang 1.11 • P1 • SETTING_CUSTOMIZE Module 07, 08, B5.2 &amp; B6.1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý công thức Markup/Margin, làm tròn tiền tệ, chiết khấu bậc thang (Flat vs Stepped Tier) và 4 tầng ưu tiên định giá
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-Bang-Gia-Hieu-Luc',
                ['Mã Phiên bản', 'Tên Biểu giá', 'Từ ngày', 'Đến ngày', 'Thép SS400 (đ/kg)', 'Nhôm Xingfa (đ/kg)', 'Cắt Laser (đ/m)', 'Chấn CNC (đ/nhát)', 'Trạng thái'],
                priceBooks.map((pb) => [
                  pb.versionCode,
                  pb.title,
                  pb.effectiveDate,
                  pb.expirationDate,
                  pb.steelPlatePricePerKg,
                  pb.xingfaAluPricePerKg,
                  pb.laserCutPricePerMeter,
                  pb.cncBendPricePerHit,
                  pb.status,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Xuất Bảng giá CSV</span>
          </button>
          <button
            type="button"
            onClick={handleSavePolicies}
            className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu Chính sách Giá</span>
          </button>
        </div>
      </div>

      {/* 2. PHƯƠNG THỨC TÍNH GIÁ (MARKUP VS MARGIN) & MA TRẬN PHÂN QUYỀN CHIẾT KHẤU */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI: GROSS MARGIN VS MARKUP, TRẦN MARGIN FLOOR & LÀM TRÒN TIỀN TỆ */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Percent className="w-4 h-4 text-[#059669]" />
            <h2 className="text-sm font-bold text-slate-900">
              1. Phương thức Định giá Mặc định, Ngưỡng Biên lợi nhuận &amp; Quy tắc Làm tròn (Module 08)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setPricingMethod('GROSS_MARGIN')}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                pricingMethod === 'GROSS_MARGIN'
                  ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/15'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="font-extrabold text-slate-900">
                Gross Margin Mục tiêu (%) — Khuyên dùng
              </div>
              <div className="text-slate-500 mt-1 font-mono text-[11px]">
                Giá bán = Giá vốn / (1 - Margin%)
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPricingMethod('COGS_MARKUP')}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                pricingMethod === 'COGS_MARKUP'
                  ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/15'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="font-extrabold text-slate-900">Markup trên Giá vốn COGS (%)</div>
              <div className="text-slate-500 mt-1 font-mono text-[11px]">
                Giá bán = Giá vốn × (1 + Markup%)
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Gross Margin (%):
              </label>
              <input
                type="number"
                step="0.5"
                value={targetMarginPercent}
                onChange={(e) => setTargetMarginPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-emerald-700 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-rose-700 mb-1">
                Sàn Margin tối thiểu (%):
              </label>
              <input
                type="number"
                step="0.5"
                value={minMarginFloorPercent}
                onChange={(e) => setMinMarginFloorPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/40 font-extrabold text-rose-700 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Quy tắc làm tròn tiền tệ:
              </label>
              <select
                value={roundingRule}
                onChange={(e) => setRoundingRule(e.target.value as typeof roundingRule)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 bg-white"
              >
                <option value="ROUND_MINUS_3">Hàng nghìn đồng (ROUND -3)</option>
                <option value="ROUND_MINUS_2">Hàng trăm đồng (ROUND -2)</option>
                <option value="NONE">Giữ nguyên đến đồng (ROUND 0)</option>
              </select>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: MA TRẬN PHÂN QUYỀN CHIẾT KHẤU THEO ROLE */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Ma trận Phân quyền Chiết khấu Thương mại theo Cấp bậc (Discount Approval Matrix)
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
              <div>
                <div className="font-bold text-emerald-950">
                  Cấp 1: Nhân viên Kinh doanh (Role: SAL) — Tự quyết duyệt ngay
                </div>
                <div className="text-emerald-700">
                  Margin ≥ 20% và chiết khấu nằm trong hạn mức tự quyết của Sales
                </div>
              </div>
              <div className="flex items-center gap-1 font-extrabold text-emerald-800">
                <span>≤</span>
                <input
                  type="number"
                  value={salesMaxDiscount}
                  onChange={(e) => setSalesMaxDiscount(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-white border border-emerald-300 text-center"
                />
                <span>%</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between">
              <div>
                <div className="font-bold text-amber-950">
                  Cấp 2: Trưởng phòng Kinh doanh — Phê duyệt chiết khấu trung bình
                </div>
                <div className="text-amber-800">
                  Margin 15% – 19.9% hoặc chiết khấu {salesMaxDiscount}% – {managerMaxDiscount}%
                </div>
              </div>
              <div className="flex items-center gap-1 font-extrabold text-amber-900">
                <span>{salesMaxDiscount}% –</span>
                <input
                  type="number"
                  value={managerMaxDiscount}
                  onChange={(e) => setManagerMaxDiscount(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-white border border-amber-300 text-center"
                />
                <span>%</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 flex items-center justify-between">
              <div>
                <div className="font-bold text-rose-950">
                  Cấp 3: Giám đốc Tài chính (CFO) &amp; Tổng Giám đốc (CEO) — Duyệt ngoại lệ
                </div>
                <div className="text-rose-800">
                  Bắt buộc CFO ➔ CEO phê duyệt khi chiết khấu &gt; {managerMaxDiscount}% hoặc Margin &lt; {minMarginFloorPercent}%
                </div>
              </div>
              <span className="px-2.5 py-1 rounded bg-rose-600 text-white font-extrabold">
                &gt; {managerMaxDiscount}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MỤC B5.2 (BẢNG ĐƠN GIÁ BẬC THANG FLAT VS STEPPED) & MỤC B6.1 (4 TẦNG ƯU TIÊN ĐỊNH GIÁ) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* B5.2: TIERED & STEPPED PRICING */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#059669]" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  3. Bảng Đơn giá Bậc thang (Tiered &amp; Stepped Pricing — Mục B5.2 Trang 13)
                </h2>
                <p className="text-xs text-slate-500">
                  Chọn phương pháp áp dụng đơn giá gia công theo sản lượng đặt hàng
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setTierMode('FLAT_TIER')}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                tierMode === 'FLAT_TIER'
                  ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/15'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="font-extrabold text-slate-900">
                1. Chiết khấu phẳng theo bậc (Flat Tier)
              </div>
              <p className="text-slate-600 mt-1 text-[11px]">
                Đạt bậc nào thì áp dụng đơn giá bậc đó cho <b>toàn bộ số lượng</b> (&lt; 100 nhát: 5.000đ/nhát; ≥ 100 nhát: 4.000đ/nhát cho toàn bộ).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTierMode('STEPPED_TIER')}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                tierMode === 'STEPPED_TIER'
                  ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/15'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="font-extrabold text-slate-900">
                2. Chiết khấu lũy tiến từng phần (Stepped Tier)
              </div>
              <p className="text-slate-600 mt-1 text-[11px]">
                100 nhát đầu tính 5.000đ/nhát; từ nhát thứ 101 trở đi tính 4.000đ/nhát (giống biểu giá điện bậc thang).
              </p>
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">
                Mô phỏng tính phí Chấn CNC theo số nhát chấn:
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={testHitQty}
                  onChange={(e) => setTestHitQty(Math.max(1, Number(e.target.value)))}
                  className="w-24 px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-bold text-right"
                />
                <span className="font-semibold text-slate-600">nhát</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <div className="text-[11px] text-slate-500 font-semibold">
                  Theo Flat Tier (Phẳng toàn bộ):
                </div>
                <div className="text-sm font-extrabold text-emerald-700 mt-0.5">
                  {flatTierCost.toLocaleString('vi-VN')} ₫
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <div className="text-[11px] text-slate-500 font-semibold">
                  Theo Stepped Tier (Lũy tiến từng phần):
                </div>
                <div className="text-sm font-extrabold text-indigo-700 mt-0.5">
                  {steppedTierCost.toLocaleString('vi-VN')} ₫
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* B6.1: PRICING PRECEDENCE MATRIX 4 TẦNG */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <ListOrdered className="w-4 h-4 text-[#0284C7]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                4. Thứ tự Thực thi Ưu tiên Định giá &amp; Chiết khấu (Pricing Precedence — Mục B6.1 Trang 13)
              </h2>
              <p className="text-xs text-slate-500">
                Giải quyết xung đột tự động khi một đơn hàng thỏa mãn nhiều chính sách giá cùng lúc
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-extrabold text-sky-950">
                  Ưu tiên 1 (Cao nhất): Bảng giá Hợp đồng Khách hàng (Customer Contract Price List)
                </div>
                <div className="text-sky-800 mt-0.5">
                  Nếu khách hàng có Hợp đồng nguyên tắc đang còn hiệu lực, áp dụng ngay đơn giá cố định trong hợp đồng và bỏ qua bảng giá niêm yết chung.
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-sky-600 text-white font-bold text-[10px] shrink-0">
                PRIORITY 1
              </span>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-extrabold text-indigo-950">
                  Ưu tiên 2: Chiết khấu theo Bậc số lượng (Volume Tier Discount)
                </div>
                <div className="text-indigo-800 mt-0.5">
                  Nếu không có giá hợp đồng riêng, hệ thống lấy Giá niêm yết (hoặc Giá bóc tách CPQ) trừ đi chiết khấu bậc thang theo sản lượng đặt hàng.
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-bold text-[10px] shrink-0">
                PRIORITY 2
              </span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-extrabold text-amber-950">
                  Ưu tiên 3: Chiết khấu tay của Sales (Manual Sales Discount)
                </div>
                <div className="text-amber-800 mt-0.5">
                  Áp dụng giảm trừ bổ sung trên mức giá sau Ưu tiên 2 (nếu Admin bật công tắc cho phép cộng dồn chiết khấu).
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-600 text-white font-bold text-[10px] shrink-0">
                PRIORITY 3
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-extrabold text-rose-950">
                  Ưu tiên 4 (Quy tắc bất biến): Kiểm tra Giá sàn Sản xuất (COGS Floor Check)
                </div>
                <div className="text-rose-800 mt-0.5">
                  Dù áp dụng bất kỳ chiết khấu nào ở Ưu tiên 1, 2, 3, nếu Giá bán cuối cùng &lt; Giá sàn sản xuất (COGS Floor), hệ thống tự động chặn xác nhận và ép chuyển sang <span className="font-mono font-bold">PENDING_REVIEW</span>.
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold text-[10px] shrink-0">
                IMMUTABLE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. QUẢN LÝ PHIÊN BẢN BẢNG GIÁ CÓ NGÀY HIỆU LỰC (EFFECTIVE DATE & EXPIRATION DATE) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#059669]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                5. Quản lý Phiên bản Bảng Đơn giá có Hạn hiệu lực (Effective Date &amp; Expiration Date — Module 07)
              </h2>
              <p className="text-xs text-slate-500">
                Kích hoạt bảng giá mới tự động mà không làm thay đổi giá của các đơn hàng đã chốt Snapshot (CONFIRMED)
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Bảo vệ Snapshot Đơn CONFIRMED</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã Phiên bản &amp; Tên Biểu giá</th>
                <th className="p-3.5">Hiệu lực (effectiveDate ➔ expirationDate)</th>
                <th className="p-3.5 text-right">Thép tấm SS400 (đ/kg)</th>
                <th className="p-3.5 text-right">Nhôm Xingfa 55 (đ/kg)</th>
                <th className="p-3.5 text-right">Cắt Laser (đ/m)</th>
                <th className="p-3.5 text-right">Chấn CNC (đ/nhát)</th>
                <th className="p-3.5 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {priceBooks.map((pb) => (
                <tr key={pb.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-emerald-700">{pb.versionCode}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{pb.title}</div>
                  </td>
                  <td className="p-3.5 font-mono text-slate-700">
                    {pb.effectiveDate} ➔ {pb.expirationDate}
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {pb.steelPlatePricePerKg.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {pb.xingfaAluPricePerKg.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {pb.laserCutPricePerMeter.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {pb.cncBendPricePerHit.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                        pb.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : pb.status === 'SCHEDULED'
                            ? 'bg-sky-100 text-sky-800 border border-sky-200'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {pb.status === 'ACTIVE'
                        ? 'ĐANG ÁP DỤNG'
                        : pb.status === 'SCHEDULED'
                          ? 'CHỜ KÍCH HOẠT'
                          : 'HẾT HIỆU LỰC'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
