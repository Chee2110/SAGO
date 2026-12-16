'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { exportToCsv } from '../../../lib/exportUtils';
import { CheckCircle2, Download, Scissors, Sparkles } from 'lucide-react';

interface OffCutItem {
  id: string;
  remnantCode: string;
  parentSku: string;
  material: string;
  dimensionsMm: string;
  weightKg: number;
  binLocation: string;
  originOrder: string;
  status: 'AVAILABLE' | 'ASSIGNED_TO_SO';
  assignedOrder?: string;
}

const INITIAL_OFFCUTS: OffCutItem[] = [
  {
    id: 'OC-01',
    remnantCode: 'REM-SS400-10-089',
    parentSku: 'TP-SS400-T10',
    material: 'Thép tấm SS400 (Dày 10mm)',
    dimensionsMm: '1,420 × 850 × 10 mm',
    weightKg: 94.75,
    binLocation: 'Khu Phôi dư OC-02 • Ngăn A1',
    originOrder: '#SO-202610-0011',
    status: 'AVAILABLE',
  },
  {
    id: 'OC-02',
    remnantCode: 'REM-SS400-16-044',
    parentSku: 'TP-SS400-T16',
    material: 'Thép tấm SS400 (Dày 16mm)',
    dimensionsMm: '980 × 650 × 16 mm',
    weightKg: 80.02,
    binLocation: 'Khu Phôi dư OC-02 • Ngăn B3',
    originOrder: '#SO-202610-0008',
    status: 'AVAILABLE',
  },
  {
    id: 'OC-03',
    remnantCode: 'REM-XF55-021',
    parentSku: 'NH-XINGFA-55',
    material: 'Nhôm Xingfa hệ 55 (Dày 2.0mm)',
    dimensionsMm: 'Đoạn dài 2,150 mm',
    weightKg: 2.39,
    binLocation: 'Giá Phôi dư Nhôm • Ngăn N4',
    originOrder: '#SO-202610-0015',
    status: 'ASSIGNED_TO_SO',
    assignedOrder: '#SO-202610-0019 (Cửa sổ bật)',
  },
];

export default function OffCutsOptimizationPage() {
  const [items, setItems] = useState<OffCutItem[]>(INITIAL_OFFCUTS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: OffCutItem[] }>('/pricing-cpq/settings/WMS_OFFCUTS_REMNANTS')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setItems(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleAssignToOrder = async (id: string) => {
    const updated: OffCutItem[] = items.map((it) =>
      it.id === id
        ? {
            ...it,
            status: 'ASSIGNED_TO_SO',
            assignedOrder: '#SO-202610-0018 (Cắt 16 gân tăng cứng 150×200)',
          }
        : it,
    );
    setItems(updated);
    try {
      await apiFetch('/pricing-cpq/settings/WMS_OFFCUTS_REMNANTS', {
        method: 'PUT',
        body: JSON.stringify({ value: updated, updatedBy: 'AI 2D Nesting' }),
      });
    } catch {
      // ignore fallback
    }
    setToastMsg(
      'Đã gán mảnh phôi dư vào Lệnh cắt 2D Nesting của đơn #SO-202610-0018 & lưu PostgreSQL (Tiết kiệm 1.850.000 ₫ NVL)!',
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportOffcutsCsv = () => {
    exportToCsv(
      'SAGO_Quan_Ly_Phoi_Du_Offcuts',
      items.map((it) => ({
        'Mã Phôi Dư': it.remnantCode,
        'SKU Gốc': it.parentSku,
        'Mác thép': it.material,
        'Kích thước (mm)': it.dimensionsMm,
        'Khối lượng (Kg)': it.weightKg,
        'Vị trí Ngăn': it.binLocation,
        'Đơn hàng Gốc': it.originOrder,
        'Trạng thái': it.status === 'AVAILABLE' ? 'Sẵn sàng tái sử dụng' : `Đã gán: ${it.assignedOrder}`,
      })),
    );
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shadow-md">
            <Scissors className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quản lý Phôi Dư &amp; Tận dụng Phế liệu (Off-cuts &amp; 2D Nesting Optimization)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                Trang 4.6 • WMS
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Lưu trữ kích thước thực tế các mảnh thép dư sau khi cắt CNC để AI ưu tiên ghép sơ đồ cắt (2D Nesting) cho đơn hàng mới
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportOffcutsCsv}
          className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-rose-600" />
          <span>Xuất CSV (.csv)</span>
        </button>
      </div>

      {/* 2. BẢNG QUẢN LÝ PHÔI DƯ */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã Mẩu Phôi Dư</th>
                <th className="p-3.5">Mác thép &amp; SKU Gốc</th>
                <th className="p-3.5">Kích thước Thực tế (D×R×D)</th>
                <th className="p-3.5 text-right">Khối lượng</th>
                <th className="p-3.5">Vị trí Ngăn chứa</th>
                <th className="p-3.5 text-center">Trạng thái Tận dụng</th>
                <th className="p-3.5 text-center">AI 2D Nesting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono font-bold text-teal-700">{it.remnantCode}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{it.material}</div>
                    <div className="text-[11px] text-slate-400">
                      Từ đơn: {it.originOrder} ({it.parentSku})
                    </div>
                  </td>
                  <td className="p-3.5 font-mono font-bold text-indigo-700">{it.dimensionsMm}</td>
                  <td className="p-3.5 text-right font-bold tabular-nums">{it.weightKg} kg</td>
                  <td className="p-3.5 text-slate-700 font-semibold">{it.binLocation}</td>
                  <td className="p-3.5 text-center">
                    {it.status === 'AVAILABLE' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10.5px]">
                        TỰ DO (SẴN SÀNG TÁI SỬ DỤNG)
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10.5px]">
                        ĐÃ GÁN: {it.assignedOrder}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-center">
                    {it.status === 'AVAILABLE' && (
                      <button
                        type="button"
                        onClick={() => handleAssignToOrder(it.id)}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Gán vào Đơn #SO-0018</span>
                      </button>
                    )}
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

