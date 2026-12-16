'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../../lib/api';
import { exportToCsv, printA4Document } from '../../../../lib/exportUtils';
import {
  ArrowLeft,
  Boxes,
  Download,
  FileCode2,
  GitCommit,
  Printer,
  ShieldCheck,
} from 'lucide-react';

export default function ManufacturingOrderDetailPage() {
  const params = useParams();
  const moId = (params?.id as string) || 'MO-202610-041';
  const [activeTab, setActiveTab] = useState<'SPECS' | 'BOM_CONSUMPTION' | 'ROUTING' | 'PQC_LOGS'>(
    'BOM_CONSUMPTION',
  );
  const [moMeta, setMoMeta] = useState({
    orderCode: '#SO-202610-0018 (Coteccons)',
    productDesc: '120 Bản mã chân cột SS400 300×300×16mm',
    progressPercent: 78,
  });

  useEffect(() => {
    apiFetch<
      Array<{
        moCode?: string;
        orderCode?: string;
        productName?: string;
        completedQty?: number;
        targetQty?: number;
      }>
    >('/manufacturing/orders')
      .then((list) => {
        if (Array.isArray(list)) {
          const found = list.find((m) => m.moCode === moId);
          if (found) {
            const pct =
              found.targetQty && found.targetQty > 0
                ? Math.round(((found.completedQty || 0) / found.targetQty) * 100)
                : 78;
            setMoMeta({
              orderCode: found.orderCode || '#SO-202610-0018',
              productDesc: found.productName || '120 Bản mã chân cột SS400 300×300×16mm',
              progressPercent: pct,
            });
          }
        }
      })
      .catch(() => {});
  }, [moId]);

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/manufacturing/orders"
            className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-purple-600 text-white font-mono text-xs font-bold">
                {moId}
              </span>
              <h1 className="text-lg font-bold text-slate-900">
                Chi tiết Lệnh Sản xuất &amp; Bảng Kê Vật tư Tiêu hao 4 Tab (MO 360° Detail)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                Trang 5.3 • SCR-25 • IN_PROGRESS ({moMeta.progressPercent}%)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Đơn hàng gốc: {moMeta.orderCode} • Thành phẩm: {moMeta.productDesc}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(`SAGO_Chi_Tiet_Lenh_SX_${moId}`, [
                {
                  'Mã Lệnh MO': moId,
                  'Đơn hàng Gốc': moMeta.orderCode,
                  'Thành phẩm': moMeta.productDesc,
                  'Tiến độ (%)': moMeta.progressPercent,
                  'Vật tư Chính': 'TP-SS400-T16 (1,545 kg thực xuất)',
                  'Phôi dư Thu hồi': '80.0 kg (REM-SS400-16-044)',
                  'Tỷ lệ Hao hụt': '5.1%',
                },
              ])
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: `PHIẾU LỆNH SẢN XUẤT & ĐỊNH MỨC TIÊU HAO (${moId})`,
                subtitle: `Đơn hàng gốc: ${moMeta.orderCode} • Thành phẩm: ${moMeta.productDesc}`,
                documentCode: moId,
                columns: ['Mã Vật tư', 'Tên Vật tư Tiêu hao', 'Kế hoạch', 'Thực xuất', 'Phôi dư Thu hồi', 'Hao hụt'],
                rows: [
                  ['TP-SS400-T16', 'Thép tấm cán nóng SS400 dày 16mm', '1,470 kg', '1,545 kg', '80.0 kg', '5.1% (Đạt)'],
                  ['GAS-O2-N2', 'Khí trợ cắt Laser (Oxy / Nitơ)', '4 Bình', '4 Bình', '0', '0.0%'],
                ],
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Lệnh SX (A4)</span>
          </button>
        </div>
      </div>

      {/* 2. 4 TABS CHUẨN SITEMAP TRANG 5.3 */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'SPECS', label: 'Tab 1: Thông số Kỹ thuật, Bản vẽ & Thợ máy', icon: FileCode2 },
          { id: 'BOM_CONSUMPTION', label: 'Tab 2: Định mức NVL Thực tế vs Kế hoạch (Hao hụt)', icon: Boxes },
          { id: 'ROUTING', label: 'Tab 3: Lộ trình Công đoạn (Routing Steps)', icon: GitCommit },
          { id: 'PQC_LOGS', label: 'Tab 4: Báo cáo Chất lượng theo Công đoạn (PQC Logs)', icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
                active
                  ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. NỘI DUNG TỪNG TAB (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl p-6 text-xs">
        {activeTab === 'BOM_CONSUMPTION' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Đối chiếu Định mức Nguyên vật liệu Lý thuyết vs Thực xuất Xưởng &amp; Tỷ lệ Hao hụt Phôi
            </h3>
            <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">Mã Vật tư (SKU)</th>
                  <th className="p-3">Tên Vật tư Tiêu hao</th>
                  <th className="p-3 text-right">Định mức Kế hoạch</th>
                  <th className="p-3 text-right">Thực tế Xuất xưởng</th>
                  <th className="p-3 text-right">Phôi dư Thu hồi (Off-cut)</th>
                  <th className="p-3 text-center">Tỷ lệ Hao hụt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-mono font-bold text-indigo-700">TP-SS400-T16</td>
                  <td className="p-3 font-bold text-slate-900">Thép tấm cán nóng SS400 dày 16mm</td>
                  <td className="p-3 text-right font-semibold">1,470 kg</td>
                  <td className="p-3 text-right font-extrabold text-slate-900">1,545 kg</td>
                  <td className="p-3 text-right text-emerald-700 font-bold">80.0 kg (REM-SS400-16-044)</td>
                  <td className="p-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      5.1% (Đạt chuẩn ≤ 8.5%)
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-indigo-700">GAS-O2-N2</td>
                  <td className="p-3 font-bold text-slate-900">Khí trợ cắt Laser (Oxy / Nitơ tinh khiết)</td>
                  <td className="p-3 text-right font-semibold">4 Bình</td>
                  <td className="p-3 text-right font-extrabold text-slate-900">4 Bình</td>
                  <td className="p-3 text-right text-slate-400">0</td>
                  <td className="p-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      0.0%
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'ROUTING' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                step: 'Bước 1: Cắt Laser CNC',
                machine: 'CNC-LASER-01 (12kW)',
                progress: '100% (120/120 tấm)',
                status: 'DONE',
              },
              {
                step: 'Bước 2: Đột 4 lỗ Ø24 & Vát mép',
                machine: 'Máy Đột Thủy lực Amada',
                progress: '78% (94/120 tấm)',
                status: 'RUNNING',
              },
              {
                step: 'Bước 3: Phun bi làm sạch Sa 2.5',
                machine: 'Buồng Phun bi Tự động #01',
                progress: 'Đang chờ chuyển phôi',
                status: 'PENDING',
              },
              {
                step: 'Bước 4: Sơn lót Epoxy giàu kẽm',
                machine: 'Buồng Sơn Tĩnh điện #01',
                progress: 'Đang chờ',
                status: 'PENDING',
              },
            ].map((st, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border ${
                  st.status === 'DONE'
                    ? 'bg-emerald-50 border-emerald-200'
                    : st.status === 'RUNNING'
                      ? 'bg-purple-50 border-purple-300'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="font-extrabold text-slate-900">{st.step}</div>
                <div className="text-slate-500 mt-1">{st.machine}</div>
                <div className="mt-2 font-bold text-indigo-700">{st.progress}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'SPECS' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400">Bản vẽ Kỹ thuật Gắn kết</div>
              <div className="font-mono font-bold text-indigo-700 text-sm mt-1">
                BV-KC-DAM-I200 (Rev.02 - Đã duyệt ECO)
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400">Thợ máy Phụ trách Chính</div>
              <div className="font-bold text-slate-900 text-sm mt-1">
                Nguyễn Văn Kiên (Thợ CNC Bậc 5/7)
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-400">Tiêu chuẩn Nghiệm thu</div>
              <div className="font-bold text-emerald-700 text-sm mt-1">
                AWS D1.1 / Dung sai lỗ ±0.2mm
              </div>
            </div>
          </div>
        )}

        {activeTab === 'PQC_LOGS' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between">
              <div>
                <div className="font-bold text-emerald-950">
                  Biên bản FAI-2610-088 (Kiểm tra Sản phẩm Đầu tiên - First Article Inspection)
                </div>
                <div className="text-emerald-800 mt-0.5">
                  Đo thực tế: 300.1 × 300.0 × 16.05 mm, khoảng cách tâm 4 lỗ Ø24 đạt 220.0 mm.
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-bold">
                QC ĐẠT (PASSED)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

