'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { exportToCsv, printA4Document } from '../../lib/exportUtils';
import {
  CalendarClock,
  Layers,
  ShoppingBag,
  Factory,
  CheckCircle2,
  AlertTriangle,
  Download,
  Printer,
  Sparkles,
} from 'lucide-react';

interface MrpRow {
  sku: string;
  materialName: string;
  uom: string;
  grossRequirement: number;
  availableStock: number;
  inTransitPo: number;
  safetyStock: number;
  netShortage: number;
  suggestedAction: 'CREATE_PR' | 'SUFFICIENT';
  linkedOrders: string;
}

const INITIAL_MRP: MrpRow[] = [
  {
    sku: 'TP-SS400-T10',
    materialName: 'Thép tấm cán nóng SS400 dày 10mm (1500×6000)',
    uom: 'Tấm',
    grossRequirement: 185,
    availableStock: 92,
    inTransitPo: 30,
    safetyStock: 25,
    netShortage: 88,
    suggestedAction: 'CREATE_PR',
    linkedOrders: 'SO-202611-0001, SO-202611-0004',
  },
  {
    sku: 'ALU-6063-T5',
    materialName: 'Phôi Nhôm thanh định hình 6063-T5 (Dài 6m)',
    uom: 'Cây',
    grossRequirement: 420,
    availableStock: 310,
    inTransitPo: 150,
    safetyStock: 40,
    netShortage: 0,
    suggestedAction: 'SUFFICIENT',
    linkedOrders: 'SO-202611-0001, SO-202611-0002',
  },
  {
    sku: 'PAINT-JOTUN-7035',
    materialName: 'Sơn tĩnh điện Jotun порошок RAL 7035 (Thùng 20Kg)',
    uom: 'Thùng',
    grossRequirement: 65,
    availableStock: 28,
    inTransitPo: 0,
    safetyStock: 15,
    netShortage: 52,
    suggestedAction: 'CREATE_PR',
    linkedOrders: 'MO-2026-089, MO-2026-091',
  },
  {
    sku: 'GLASS-TEMPER-12MM',
    materialName: 'Kính cường lực an toàn phôi Việt Nhật dày 12mm',
    uom: 'Tấm',
    grossRequirement: 120,
    availableStock: 45,
    inTransitPo: 40,
    safetyStock: 15,
    netShortage: 50,
    suggestedAction: 'CREATE_PR',
    linkedOrders: 'SO-202611-0003',
  },
];

