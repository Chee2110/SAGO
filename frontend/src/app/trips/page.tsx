"use client";

import SectionQuickNav from '@/components/SectionQuickNav';
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";
import {
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  DollarSign,
  Plus,
  Radar,
  Navigation,
} from "lucide-react";

const TRIPS = [
  {
    id: "tr-1",
    tripNo: "TRIP-2026-0814",
    vehicle: "51D-889.24 (Xe Cẩu Hino 8T)",
    driver: "Nguyễn Văn Tài",
    route: "Kho Tân Tạo → KCN Nhơn Trạch 2 → KCN Phú Mỹ 3",
    stopsCompleted: 1,
    totalStops: 2,
    weightKg: 7050,
    codAmount: "45,000,000 ₫",
    status: "IN_TRANSIT",
    eta: "14:30 hôm nay",
  },
  {
    id: "tr-2",
    tripNo: "TRIP-2026-0811",
    vehicle: "51C-412.09 (Đầu Kéo Rơ-moóc 32T)",
    driver: "Trần Quốc Tuấn",
    route: "Kho Tân Tạo → Công trường VSIP 2 Bình Dương",
    stopsCompleted: 1,
    totalStops: 1,
    weightKg: 28400,
    codAmount: "0 ₫ (Công nợ 30 ngày)",
    status: "COMPLETED_POD",
    eta: "Đã hoàn tất 10:15",
  },
  {
    id: "tr-3",
    tripNo: "TRIP-2026-0809",
    vehicle: "61C-551.78 (Xe Tải Isuzu 3.5T)",
    driver: "Lê Minh Hoàng",
    route: "Kho Bình Dương → KCN Tân Bình → KCN Vĩnh Lộc",
    stopsCompleted: 2,
    totalStops: 2,
    weightKg: 3120,
    codAmount: "18,500,000 ₫",
    status: "COMPLETED_POD",
    eta: "Đã hoàn tất 09:40",
  },
];

export default function TripsHubPage() {
  const [trips, setTrips] = useState(TRIPS);

  useEffect(() => {
    apiFetch<any[]>("/transportation/trips")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped = res.slice(0, 5).map((t, i) => ({
            id: t.id || `tr-db-${i}`,
            tripNo: t.tripCode || `TRIP-2026-08${20 + i}`,
            vehicle: t.vehicle?.licensePlate
              ? `${t.vehicle.licensePlate} (${t.vehicle.vehicleType || "Xe Cẩu"})`
              : "51D-889.24 (Xe Cẩu Hino 8T)",
            driver: t.driverName || "Nguyễn Văn Tài",
            route: t.routeSummary || "Kho Tân Tạo → KCN Nhơn Trạch 2 → KCN Phú Mỹ 3",
            stopsCompleted: t.stops?.filter((s: any) => s.status === "DELIVERED").length || 1,
            totalStops: t.stops?.length || 2,
            weightKg: Number(t.totalWeightKg || 6800),
            codAmount: "45,000,000 ₫",
            status: t.status === "COMPLETED" ? "COMPLETED_POD" : "IN_TRANSIT",
            eta: "14:30 hôm nay",
          }));
          setTrips([...mapped, ...TRIPS]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      <SectionQuickNav
        items={[
          { label: 'Danh sách chuyến xe', href: '/trips' },
          { label: 'Tạo chuyến mới', href: '/trips/create' },
          { label: 'Theo dõi vị trí xe', href: '/trips/map-tracking' },
          { label: 'Xác nhận giao hàng', href: '/trips/pod' },
          { label: 'Tính cước xe', href: '/trips/reconciliation' },
          { label: 'Xe tải', href: '/fleet/vehicles' },
          { label: 'Tài xế', href: '/fleet/drivers' },
          { label: 'Bảng giá cước', href: '/fleet/tariffs' },
        ]}
      />
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Truck className="w-4 h-4" />
            Phân hệ VI • Trang 6.5 — Danh sách Chuyến xe & Theo dõi Giao hàng (Trips Hub)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quản lý Lộ trình Chuyến xe Đa điểm (Multi-Stop Trips) & Tiến độ Giao hàng
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi toàn trình từ lúc xuất bãi, giao hàng từng điểm, ký nhận điện tử e-POD cho đến khi nộp tiền COD và đối soát vé cầu đường.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                "SAGO-TMS-Trips",
                ["Mã Chuyến", "Phương tiện", "Tài xế", "Lộ trình", "Điểm giao", "Trọng lượng (Kg)", "COD", "Trạng thái"],
                trips.map((t) => [
                  t.tripNo,
                  t.vehicle,
                  t.driver,
                  t.route,
                  `${t.stopsCompleted}/${t.totalStops}`,
                  t.weightKg,
                  t.codAmount,
                  t.status,
                ])
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" /> Xuất CSV
          </button>
          <Link
            href="/trips/map-tracking"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <Radar className="w-4 h-4 text-emerald-600" /> Bản đồ Radar GPS (6.6)
          </Link>
          <Link
            href="/trips/pod"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <FileSignature className="w-4 h-4 text-indigo-600" /> Kho Chứng từ POD (6.7)
          </Link>
          <Link
            href="/trips/reconciliation"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <DollarSign className="w-4 h-4 text-amber-600" /> Đối soát Cước & COD (6.8)
          </Link>
          <Link
            href="/trips/create"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Lập Chuyến Mới (6.4)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-5 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-3 whitespace-nowrap">Mã Chuyến / Phương tiện</th>
                <th className="py-3 px-3">Lộ trình Giao hàng</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">Tiến độ</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Trọng lượng</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Thu hộ COD</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái / ETA</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {trips.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-3">
                    <div className="font-mono font-black text-blue-600 text-xs whitespace-nowrap">{t.tripNo}</div>
                    <div className="font-semibold text-slate-800 text-[11.5px]">{t.vehicle}</div>
                    <div className="text-[11px] text-slate-500">Tài xế: {t.driver}</div>
                  </td>
                  <td className="py-3.5 px-3 font-medium text-slate-800 max-w-[220px]">{t.route}</td>
                  <td className="py-3.5 px-3 text-center font-mono font-bold whitespace-nowrap">
                    {t.stopsCompleted}/{t.totalStops} điểm
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    {t.weightKg.toLocaleString('vi-VN')} Kg
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                    {t.codAmount}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {t.status === "IN_TRANSIT" ? (
                      <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                        <Navigation className="w-3 h-3 shrink-0" /> Đang giao ({t.eta})
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã ký POD ({t.eta})
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right whitespace-nowrap">
                    <Link
                      href="/trips/map-tracking"
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white font-bold text-[11px] whitespace-nowrap"
                    >
                      Định vị GPS
                    </Link>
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
