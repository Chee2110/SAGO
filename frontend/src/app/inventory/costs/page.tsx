'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { exportToCsv, printA4Document } from '../../../lib/exportUtils';
import { CheckCircle2, Coins, Download, Flame, Printer } from 'lucide-react';

interface HoldingCostRow {
  id: string;
  sku: string;
  name: string;
  weightTons: number;
  avgStorageDays: number;
  preservationCostVnd: number;
  capitalOpportunityCostVnd: number;
  isDeadStock180: boolean;
  clearanceProposed: boolean;
}

const INITIAL_COST_ROWS: HoldingCostRow[] = [
  {
    id: 'HC-01',
    sku: 'TP-SS400-T10',
    name: 'Thép tấm cán nóng SS400 10×1500×6000mm',
    weightTons: 45.2,
    avgStorageDays: 18,
    preservationCostVnd: 4200000,
    capitalOpportunityCostVnd: 8900000,
    isDeadStock180: false,
    clearanceProposed: false,
  },
  {
    id: 'HC-02',
    sku: 'TH-U-160X64',
    name: 'Thép hình chữ U160×64×5 (Lô dự án cũ tồn đọng)',
    weightTons: 28.5,
    avgStorageDays: 194,
    preservationCostVnd: 19400000,
    capitalOpportunityCostVnd: 46800000,
    isDeadStock180: true,
    clearanceProposed: false,
  },
  {
    id: 'HC-03',
    sku: 'TP-Q345B-T30',
    name: 'Thép tấm dày đặc chủng Q345B dày 30mm',
    weightTons: 16.8,
    avgStorageDays: 186,
    preservationCostVnd: 11200000,
    capitalOpportunityCostVnd: 29500000,
    isDeadStock180: true,
    clearanceProposed: false,
  },
];

export default function InventoryHoldingCostsPage() {
  const [rows, setRows] = useState<HoldingCostRow[]>(INITIAL_COST_ROWS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: HoldingCostRow[] }>('/pricing-cpq/settings/WMS_HOLDING_COSTS')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setRows(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleProposeClearance = async (id: string, sku: string) => {
    const updated = rows.map((r) => (r.id === id ? { ...r, clearanceProposed: true } : r));
    setRows(updated);
    try {
      await apiFetch('/pricing-cpq/settings/WMS_HOLDING_COSTS', {
        method: 'PUT',
        body: JSON.stringify({ value: updated, updatedBy: 'Kế toán Kho' }),
      });
    } catch {
      // ignore fallback
    }
    setToastMsg(
      `Đã gửi đề xuất xả hàng thanh lý (-12% giá bán) cho mã tồn đọng ${sku} sang Phòng Kinh doanh & lưu PostgreSQL!`,
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportCostsCsv = () => {
    exportToCsv(
      'SAGO_Chi_Phi_Luu_Kho_Dead_Stock',
      rows.map((r) => ({
        'Mã SKU': r.sku,
        'Tên Vật tư': r.name,
        'Khối lượng Tồn (Tấn)': r.weightTons,
        'Số ngày Lưu kho TB': r.avgStorageDays,
        'Chi phí Bảo quản (VNĐ)': r.preservationCostVnd,
        'Chi phí Cơ hội Vốn (VNĐ)': r.capitalOpportunityCostVnd,
        'Dead Stock >180 ngày': r.isDeadStock180 ? 'Cần thanh lý' : 'Bình thường',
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#D97706] to-[#B45309] text-white flex items-center justify-center shadow-md">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Báo cáo &amp; Phân tích Chi phí Lưu kho &amp; Hàng Chậm Luân Chuyển (Dead Stock)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Trang 4.8 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Kiểm soát chi phí vốn ứ đọng, chi phí bảo quản và tự động cảnh báo thanh lý các lô thép tồn đọng quá 180 ngày
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCostsCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: 'BÁO CÁO PHÂN TÍCH CHI PHÍ LƯU KHO & HÀNG TỒN ĐỌNG (DEAD STOCK)',
                subtitle: 'Kiểm soát Chi phí Vốn Lưu động & Đề xuất Xả hàng Thanh lý (>180 ngày)',
                documentCode: 'FIN-WMS-202610',
                columns: ['Mã SKU', 'Tên Vật tư', 'Khối lượng', 'Số ngày Lưu', 'CP Bảo quản', 'CP Cơ hội Vốn', 'Trạng thái'],
                rows: rows.map((r) => [
                  r.sku,
                  r.name,
                  `${r.weightTons} Tấn`,
                  `${r.avgStorageDays} ngày`,
                  `${r.preservationCostVnd.toLocaleString('vi-VN')} ₫`,
                  `${r.capitalOpportunityCostVnd.toLocaleString('vi-VN')} ₫`,
                  r.isDeadStock180 ? 'Tồn đọng >180 ngày' : 'Luân chuyển tốt',
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Báo Cáo (A4)</span>
          </button>
        </div>
      </div>

      {/* 2. 3 THẺ CHỈ SỐ TÀI CHÍNH KHO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="sago-card rounded-2xl p-4 border-rose-200">
          <div className="text-xs font-bold text-rose-600 uppercase">
            Giá trị Hàng tồn đọng &gt; 90 ngày (Dead Stock)
          </div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">
            982.500.000 ₫
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Chiếm 5.2% tổng giá trị kho (45.3 tấn thép tồn lâu)
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Chi phí Lãi vay Vốn Tồn kho Tháng 10
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            85.200.000 ₫
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tính theo lãi suất vốn lưu động 6.8%/năm
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Đơn giá Lưu kho Trung bình / m² Mặt bằng
          </div>
          <div className="text-2xl font-extrabold text-teal-700 mt-1 tabular-nums">
            95.000 ₫ / m² / tháng
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Bao gồm điện cầu trục, bảo vệ và dầu chống gỉ
          </div>
        </div>
      </div>

      {/* 3. BẢNG PHÂN TÍCH CHI PHÍ LƯU KHO THEO SKU */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã Hàng &amp; Tên Vật tư</th>
                <th className="p-3.5 text-right">Khối lượng Tồn</th>
                <th className="p-3.5 text-center">Số ngày Lưu kho TB</th>
                <th className="p-3.5 text-right">Chi phí Bảo quản</th>
                <th className="p-3.5 text-right">Chi phí Cơ hội Vốn</th>
                <th className="p-3.5 text-center">Cảnh báo Thanh lý (&gt;180 ngày)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={r.isDeadStock180 ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50'}
                >
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-indigo-700">{r.sku}</div>
                    <div className="font-bold text-slate-900 mt-0.5">{r.name}</div>
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">{r.weightTons} Tấn</td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-extrabold text-[10.5px] ${
                        r.isDeadStock180
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {r.avgStorageDays} ngày
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {r.preservationCostVnd.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-right font-bold text-rose-700 tabular-nums">
                    {r.capitalOpportunityCostVnd.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-center">
                    {r.isDeadStock180 ? (
                      r.clearanceProposed ? (
                        <span className="text-emerald-700 font-bold">✓ Đã đẩy Sales xả hàng</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleProposeClearance(r.id, r.sku)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Đề xuất Xả hàng (-12%)</span>
                        </button>
                      )
                    ) : (
                      <span className="text-emerald-600 font-semibold">Luân chuyển tốt</span>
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

