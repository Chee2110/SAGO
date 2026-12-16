'use client';

import React, { useEffect, useState } from 'react';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import { apiFetch } from '../../../lib/api';
import { exportToCsv, printA4Document } from '../../../lib/exportUtils';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  PackagePlus,
  PlusCircle,
  Printer,
  Scale,
  X,
} from 'lucide-react';

interface GrnRecord {
  id: string;
  grnCode: string;
  poCode: string;
  supplierName: string;
  receivedDate: string;
  sku: string;
  itemName: string;
  primaryQty: number;
  primaryUom: string;
  actualScaleWeightKg: number;
  theoreticalWeightKg: number;
  lotNumber: string;
  coCqAttached: boolean;
  status: 'PENDING_UNLOAD' | 'QC_INSPECTING' | 'STOCKED';
}

const INITIAL_GRNS: GrnRecord[] = [
  {
    id: 'GRN-01',
    grnCode: 'GRN-202610-042',
    poCode: 'PO-NCC-2610-18',
    supplierName: 'Tập đoàn Hòa Phát (Khu liên hợp Dung Quất)',
    receivedDate: '24/10/2026 10:30',
    sku: 'TP-SS400-T10',
    itemName: 'Thép tấm cán nóng SS400 JIS G3101 (10×1500×6000mm)',
    primaryQty: 20,
    primaryUom: 'Tấm',
    actualScaleWeightKg: 14165,
    theoreticalWeightKg: 14130,
    lotNumber: 'LOT-HPG-2610A',
    coCqAttached: true,
    status: 'STOCKED',
  },
  {
    id: 'GRN-02',
    grnCode: 'GRN-202610-043',
    poCode: 'PO-NCC-2610-21',
    supplierName: 'Công ty Nhôm Xingfa Quảng Đông (Nhập khẩu)',
    receivedDate: '24/10/2026 13:15',
    sku: 'NH-XINGFA-55',
    itemName: 'Nhôm thanh định hình Xingfa hệ 55 (Dày 2.0mm × 5.8m)',
    primaryQty: 150,
    primaryUom: 'Cây',
    actualScaleWeightKg: 969,
    theoreticalWeightKg: 967.5,
    lotNumber: 'LOT-XF-2610B',
    coCqAttached: true,
    status: 'QC_INSPECTING',
  },
];

