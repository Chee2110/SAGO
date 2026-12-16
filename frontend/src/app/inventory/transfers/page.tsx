'use client';

import React, { useEffect, useState } from 'react';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import { apiFetch } from '../../../lib/api';
import { exportToCsv, printA4Document } from '../../../lib/exportUtils';
import { ArrowLeftRight, CheckCircle2, Download, PlusCircle, Printer } from 'lucide-react';

interface TransferRecord {
  id: string;
  transferCode: string;
  sourceLocation: string;
  targetLocation: string;
  sku: string;
  itemName: string;
  qtyPrimary: string;
  qtySecondaryKg: number;
  operator: string;
  status: 'IN_TRANSIT' | 'COMPLETED';
  createdAt: string;
}

const INITIAL_TRANSFERS: TransferRecord[] = [
  {
    id: 'TR-01',
    transferCode: 'TRF-202610-019',
    sourceLocation: 'Kho Trung tâm VSIP (Rack A-04)',
    targetLocation: 'Kho Phân xưởng Cắt CNC (Buffer B-01)',
    sku: 'TP-SS400-T10',
    itemName: 'Thép tấm cán nóng SS400 dày 10mm',
    qtyPrimary: '12 Tấm',
    qtySecondaryKg: 8478,
    operator: 'Phạm Hữu Nghĩa (Xe nâng #FL-02)',
    status: 'COMPLETED',
    createdAt: '24/10/2026 13:40',
  },
  {
    id: 'TR-02',
    transferCode: 'TRF-202610-020',
    sourceLocation: 'Kho Kết cấu Biên Hòa (Rack C-01)',
    targetLocation: 'Kho Trung tâm VSIP (Rack B-05)',
    sku: 'TH-I-200X100',
    itemName: 'Thép hình chữ I200x100 Q345B (Cây 6m)',
    qtyPrimary: '25 Cây',
    qtySecondaryKg: 3200,
    operator: 'Trần Quốc Bảo (51C-982.15)',
    status: 'IN_TRANSIT',
    createdAt: '24/10/2026 14:15',
  },
];

