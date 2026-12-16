'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Download,
  Filter,
  Layers,
  MapPin,
  Printer,
  QrCode,
  Scale,
  Search,
} from 'lucide-react';

interface LotStockLedgerRow {
  id: string;
  sku: string;
  itemName: string;
  lotNo: string;
  heatNo: string;
  warehouseCode: string;
  binLocation: string;
  primaryQty: number;
  primaryUom: string;
  secondaryWeightKg: number;
  reservedQty: number;
  availableQty: number;
  agingDays: number;
  qcStatus: 'RELEASED' | 'QUARANTINE_IQC' | 'RESERVED_MO';
}

const INITIAL_LEDGER: LotStockLedgerRow[] = [
  {
    id: 'LOT-01',
    sku: 'TP-SS400-T10',
    itemName: 'Thép tấm cán nóng SS400 10×1500×6000mm',
    lotNo: 'LOT-2610-A01',
    heatNo: 'HEAT-POSCO-9981',
    warehouseCode: 'WH-VSIP1 (Bình Dương)',
    binLocation: 'ZONE-A • RACK-02 • BIN-01',
    primaryQty: 46,
    primaryUom: 'Tấm',
    secondaryWeightKg: 32499,
    reservedQty: 12,
    availableQty: 34,
    agingDays: 14,
    qcStatus: 'RELEASED',
  },
  {
    id: 'LOT-02',
    sku: 'TP-Q345B-I200',
    itemName: 'Thép hình chữ I200×100×5.5×8mm Q345B (Cây 6m)',
    lotNo: 'LOT-2610-A08',
    heatNo: 'HEAT-HPG-4412',
    warehouseCode: 'WH-VSIP1 (Bình Dương)',
    binLocation: 'ZONE-A • CANTILEVER-04',
    primaryQty: 85,
    primaryUom: 'Cây 6m',
    secondaryWeightKg: 10880,
    reservedQty: 20,
    availableQty: 65,
    agingDays: 9,
    qcStatus: 'RELEASED',
  },
  {
    id: 'LOT-03',
    sku: 'ALU-XF55-6M',
    itemName: 'Thanh nhôm định hình Xingfa hệ 55 6063-T5 dày 2.0mm',
    lotNo: 'LOT-2609-XF19',
    heatNo: 'LOT-ALU-QD-881',
    warehouseCode: 'WH-VSIP1 (Bình Dương)',
    binLocation: 'ZONE-B • RACK-05 • BIN-03',
    primaryQty: 140,
    primaryUom: 'Cây 6m',
    secondaryWeightKg: 1316,
    reservedQty: 35,
    availableQty: 105,
    agingDays: 42,
    qcStatus: 'RELEASED',
  },
  {
    id: 'LOT-04',
    sku: 'STL-SPCC-1.5MM',
    itemName: 'Thép cuộn cán nguội SPCC-SD 1.5×1250mm',
    lotNo: 'COIL-2611-F04',
    heatNo: 'HEAT-FHS-7720',
    warehouseCode: 'WH-BIENHOA (Đồng Nai)',
    binLocation: 'ZONE-C • COIL-CRADLE-02',
    primaryQty: 3,
    primaryUom: 'Cuộn',
    secondaryWeightKg: 14850,
    reservedQty: 0,
    availableQty: 3,
    agingDays: 2,
    qcStatus: 'QUARANTINE_IQC',
  },
];

