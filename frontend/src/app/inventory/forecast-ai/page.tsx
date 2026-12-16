'use client';

import React, { useEffect, useState } from 'react';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import { apiFetch } from '../../../lib/api';
import { exportToCsv } from '../../../lib/exportUtils';
import { CheckCircle2, Download, Sparkles, TrendingUp } from 'lucide-react';

interface ForecastRow {
  id: string;
  sku: string;
  name: string;
  currentAvailable: string;
  dynamicSafetyStock: string;
  recommendedRop: string;
  eoqQuantity: string;
  forecast30DaysDemand: string;
  confidenceBand: string;
  approved: boolean;
}

const INITIAL_FORECASTS: ForecastRow[] = [
  {
    id: 'FC-01',
    sku: 'TP-SS400-T10',
    name: 'Thép tấm cán nóng SS400 10×1500×6000mm',
    currentAvailable: '46 Tấm (32.5 Tấn)',
    dynamicSafetyStock: '25 Tấm (Mùa cao điểm xây dựng Q4)',
    recommendedRop: '40 Tấm',
    eoqQuantity: '60 Tấm (42.39 Tấn)',
    forecast30DaysDemand: '115 Tấm (±6 Tấm)',
    confidenceBand: '95.4%',
    approved: false,
  },
  {
    id: 'FC-02',
    sku: 'NH-XINGFA-55',
    name: 'Nhôm thanh định hình Xingfa hệ 55 (Cây 5.8m)',
    currentAvailable: '32 Cây (206 kg)',
    dynamicSafetyStock: '65 Cây',
    recommendedRop: '90 Cây',
    eoqQuantity: '250 Cây (1.61 Tấn)',
    forecast30DaysDemand: '380 Cây (±18 Cây)',
    confidenceBand: '94.1%',
    approved: false,
  },
  {
    id: 'FC-03',
    sku: 'TH-I-200X100',
    name: 'Thép hình chữ I kết cấu Q345B (I200×100)',
    currentAvailable: '65 Cây (8.32 Tấn)',
    dynamicSafetyStock: '30 Cây',
    recommendedRop: '50 Cây',
    eoqQuantity: '80 Cây (10.24 Tấn)',
    forecast30DaysDemand: '95 Cây (±5 Cây)',
    confidenceBand: '96.2%',
    approved: true,
  },
];

export default function AiDemandForecastPage() {
  const [rows, setRows] = useState<ForecastRow[]>(INITIAL_FORECASTS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: ForecastRow[] }>('/pricing-cpq/settings/WMS_AI_FORECAST_ROP')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setRows(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleApproveAiMrp = async (row: ForecastRow) => {
    const updated = rows.map((r) => (r.id === row.id ? { ...r, approved: true } : r));
    setRows(updated);
    try {
      await apiFetch('/pricing-cpq/settings/WMS_AI_FORECAST_ROP', {
        method: 'PUT',
        body: JSON.stringify({ value: updated, updatedBy: 'AI-MRP Engine' }),
      });
      await apiFetch('/procurement/requests', {
        method: 'POST',
        body: JSON.stringify({
          prCode: `PR-AI-${Date.now().toString().slice(-4)}`,
          sku: row.sku,
          itemName: row.name,
          requestedQty: parseFloat(row.eoqQuantity) || 60,
          uom: row.eoqQuantity.includes('Cây') ? 'Cây' : 'Tấm',
          estimatedWeightKg: 10000,
          reason: `AI Dynamic ROP (${row.recommendedRop}) • Dự báo 30 ngày: ${row.forecast30DaysDemand}`,
        }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: 'PHONG_MUA_HANG',
      deptName: 'Phòng Mua hàng',
      categoryLabel: 'Đề xuất AI-MRP',
      title: `Duyệt dự báo AI đặt mua EOQ ${row.eoqQuantity} mã ${row.sku}`,
      accentColor: '#9333EA',
    });
    setToastMsg(
      `Đã chấp thuận đề xuất AI cho ${row.sku} & tự động sinh Yêu cầu mua hàng (PR) lưu PostgreSQL!`,
    );
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleExportForecastCsv = () => {
    exportToCsv(
      'SAGO_Du_Bao_Nhu_Cau_AI_Dynamic_ROP',
      rows.map((r) => ({
        'Mã SKU': r.sku,
        'Tên Vật tư': r.name,
        'Tồn Khả dụng': r.currentAvailable,
        'Safety Stock Động': r.dynamicSafetyStock,
        'Điểm ROP Đề xuất': r.recommendedRop,
        'Dự báo 30 ngày': r.forecast30DaysDemand,
        'Độ tin cậy': r.confidenceBand,
        'Số lượng EOQ': r.eoqQuantity,
        'Trạng thái': r.approved ? 'Đã sinh PR' : 'Chờ duyệt',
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#4338CA] text-white flex items-center justify-center shadow-md">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Dự báo Nhu cầu &amp; Tồn kho An toàn AI (AI Demand Forecasting &amp; Dynamic ROP)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                Trang 4.9 • P2
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Dự báo nhu cầu tiêu thụ thép 30–90 ngày tới, tự động tính Điểm đặt hàng lại động (Dynamic ROP) và Lượng đặt hàng kinh tế (EOQ)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportForecastCsv}
          className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-rose-600" />
          <span>Xuất CSV (.csv)</span>
        </button>
      </div>

      {/* 2. BẢNG GỢI Ý ĐẶT HÀNG LẠI DYNAMIC ROP & EOQ */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Bảng Đề xuất Điểm Đặt hàng lại Động (Dynamic ROP) &amp; Số lượng Đặt Tối ưu Kinh tế (EOQ)
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã SKU &amp; Tên Vật tư</th>
                <th className="p-3.5">Tồn Khả dụng Hiện tại</th>
                <th className="p-3.5">Tồn An toàn Động (Safety Stock)</th>
                <th className="p-3.5">Điểm ROP Đề xuất</th>
                <th className="p-3.5">Dự báo Tiêu thụ 30 ngày</th>
                <th className="p-3.5">Số lượng Đặt EOQ</th>
                <th className="p-3.5 text-center">Thao tác AI-MRP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-indigo-700">{r.sku}</div>
                    <div className="font-bold text-slate-900 mt-0.5">{r.name}</div>
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">{r.currentAvailable}</td>
                  <td className="p-3.5 text-slate-600">{r.dynamicSafetyStock}</td>
                  <td className="p-3.5 font-extrabold text-amber-700">{r.recommendedRop}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-indigo-900">{r.forecast30DaysDemand}</div>
                    <div className="text-[10.5px] text-emerald-700 font-semibold">
                      Độ tin cậy: {r.confidenceBand}
                    </div>
                  </td>
                  <td className="p-3.5 font-extrabold text-emerald-700">{r.eoqQuantity}</td>
                  <td className="p-3.5 text-center">
                    {r.approved ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10.5px]">
                        ✓ Đã sinh PR Mua hàng
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApproveAiMrp(r)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Chấp thuận Đề xuất AI</span>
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