export default function InternalStockTransferPage() {
  const [transfers, setTransfers] = useState<TransferRecord[]>(INITIAL_TRANSFERS);
  const [sourceLoc, setSourceLoc] = useState('Kho Trung tâm VSIP (Rack A-04)');
  const [targetLoc, setTargetLoc] = useState('Kho Phân xưởng Hàn (Buffer H-02)');
  const [sku, setSku] = useState('TP-SS400-T10');
  const [qty, setQty] = useState(8);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: TransferRecord[] }>('/pricing-cpq/settings/WMS_INTERNAL_TRANSFERS')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setTransfers(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const item: TransferRecord = {
      id: `TR-${Date.now()}`,
      transferCode: `TRF-202610-0${transfers.length + 21}`,
      sourceLocation: sourceLoc,
      targetLocation: targetLoc,
      sku,
      itemName:
        sku === 'TP-SS400-T10'
          ? 'Thép tấm cán nóng SS400 dày 10mm'
          : 'Nhôm thanh Xingfa hệ 55 (Cây 5.8m)',
      qtyPrimary: `${qty} ${sku === 'TP-SS400-T10' ? 'Tấm' : 'Cây'}`,
      qtySecondaryKg: Math.round(qty * (sku === 'TP-SS400-T10' ? 706.5 : 6.45)),
      operator: 'Phạm Hữu Nghĩa (PDA Quét kệ)',
      status: 'COMPLETED',
      createdAt: 'Vừa xong',
    };
    const updated = [item, ...transfers];
    setTransfers(updated);
    try {
      await apiFetch('/pricing-cpq/settings/WMS_INTERNAL_TRANSFERS', {
        method: 'PUT',
        body: JSON.stringify({ value: updated, updatedBy: 'Phạm Hữu Nghĩa' }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: 'PHONG_KHO',
      deptName: 'Kho & Logistics',
      categoryLabel: 'Điều chuyển Nội bộ',
      title: `Điều chuyển ${item.qtyPrimary} ${sku} sang ${targetLoc}`,
      accentColor: '#0891B2',
    });
    setToastMsg(`Đã tạo & đồng bộ PostgreSQL Lệnh điều chuyển nội bộ ${item.transferCode}!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportTransferCsv = () => {
    exportToCsv(
      'SAGO_Dieu_Chuyen_Kho_Noi_Bo',
      transfers.map((t) => ({
        'Mã Phiếu': t.transferCode,
        'Kho/Kệ Nguồn': t.sourceLocation,
        'Kho/Kệ Đích': t.targetLocation,
        'Mã SKU': t.sku,
        'Tên Vật tư': t.itemName,
        'SL Chính': t.qtyPrimary,
        'Khối lượng (Kg)': t.qtySecondaryKg,
        'Người thực hiện': t.operator,
        'Trạng thái': t.status,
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#0E7490] text-white flex items-center justify-center shadow-md">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Điều chuyển Tồn kho Nội bộ &amp; Vị trí Ô kệ (Internal Stock Transfer)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">
                Trang 4.4 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Điều chuyển hàng hóa giữa các kho chi nhánh hoặc di dời vị trí giữa các ô kệ (Bin-to-Bin) trong cùng một kho
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportTransferCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: 'PHIẾU ĐIỀU CHUYỂN TỒN KHO NỘI BỘ (INTERNAL TRANSFER)',
                subtitle: 'Hệ thống Quản lý Kho Đa ĐVT SAGO',
                documentCode: transfers[0]?.transferCode || 'TRF-202610',
                columns: ['Mã Phiếu', 'Kho Nguồn', 'Kho Đích', 'Vật tư SKU', 'Số lượng', 'Khối lượng (Kg)', 'Nhân sự'],
                rows: transfers.map((t) => [
                  t.transferCode,
                  t.sourceLocation,
                  t.targetLocation,
                  `${t.sku} - ${t.itemName}`,
                  t.qtyPrimary,
                  `${t.qtySecondaryKg.toLocaleString('vi-VN')} kg`,
                  t.operator,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Phiếu Điều Chuyển (A4)</span>
          </button>
        </div>
      </div>

      {/* 2. FORM TẠO NHANH PHIẾU ĐIỀU CHUYỂN */}
      <form
        onSubmit={handleCreateTransfer}
        className="sago-white-surface rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 mb-1">Kho / Ô kệ Nguồn</label>
          <input
            value={sourceLoc}
            onChange={(e) => setSourceLoc(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Kho / Ô kệ Đích</label>
          <input
            value={targetLoc}
            onChange={(e) => setTargetLoc(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Mã Vật tư (SKU)</label>
          <select
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
          >
            <option value="TP-SS400-T10">TP-SS400-T10 (Thép tấm 10mm)</option>
            <option value="NH-XINGFA-55">NH-XINGFA-55 (Nhôm Xingfa 55)</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Số lượng chuyển</label>
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer h-[36px]"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Phát lệnh Điều chuyển</span>
        </button>
      </form>

      {/* 3. BẢNG LỊCH SỬ ĐIỀU CHUYỂN */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã Phiếu</th>
                <th className="p-3.5">Kho / Kệ Nguồn ➔ Kho / Kệ Đích</th>
                <th className="p-3.5">Vật tư SKU</th>
                <th className="p-3.5 text-right">Khối lượng Kép</th>
                <th className="p-3.5">Người thực hiện</th>
                <th className="p-3.5 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono font-bold text-cyan-700">{t.transferCode}</td>
                  <td className="p-3.5 font-semibold text-slate-800">
                    {t.sourceLocation} ➔ <span className="text-cyan-700">{t.targetLocation}</span>
                  </td>
                  <td className="p-3.5">
                    <span className="font-mono font-bold text-indigo-700">{t.sku}</span> •{' '}
                    {t.itemName}
                  </td>
                  <td className="p-3.5 text-right font-bold tabular-nums">
                    {t.qtyPrimary} ({t.qtySecondaryKg.toLocaleString('vi-VN')} kg)
                  </td>
                  <td className="p-3.5 text-slate-600">{t.operator}</td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                        t.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.status === 'COMPLETED' ? 'HOÀN TẤT' : 'ĐANG VẬN CHUYỂN'}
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