export default function DetailedDualUomStockLedgerPage() {
  const [ledger, setLedger] = useState<LotStockLedgerRow[]>(INITIAL_LEDGER);
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [selectedLot, setSelectedLot] = useState<LotStockLedgerRow>(INITIAL_LEDGER[0]);

  useEffect(() => {
    apiFetch<any[]>('/inventory')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: LotStockLedgerRow[] = res.slice(0, 6).map((inv, idx) => ({
            id: inv.id || `LOT-DB-${idx}`,
            sku: inv.item?.sku || `SKU-2026-${idx + 1}`,
            itemName: inv.item?.name || 'Vật tư kim loại tồn kho Dual UoM',
            lotNo: inv.lotNumber || `LOT-2611-0${idx + 1}`,
            heatNo: inv.heatNumber || `HEAT-MILL-90${idx}`,
            warehouseCode: inv.warehouse?.name || 'WH-VSIP1 (Bình Dương)',
            binLocation: inv.binLocation || `ZONE-A • RACK-0${idx + 1}`,
            primaryQty: Number(inv.qtyOnHand || 50),
            primaryUom: inv.item?.baseUom || 'Tấm',
            secondaryWeightKg: Number(inv.weightKg || 12500),
            reservedQty: Number(inv.qtyReserved || 10),
            availableQty: Math.max(0, Number(inv.qtyOnHand || 50) - Number(inv.qtyReserved || 10)),
            agingDays: 12 + idx * 5,
            qcStatus: 'RELEASED',
          }));
          setLedger([...mapped, ...INITIAL_LEDGER]);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = ledger.filter((row) => {
    const matchWh = warehouseFilter === 'ALL' || row.warehouseCode.includes(warehouseFilter);
    const matchQ =
      row.sku.toLowerCase().includes(search.toLowerCase()) ||
      row.itemName.toLowerCase().includes(search.toLowerCase()) ||
      row.lotNo.toLowerCase().includes(search.toLowerCase()) ||
      row.heatNo.toLowerCase().includes(search.toLowerCase());
    return matchWh && matchQ;
  });

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/inventory"
            className="w-10 h-10 rounded-xl bg-white border border-rose-200 flex items-center justify-center text-slate-700 hover:bg-rose-50"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">
                Tra cứu Tồn kho Chi tiết Đa ĐVT (Dual UoM) &amp; Sổ Cái Thẻ Kho Lô/Cuộn
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                Trang 4.2 • SCR-18 • Dual UoM Lot/Heat Ledger
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi song song Đơn vị Đếm (Tấm, Cây, Cuộn) và Khối lượng Cân thực tế (Kg) theo từng Số Lô (Lot No.) &amp; Mẻ nấu luyện kim (Heat No.)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-The-Kho-Dual-UoM-Trang-4-2',
                ['Mã SKU', 'Tên Vật tư', 'Số Lot', 'Số Heat', 'Kho', 'Vị trí Kệ', 'Tồn ĐVT Gốc', 'ĐVT', 'Khối lượng (Kg)', 'Đã giữ chỗ', 'Khả dụng (ATP)'],
                filtered.map((r) => [
                  r.sku,
                  r.itemName,
                  r.lotNo,
                  r.heatNo,
                  r.warehouseCode,
                  r.binLocation,
                  r.primaryQty,
                  r.primaryUom,
                  r.secondaryWeightKg,
                  r.reservedQty,
                  r.availableQty,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Xuất Sổ Kho CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document(
                'BÁO CÁO THẺ KHO CHI TIẾT ĐA ĐVT (DUAL UoM STOCK LEDGER)',
                `<table>
                  <thead>
                    <tr><th>SKU</th><th>Tên Vật tư</th><th>Lot / Heat No.</th><th>Vị trí Kệ</th><th>Tồn ĐVT</th><th>Tồn Cân (Kg)</th><th>Khả dụng</th></tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map(
                        (r) =>
                          `<tr><td><strong>${r.sku}</strong></td><td>${r.itemName}</td><td>${r.lotNo} / ${r.heatNo}</td><td>${r.binLocation}</td><td>${r.primaryQty} ${r.primaryUom}</td><td>${r.secondaryWeightKg.toLocaleString('vi-VN')} kg</td><td><strong>${r.availableQty} ${r.primaryUom}</strong></td></tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>`,
              )
            }
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#152C4A] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In Thẻ Kho A4</span>
          </button>
        </div>
      </div>

      {/* 2. FILTER BAR & MAIN TABLE ON PURE WHITE SURFACE (#FFFFFF) */}
      <div className="sago-white-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            {['ALL', 'VSIP1', 'BIENHOA'].map((wh) => (
              <button
                key={wh}
                type="button"
                onClick={() => setWarehouseFilter(wh)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  warehouseFilter === wh
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {wh === 'ALL' ? 'Tất cả Kho nhánh' : `Kho ${wh}`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã SKU, Lot No., Heat No., quy cách..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3">Mã SKU &amp; Quy cách Vật tư</th>
                <th className="p-3">Số Lô (Lot No.) &amp; Mẻ nấu (Heat No.)</th>
                <th className="p-3">Kho &amp; Vị trí Ô Kệ (Bin)</th>
                <th className="p-3 text-right">ĐVT Gốc (Tấm/Cây)</th>
                <th className="p-3 text-right">Khối lượng Cân (Kg)</th>
                <th className="p-3 text-right">Đã Giữ chỗ / Khả dụng</th>
                <th className="p-3 text-center">Tuổi tồn (FIFO)</th>
                <th className="p-3 text-center">Trạng thái QC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedLot(row)}
                  className={`hover:bg-rose-50/40 cursor-pointer transition ${
                    selectedLot.id === row.id ? 'bg-rose-50/60' : ''
                  }`}
                >
                  <td className="p-3">
                    <div className="font-mono font-extrabold text-rose-700">{row.sku}</div>
                    <div className="font-bold text-slate-900">{row.itemName}</div>
                  </td>
                  <td className="p-3 font-mono">
                    <div className="font-extrabold text-indigo-700">{row.lotNo}</div>
                    <div className="text-[11px] text-slate-500">{row.heatNo}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-800">{row.warehouseCode}</div>
                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500" /> {row.binLocation}
                    </div>
                  </td>
                  <td className="p-3 text-right font-mono font-extrabold text-slate-900">
                    {row.primaryQty.toLocaleString('vi-VN')} {row.primaryUom}
                  </td>
                  <td className="p-3 text-right font-mono font-extrabold text-emerald-700">
                    {row.secondaryWeightKg.toLocaleString('vi-VN')} kg
                  </td>
                  <td className="p-3 text-right font-mono">
                    <span className="text-amber-700 font-bold">{row.reservedQty} giữ</span> /{' '}
                    <span className="text-emerald-700 font-extrabold">
                      {row.availableQty} {row.primaryUom}
                    </span>
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-slate-700">
                    {row.agingDays} ngày
                  </td>
                  <td className="p-3 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap ${
                        row.qcStatus === 'RELEASED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {row.qcStatus === 'RELEASED' ? 'Đạt kiểm định' : 'Chờ kiểm định'}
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
