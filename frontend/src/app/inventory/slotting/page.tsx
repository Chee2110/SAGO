'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { exportToCsv, printA4Document } from '../../../lib/exportUtils';
import { Download, Grid, Printer } from 'lucide-react';

interface RackBinCell {
  id: string;
  binCode: string;
  aisle: string;
  fillPercent: number;
  weightTons: number;
  maxCapacityTons: number;
  skusInside: { sku: string; name: string; qty: string; lot: string }[];
}

const SLOTTING_CELLS: RackBinCell[] = [
  {
    id: 'BIN-A01',
    binCode: 'WH1-A01-B01',
    aisle: 'Dãy A — Thép Tấm Nặng (SS400 / Q345B)',
    fillPercent: 95,
    weightTons: 28.5,
    maxCapacityTons: 30,
    skusInside: [
      { sku: 'TP-SS400-T10', name: 'Thép tấm SS400 10mm', qty: '40 Tấm (28.26 tấn)', lot: 'LOT-HPG-2610A' },
    ],
  },
  {
    id: 'BIN-A02',
    binCode: 'WH1-A01-B02',
    aisle: 'Dãy A — Thép Tấm Nặng (SS400 / Q345B)',
    fillPercent: 58,
    weightTons: 17.4,
    maxCapacityTons: 30,
    skusInside: [
      { sku: 'TP-SS400-T25', name: 'Thép tấm SS400 25mm', qty: '12 Tấm (16.95 tấn)', lot: 'LOT-HPG-2609C' },
    ],
  },
  {
    id: 'BIN-A03',
    binCode: 'WH1-A01-B03',
    aisle: 'Dãy A — Thép Tấm Nặng (SS400 / Q345B)',
    fillPercent: 22,
    weightTons: 6.6,
    maxCapacityTons: 30,
    skusInside: [
      { sku: 'TP-SUS304-T3', name: 'Tấm Inox SUS304 3mm', qty: '30 Tấm (6.60 tấn)', lot: 'LOT-POS-2610' },
    ],
  },
  {
    id: 'BIN-B01',
    binCode: 'WH1-B02-B01',
    aisle: 'Dãy B — Thép Hình & Dầm Kết Cấu (I / H / V)',
    fillPercent: 88,
    weightTons: 22.0,
    maxCapacityTons: 25,
    skusInside: [
      { sku: 'TH-I-200X100', name: 'Dầm chữ I200×100 Q345B', qty: '85 Cây (10.88 tấn)', lot: 'LOT-PYV-2610' },
      { sku: 'TH-V-50X5', name: 'Thép góc V50×50×5', qty: '210 Cây (4.76 tấn)', lot: 'LOT-HPG-2610' },
    ],
  },
  {
    id: 'BIN-B02',
    binCode: 'WH1-B02-B02',
    aisle: 'Dãy B — Thép Hình & Dầm Kết Cấu (I / H / V)',
    fillPercent: 100,
    weightTons: 25.0,
    maxCapacityTons: 25,
    skusInside: [
      { sku: 'TH-H-300X300', name: 'Cột thép hình H300×300', qty: '45 Cây (25.0 tấn)', lot: 'LOT-PYV-2609' },
    ],
  },
  {
    id: 'BIN-C01',
    binCode: 'WH1-C03-B01',
    aisle: 'Dãy C — Nhôm Thanh Xingfa & Phụ Kiện',
    fillPercent: 35,
    weightTons: 3.5,
    maxCapacityTons: 10,
    skusInside: [
      { sku: 'NH-XINGFA-55', name: 'Nhôm thanh Xingfa hệ 55', qty: '150 Cây (967 kg)', lot: 'LOT-XF-2610B' },
      { sku: 'BL-8.8-M16X60', name: 'Bu lông 8.8 M16×60', qty: '450 Bộ (65 kg)', lot: 'LOT-BL-2610' },
    ],
  },
];