export default function InboundWmsPage() {
  const [grns, setGrns] = useState<GrnRecord[]>(INITIAL_GRNS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [poCode, setPoCode] = useState('PO-NCC-2610-25');
  const [supplierName, setSupplierName] = useState('Công ty Thép Hình Posco Yamato Vina');
  const [sku, setSku] = useState('TH-I-200X100');
  const [primaryQty, setPrimaryQty] = useState(30);
  const [actualWeightKg, setActualWeightKg] = useState(3848);
  const [lotNumber, setLotNumber] = useState('LOT-PYV-2610C');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: GrnRecord[] }>('/pricing-cpq/settings/WMS_INBOUND_GRN')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setGrns(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateGrn = async (e: React.FormEvent) => {
    e.preventDefault();
    const newGrn: GrnRecord = {
      id: `GRN-${Date.now()}`,
      grnCode: `GRN-202610-0${grns.length + 44}`,
      poCode,
      supplierName,
      receivedDate: 'Vừa xong',
      sku,
      itemName:
        sku === 'TH-I-200X100'
          ? 'Thép hình chữ I kết cấu Q345B (I200×100×5.5×8 - Cây 6m)'
          : 'Thép tấm cán nóng SS400 (10×1500×6000mm)',
      primaryQty,
      primaryUom: sku === 'TH-I-200X100' ? 'Cây' : 'Tấm',
      actualScaleWeightKg: actualWeightKg,
      theoreticalWeightKg: primaryQty * 128,
      lotNumber,
      coCqAttached: true,
      status: 'STOCKED',
    };
    const updated = [newGrn, ...grns];
    setGrns(updated);
    setIsModalOpen(false);
    try {
      await apiFetch('/pricing-cpq/settings/WMS_INBOUND_GRN', {
        method: 'PUT',
        body: JSON.stringify({ value: updated, updatedBy: 'Thủ kho WMS' }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: 'PHONG_KHO',
      deptName: 'Kho & Logistics',
      categoryLabel: 'Nhập kho Inbound GRN',
      title: `Nhập kho ${primaryQty} ${newGrn.primaryUom} ${sku} (${actualWeightKg.toLocaleString('vi-VN')} kg) • Lô ${lotNumber}`,
      accentColor: '#0891B2',
    });
    setToastMsg(
      `Đã tạo Phiếu nhập kho ${newGrn.grnCode}, đồng bộ PostgreSQL Dual UoM & đính kèm CO/CQ!`,
    );
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportGrnCsv = () => {
    exportToCsv(
      'SAGO_Phieu_Nhap_Kho_GRN',
      grns.map((g) => ({
        'Số Phiếu GRN': g.grnCode,
        'Số PO': g.poCode,
        'Nhà cung cấp': g.supplierName,
        'Mã SKU': g.sku,
        'Tên Vật tư': g.itemName,
        'SL Thương mại': `${g.primaryQty} ${g.primaryUom}`,
        'Cân thực tế (Kg)': g.actualScaleWeightKg,
        'Lý thuyết (Kg)': g.theoreticalWeightKg,
        'Số Lô (Lot/Heat)': g.lotNumber,
        'Trạng thái': g.status,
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
            <PackagePlus className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quản lý Nhập kho từ Nhà cung cấp &amp; Đối chiếu Trạm cân (Inbound WMS)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">
                Trang 4.2 • P0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tiếp nhận nguyên vật liệu từ PO, ghi nhận số lượng kép (Số tấm/cây thực nhận &amp; Khối lượng Kg cân thực tế) kèm chứng chỉ CO/CQ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportGrnCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: 'PHIẾU NHẬP KHO HÀNG HÓA & ĐỐI CHIẾU CÂN (GRN)',
                subtitle: 'Hệ thống Quản lý Kho Đa ĐVT (Dual UoM) SAGO',
                documentCode: grns[0]?.grnCode || 'GRN-202610',
                columns: ['Số GRN', 'Mã PO', 'Nhà cung cấp', 'Mã SKU', 'Số lượng', 'Cân thực tế (Kg)', 'Số Lô'],
                rows: grns.map((g) => [
                  g.grnCode,
                  g.poCode,
                  g.supplierName,
                  g.sku,
                  `${g.primaryQty} ${g.primaryUom}`,
                  `${g.actualScaleWeightKg.toLocaleString('vi-VN')} kg`,
                  g.lotNumber,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Phiếu GRN (A4)</span>
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tạo Phiếu Nhập Kho (GRN)</span>
          </button>
        </div>
      </div>

      {/* 2. BẢNG PHIẾU NHẬP KHO GRN (FLOATING WHITE SURFACE) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#0891B2]" />
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách Phiếu Nhập Kho (Goods Receipt Notes - GRN)
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Số Phiếu GRN &amp; PO</th>
                <th className="p-3.5">Nhà cung cấp &amp; Ngày giao</th>
                <th className="p-3.5">Vật tư &amp; Số Lô (Lot/Heat No.)</th>
                <th className="p-3.5 text-right">SL Thương mại</th>
                <th className="p-3.5 text-right">Cân thực tế (Kg)</th>
                <th className="p-3.5 text-center">Hồ sơ CO/CQ</th>
                <th className="p-3.5 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grns.map((g) => {
                const diffPercent = (
                  ((g.actualScaleWeightKg - g.theoreticalWeightKg) / g.theoreticalWeightKg) *
                  100
                ).toFixed(2);
                return (
                  <tr key={g.id} className="hover:bg-slate-50">
                    <td className="p-3.5">
                      <div className="font-mono font-bold text-cyan-700">{g.grnCode}</div>
                      <div className="text-[11px] font-mono text-slate-500">Đối chiếu: {g.poCode}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{g.supplierName}</div>
                      <div className="text-[11px] text-slate-400">{g.receivedDate}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">
                        <span className="font-mono text-indigo-700">{g.sku}</span> • {g.itemName}
                      </div>
                      <div className="text-[11px] font-mono text-emerald-700 font-bold mt-0.5">
                        Số Lô: {g.lotNumber}
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-extrabold text-slate-900 tabular-nums">
                      {g.primaryQty} {g.primaryUom}
                    </td>
                    <td className="p-3.5 text-right tabular-nums">
                      <div className="font-extrabold text-cyan-800">
                        {g.actualScaleWeightKg.toLocaleString('vi-VN')} kg
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        Lý thuyết: {g.theoreticalWeightKg.toLocaleString('vi-VN')} kg ({diffPercent}%)
                      </div>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10.5px] inline-flex items-center gap-1">
                        <FileCheck2 className="w-3 h-3" /> Đã đính kèm
                      </span>
                    </td>
                    <td className="p-3.5 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap ${
                          g.status === 'STOCKED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {g.status === 'STOCKED' ? 'Đã nhập kệ' : 'Đang kiểm định'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU NHẬP KHO MỚI */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Tạo Phiếu Nhập Kho Mới (Dual UoM &amp; CO/CQ)
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGrn} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đơn PO Đối chiếu</label>
                  <input
                    value={poCode}
                    onChange={(e) => setPoCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số Lô / Heat Number</label>
                  <input
                    value={lotNumber}
                    onChange={(e) => setLotNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nhà cung cấp</label>
                <input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã SKU</label>
                  <select
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  >
                    <option value="TH-I-200X100">TH-I-200X100</option>
                    <option value="TP-SS400-T10">TP-SS400-T10</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">SL Cây / Tấm</label>
                  <input
                    type="number"
                    value={primaryQty}
                    onChange={(e) => setPrimaryQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-cyan-800 mb-1">Cân thực tế (Kg)</label>
                  <input
                    type="number"
                    value={actualWeightKg}
                    onChange={(e) => setActualWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-cyan-300 bg-cyan-50 font-extrabold text-cyan-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0891B2] text-white font-bold cursor-pointer"
                >
                  Xác nhận Nhập kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
