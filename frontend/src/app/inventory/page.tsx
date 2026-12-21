'use client';

import SectionQuickNav from '@/components/SectionQuickNav';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import {
  Boxes,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Scale,
  RotateCcw,
  Layers,
} from 'lucide-react';

interface InventoryLotItem {
  id: string;
  warehouseCode: string;
  lotNumber: string;
  binLocation: string;
  physicalQty: number;
  reservedQty: number;
  availableQty: number;
  secondaryQty: number;
  isLowStock: boolean;
  expiryDate: string | null;
  item: {
    sku: string;
    name: string;
    category: string;
    primaryUom: string;
    secondaryUom: string | null;
    conversionRatio: string | number | null;
    minStockAlert: string | number;
    unitPrice: string | number;
  };
}

interface InventoryStats {
  totalSkus: number;
  totalLots: number;
  totalPhysical: number;
  totalReserved: number;
  totalAvailable: number;
  lowStockCount: number;
  reservationRate: string | number;
}

export default function InventoryWmsPage() {
  const [lots, setLots] = useState<InventoryLotItem[]>([]);
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [warehouse, setWarehouse] = useState('ALL');
  const [search, setSearch] = useState('');

  const loadInventory = async (wh = warehouse, q = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (wh && wh !== 'ALL') params.set('warehouse', wh);
      if (q) params.set('search', q);

      const [lotsData, statsData] = await Promise.all([
        apiFetch<InventoryLotItem[]>(`/inventory?${params.toString()}`),
        apiFetch<InventoryStats>('/inventory/stats'),
      ]);
      setLots(lotsData || []);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const params = new URLSearchParams();
    if (warehouse && warehouse !== 'ALL') params.set('warehouse', warehouse);

    Promise.all([
      apiFetch<InventoryLotItem[]>(`/inventory?${params.toString()}`),
      apiFetch<InventoryStats>('/inventory/stats'),
    ])
      .then(([lotsData, statsData]) => {
        if (isMounted) {
          setLots(lotsData || []);
          setStats(statsData);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load inventory:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [warehouse]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadInventory(warehouse, search);
  };

  return (
    <div className="p-4 space-y-3.5 max-w-[1650px] mx-auto">
      <SectionQuickNav
        items={[
          { label: 'Tổng quan kho', href: '/inventory' },
          { label: 'Tồn kho', href: '/inventory/stock' },
          { label: 'Nhập kho', href: '/inventory/inbound' },
          { label: 'Xuất kho', href: '/inventory/outbound' },
          { label: 'Kiểm kê', href: '/inventory/stocktaking' },
          { label: 'Chuyển kho', href: '/inventory/transfers' },
          { label: 'Vị trí kệ', href: '/inventory/slotting' },
          { label: 'Cắt dư', href: '/inventory/off-cuts' },
          { label: 'Chi phí kho', href: '/inventory/costs' },
          { label: 'Dự báo AI', href: '/inventory/forecast-ai' },
          { label: 'Quét mã QR', href: '/pda/scan' },
          { label: 'Nhập QR', href: '/pda/inbound' },
          { label: 'Lấy hàng QR', href: '/pda/pick' },
        ]}
      />
      {/* 1. 4 Ô KPI TỔNG QUAN NGANG (Chuẩn NKNamKhanh & AnPhuCRM) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Danh mục SKU &amp; Lô kệ
            </p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight num-tabular">
              {stats?.totalSkus || 5} <span className="text-xs font-medium text-slate-500">mã SKU</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Phân bổ trên <strong className="text-slate-800">{stats?.totalLots || lots.length}</strong> vị trí Bin/Lot
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-[#0891B2] shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng tồn kho vật lý
            </p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight num-tabular">
              {(stats?.totalPhysical || 0).toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-500">ĐVT</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Tổng thực tế trên toàn bộ kho vật lý
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wide truncate">
              Đã khóa giữ cho đơn hàng
            </p>
            <p className="text-xl font-bold text-amber-600 mt-0.5 leading-tight num-tabular">
              {(stats?.totalReserved || 0).toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-500">ĐVT</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Tỷ lệ khóa giữ: <strong>{stats?.reservationRate || 0}%</strong> tồn kho
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide truncate">
              Khả dụng xuất ngay
            </p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5 leading-tight num-tabular">
              {(stats?.totalAvailable || 0).toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-500">ĐVT</span>
            </p>
            <p className="text-[11px] text-rose-600 font-semibold mt-0.5 truncate">
              Cảnh báo chạm đáy ROP: {stats?.lowStockCount || 0} lô
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. THANH CÔNG CỤ LỌC & THAO TÁC TRÊN CÙNG 1 DÒNG */}
      <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2 flex-nowrap overflow-x-auto scrollbar-none">
        <form onSubmit={handleSearch} className="flex flex-1 min-w-0 gap-1.5 items-center flex-nowrap">
          <div className="relative flex-1 min-w-[180px] max-w-[320px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã SKU, tên vật tư, số lô (Lot), vị trí kệ..."
              className="w-full h-[30px] pl-7 pr-2.5 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            className="h-[30px] w-[170px] px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer truncate shrink-0"
          >
            <option value="ALL">Kho vật lý: Tất cả ({lots.length} lô)</option>
            <option value="WH-SAGO-01">Kho Tổng SAGO 01 (Bình Dương)</option>
            <option value="WH-SAGO-02">Kho Ngoại Quan SAGO 02 (Cát Lái)</option>
          </select>

          <button
            type="submit"
            className="h-[30px] px-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11.5px] font-semibold transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            Lọc dữ liệu
          </button>

          {(search || warehouse !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setWarehouse('ALL');
                loadInventory('ALL', '');
              }}
              className="h-[30px] px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa lọc</span>
            </button>
          )}
        </form>

        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          <button
            type="button"
            onClick={() => loadInventory()}
            className="h-[30px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-700 flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#2563EB]' : 'text-slate-400'}`} />
            <span>Làm mới</span>
          </button>

          <Link
            href="/inventory/outbound"
            className="h-[30px] px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11.5px] font-semibold flex items-center gap-1.5 shadow-2xs transition shrink-0 whitespace-nowrap"
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>Soạn hàng Xuất kho (Pick-list)</span>
          </Link>
        </div>
      </div>

      {/* 3. BẢNG TRA CỨU TỒN KHO DUAL UOM */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="w-12 text-center">STT</th>
                <th className="w-36 text-center">Mã SKU</th>
                <th>Tên vật tư &amp; Nhóm hàng</th>
                <th className="w-40 text-center">Số lô (Lot) &amp; Vị trí kệ</th>
                <th className="w-32 text-right">Tồn vật lý</th>
                <th className="w-32 text-right">Đang khóa giữ</th>
                <th className="w-36 text-right">Khả dụng (ĐVT 1)</th>
                <th className="w-40 text-right">Quy đổi ĐVT 2 (Kg)</th>
                <th className="w-36 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 text-xs">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#0284C7] mb-2" />
                    <p>Đang tải dữ liệu tồn kho Dual UoM...</p>
                  </td>
                </tr>
              ) : lots.length > 0 ? (
                lots.map((lot, idx) => (
                  <tr key={lot.id}>
                    <td className="text-center font-semibold text-slate-500 text-xs num-tabular">
                      {idx + 1}
                    </td>
                    <td className="text-center font-mono font-bold text-[#0284C7] text-xs">
                      {lot.item.sku}
                    </td>
                    <td>
                      <div className="font-semibold text-slate-900">{lot.item.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Nhóm: {lot.item.category} • Hệ số quy đổi: 1 {lot.item.primaryUom} = {lot.item.conversionRatio || 1} {lot.item.secondaryUom || 'Kg'}
                      </div>
                    </td>
                    <td className="text-center">
                      <div className="font-mono font-semibold text-slate-800 text-xs">{lot.lotNumber}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono mt-0.5">
                        <MapPin className="w-3 h-3 text-[#0284C7]" /> {lot.binLocation}
                      </div>
                    </td>
                    <td className="text-right font-mono font-semibold text-slate-700 num-tabular">
                      {lot.physicalQty.toLocaleString('vi-VN')} <span className="text-[11px] text-slate-400">{lot.item.primaryUom}</span>
                    </td>
                    <td className="text-right font-mono font-semibold text-amber-600 num-tabular">
                      {lot.reservedQty > 0 ? `${lot.reservedQty.toLocaleString('vi-VN')} ${lot.item.primaryUom}` : '—'}
                    </td>
                    <td className="text-right font-mono font-bold text-emerald-700 num-tabular">
                      {lot.availableQty.toLocaleString('vi-VN')} <span className="text-[11px] font-medium">{lot.item.primaryUom}</span>
                    </td>
                    <td className="text-right font-mono font-semibold text-[#0284C7] num-tabular">
                      {lot.item.secondaryUom ? (
                        <>
                          {lot.secondaryQty.toLocaleString('vi-VN')} <span className="text-[11px]">{lot.item.secondaryUom}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-center">
                      {lot.isLowStock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-300">
                          <AlertTriangle className="w-3 h-3" /> Sắp hết tồn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> An toàn
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 text-xs">
                    Không tìm thấy lô hàng nào khớp với bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