export default function WarehouseSlottingMapPage() {
  const [cells, setCells] = useState<RackBinCell[]>(SLOTTING_CELLS);
  const [selectedCell, setSelectedCell] = useState<RackBinCell>(SLOTTING_CELLS[0]);

  useEffect(() => {
    apiFetch<{ valueJson?: RackBinCell[] }>('/pricing-cpq/settings/WMS_SLOTTING_CELLS')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setCells(res.valueJson);
          setSelectedCell(res.valueJson[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportSlottingCsv = () => {
    exportToCsv(
      'SAGO_So_Do_O_Ke_Slotting_WMS',
      cells.map((c) => ({
        'Mã Ô Kệ': c.binCode,
        'Dãy Kệ': c.aisle,
        'Mật độ lấp đầy (%)': c.fillPercent,
        'Tải trọng (Tấn)': c.weightTons,
        'Sức chứa tối đa (Tấn)': c.maxCapacityTons,
        'Vật tư đang chứa': c.skusInside.map((s) => `${s.sku} (${s.qty})`).join('; '),
      })),
    );
  };

  const getCellBadgeColor = (fill: number) => {
    if (fill >= 90) return 'bg-rose-50 border-rose-300 text-rose-900';
    if (fill >= 50) return 'bg-amber-50 border-amber-300 text-amber-900';
    return 'bg-emerald-50 border-emerald-300 text-emerald-900';
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#0E7490] text-white flex items-center justify-center shadow-md">
            <Grid className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Sơ đồ Mặt bằng Kho 2D/3D (Bin &amp; Rack Slotting Heatmap)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">
                Trang 4.7 • WMS
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Trực quan hóa mật độ lấp đầy từng ô kệ (Xanh: Còn trống • Vàng: Sắp đầy • Đỏ: Đầy 90–100%). Bấm vào từng ô kệ để xem chi tiết lô thép
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportSlottingCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: 'BÁO CÁO MẶT BẰNG Ô KỆ KHO (SLOTTING HEATMAP)',
                subtitle: 'Kho Trung tâm VSIP Bình Dương — Tải trọng & Mật độ Lấp đầy',
                documentCode: 'SLOT-VSIP-202610',
                columns: ['Mã Ô Kệ', 'Dãy Kệ', 'Lấp đầy (%)', 'Tải trọng (Tấn)', 'Vật tư & Số Lô'],
                rows: cells.map((c) => [
                  c.binCode,
                  c.aisle,
                  `${c.fillPercent}%`,
                  `${c.weightTons} / ${c.maxCapacityTons} Tấn`,
                  c.skusInside.map((s) => `${s.sku}: ${s.qty} (${s.lot})`).join(' | '),
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Sơ Đồ Kệ (A4)</span>
          </button>
        </div>
      </div>

      {/* 2. SƠ ĐỒ KỆ KHO (TRÁI) & CHI TIẾT Ô KỆ (PHẢI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs">
            <span className="font-bold text-slate-900">
              Mặt bằng Kho Trung tâm VSIP Bình Dương (Tỷ lệ lấp đầy TB: 68.4%)
            </span>
            <div className="flex items-center gap-3 font-bold">
              <span className="text-emerald-600">● &lt; 50% (Còn trống)</span>
              <span className="text-amber-600">● 50–89% (Sắp đầy)</span>
              <span className="text-rose-600">● ≥ 90% (Đầy tải)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {cells.map((cell) => {
              const isSelected = selectedCell.id === cell.id;
              return (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => setSelectedCell(cell)}
                  className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${getCellBadgeColor(
                    cell.fillPercent,
                  )} ${isSelected ? 'ring-2 ring-slate-900 scale-[1.02]' : 'hover:scale-[1.01]'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-sm">{cell.binCode}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/80 font-extrabold text-xs">
                      {cell.fillPercent}%
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold mt-1 opacity-80">{cell.aisle}</div>
                  <div className="mt-3 w-full h-2 rounded-full bg-white/70 overflow-hidden">
                    <div
                      className={`h-full ${
                        cell.fillPercent >= 90
                          ? 'bg-rose-600'
                          : cell.fillPercent >= 50
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${cell.fillPercent}%` }}
                    />
                  </div>
                  <div className="mt-2 text-xs font-bold">
                    Tải trọng: {cell.weightTons} / {cell.maxCapacityTons} Tấn
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <div className="text-[11px] font-bold text-cyan-700 uppercase">
              Chi tiết Vật tư đang chứa trong Ô kệ
            </div>
            <h2 className="text-base font-extrabold text-slate-900 font-mono mt-0.5">
              {selectedCell.binCode} ({selectedCell.fillPercent}% tải)
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            {selectedCell.skusInside.map((s, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-mono font-bold text-indigo-700">{s.sku}</div>
                <div className="font-bold text-slate-900">{s.name}</div>
                <div className="text-emerald-700 font-bold">{s.qty}</div>
                <div className="text-[11px] text-slate-500 font-mono">Số Lô: {s.lot}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