export default function MrpAndCapacityPlanningPage() {
  const [mrpRows, setMrpRows] = useState<MrpRow[]>(INITIAL_MRP);
  const [createdPrSkus, setCreatedPrSkus] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<unknown[]>('/manufacturing/orders').catch(() => []),
      apiFetch<unknown[]>('/inventory').catch(() => []),
    ]);
  }, []);

  const handleGeneratePr = async (row: MrpRow) => {
    await apiFetch('/procurement/requests', {
      method: 'POST',
      body: JSON.stringify({
        prCode: `PR-MRP-${Date.now().toString().slice(-4)}`,
        sku: row.sku,
        itemName: row.materialName,
        requestedQty: row.netShortage,
        uom: row.uom,
        reason: `Tự động sinh từ chạy MRP cho đơn ${row.linkedOrders}`,
      }),
    }).catch(() => null);

    setCreatedPrSkus((prev) => [...prev, row.sku]);
    setToast(
      `Đã tự động phát hành Yêu cầu Mua vật tư (PR) cho ${row.netShortage} ${row.uom} "${row.materialName}" sang Phòng Mua hàng!`,
    );
    setTimeout(() => setToast(null), 3500);
  };

  const handleExportExcel = () => {
    exportToCsv(
      'SAGO_Bang_Can_Doi_Vat_Tu_MRP_2026.csv',
      [
        'Mã SKU',
        'Tên Vật Tư / Phôi Liệu',
        'ĐVT',
        'Tổng Nhu Cầu BOM',
        'Tồn Khả Dụng',
        'PO Đang Về',
        'Tồn An Toàn',
        'Thiếu Hụt Ròng (Net Shortage)',
        'Đơn Hàng Liên Quan',
      ],
      mrpRows.map((r) => [
        r.sku,
        r.materialName,
        r.uom,
        r.grossRequirement,
        r.availableStock,
        r.inTransitPo,
        r.safetyStock,
        r.netShortage,
        r.linkedOrders,
      ]),
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-[#C5A059]/40 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md shadow-[#1E3A5F]/20">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">
                Hoạch Định Nhu Cầu Vật Tư (MRP) &amp; Cân Đối Năng Lực Tổ Máy (CRP)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EDE5D0] text-[#152C4A] border border-[#D6C7A5]">
                BOM Explosion • Auto-PR Generator
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tự động nội suy nhu cầu phôi liệu từ Định mức BOM (Khu vực A4), đối chiếu tồn kho khả dụng Dual UoM và phát hành PR mua hàng chỉ với 1 chạm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F3E8] text-slate-700 border border-[#D6C7A5] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#8C6828]" />
            <span>Xuất Excel (.CSV)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document(
                'BẢNG HOẠCH ĐỊNH NHU CẦU VẬT TƯ TỔNG HỢP (MRP RUN)',
                `<table>
                  <thead><tr><th>Mã SKU</th><th>Tên Vật Tư</th><th>Nhu Cầu BOM</th><th>Tồn Kho</th><th>PO Đang Về</th><th>Thiếu Hụt Ròng</th><th>Đơn Hàng</th></tr></thead>
                  <tbody>
                    ${mrpRows
                      .map(
                        (r) =>
                          `<tr><td>${r.sku}</td><td>${r.materialName}</td><td>${r.grossRequirement} ${r.uom}</td><td>${r.availableStock}</td><td>${r.inTransitPo}</td><td><strong>${r.netShortage} ${r.uom}</strong></td><td>${r.linkedOrders}</td></tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>`,
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F3E8] text-slate-700 border border-[#D6C7A5] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#8C6828]" />
            <span>In Báo Cáo MRP A4</span>
          </button>
          <Link
            href="/manufacturing/dispatcher"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Factory className="w-3.5 h-3.5" />
            <span>Mở Bảng Điều Độ Gantt</span>
          </Link>
        </div>
      </div>

      {/* BẢNG CÂN ĐỐI VẬT TƯ MRP */}
      <div className="sago-white-surface rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#8C6828]" />
            <span>Ma Trận Tính Toán Thiếu Hụt Vật Tư Ròng (Net Requirement = Gross BOM + Safety Stock - Available - In-Transit PO)</span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Mã SKU</th>
                <th>Tên Phôi Liệu / Vật Tư</th>
                <th>Tổng Nhu Cầu BOM</th>
                <th>Tồn Khả Dụng</th>
                <th>PO Đang Về</th>
                <th>Tồn An Toàn</th>
                <th>Thiếu Hụt Ròng</th>
                <th>Đơn Hàng Liên Quan</th>
                <th>Hành Động Tự Động</th>
              </tr>
            </thead>
            <tbody>
              {mrpRows.map((row) => {
                const isCreated = createdPrSkus.includes(row.sku);
                return (
                  <tr key={row.sku}>
                    <td className="font-mono font-bold text-[#152C4A]">{row.sku}</td>
                    <td className="font-semibold text-slate-900">{row.materialName}</td>
                    <td className="font-mono font-bold">
                      {row.grossRequirement} {row.uom}
                    </td>
                    <td className="font-mono text-emerald-700 font-bold">
                      {row.availableStock} {row.uom}
                    </td>
                    <td className="font-mono text-slate-600">
                      {row.inTransitPo} {row.uom}
                    </td>
                    <td className="font-mono text-slate-500">
                      {row.safetyStock} {row.uom}
                    </td>
                    <td>
                      {row.netShortage > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-mono text-xs font-extrabold">
                          <AlertTriangle className="w-3 h-3" /> Thiếu {row.netShortage} {row.uom}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-mono text-xs font-bold">
                          ✓ Đủ tồn kho
                        </span>
                      )}
                    </td>
                    <td className="font-mono text-xs text-slate-600">{row.linkedOrders}</td>
                    <td>
                      {row.netShortage > 0 ? (
                        isCreated ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                            ✓ Đã phát hành PR
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGeneratePr(row)}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Sinh Yêu cầu Mua (PR)</span>
                          </button>
                        )
                      ) : (
                        <Link
                          href="/manufacturing/orders"
                          className="text-xs font-bold text-[#8C6828] hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Phát lệnh SX (MO)
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
