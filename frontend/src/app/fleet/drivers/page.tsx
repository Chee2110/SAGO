"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Star,
  Phone,
  MapPin,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const DRIVERS = [
  {
    id: "drv-1",
    name: "Nguyễn Văn Tài",
    phone: "0908.312.445",
    licenseClass: "Hạng C + Chứng chỉ Vận hành Cẩu tự hành",
    licenseExpiry: "12/09/2028",
    vehiclePlate: "51D-889.24",
    completedTrips: 318,
    onTimeRate: "99.1%",
    rating: 4.95,
    status: "ON_TRIP",
    currentLocation: "QL51 — Trạm thu phí Long Phước (Đang giao KCN Phú Mỹ)",
  },
  {
    id: "drv-2",
    name: "Trần Quốc Tuấn",
    phone: "0913.778.120",
    licenseClass: "Hạng FC (Đầu kéo Sơ-mi Rơ-moóc)",
    licenseExpiry: "20/05/2027",
    vehiclePlate: "51C-412.09",
    completedTrips: 412,
    onTimeRate: "98.5%",
    rating: 4.9,
    status: "AVAILABLE",
    currentLocation: "Bãi xe Kho Tổng SAGO — KCN Tân Tạo",
  },
  {
    id: "drv-3",
    name: "Lê Minh Hoàng",
    phone: "0989.554.301",
    licenseClass: "Hạng C",
    licenseExpiry: "04/11/2029",
    vehiclePlate: "61C-551.78",
    completedTrips: 195,
    onTimeRate: "97.4%",
    rating: 4.82,
    status: "AVAILABLE",
    currentLocation: "Bãi xe Kho Bình Dương — VSIP 1",
  },
];

export default function FleetDriversPage() {
  const [drivers, setDrivers] = useState(DRIVERS);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof DRIVERS }>("/pricing-cpq/settings/FLEET_DRIVERS_LIST")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setDrivers(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportDriversCsv = () => {
    exportToCsv(
      "SAGO_Danh_Ba_Tai_Xe_TMS",
      drivers.map((d) => ({
        "Họ tên Tài xế": d.name,
        "Số điện thoại": d.phone,
        "Hạng GPLX & Chứng chỉ": d.licenseClass,
        "Hạn GPLX": d.licenseExpiry,
        "Xe Phụ trách": d.vehiclePlate,
        "Số Chuyến Hoàn tất": d.completedTrips,
        "Tỷ lệ Đúng giờ": d.onTimeRate,
        "Điểm Tín nhiệm": d.rating,
        "Vị trí GPS Hiện tại": d.currentLocation,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <Users className="w-4 h-4" />
            Phân hệ VI • Trang 6.2 — Quản lý Hồ sơ Tài xế & Chỉ số Tín nhiệm (Driver Management)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Danh bạ Tài xế, Hạng Bằng Lái (C / FC) & Đánh giá Giao hàng Đúng giờ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kiểm soát chứng chỉ vận hành cẩu tự hành, thời hạn giấy phép lái xe FC và định vị trạng thái GPS thực tế từ Mobile App Tài xế.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportDriversCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "HỒ SƠ ĐỘI NGŨ TÀI XẾ & CHỈ SỐ TÍN NHIỆM GIAO HÀNG",
                subtitle: "Hệ thống Quản lý Vận tải & Điều độ Đội xe (SAGO TMS)",
                documentCode: "DRV-TMS-202610",
                columns: ["Họ tên", "Điện thoại", "Hạng Bằng & Chứng chỉ", "Xe Phụ trách", "Số chuyến", "Đúng giờ", "Đánh giá"],
                rows: drivers.map((d) => [
                  d.name,
                  d.phone,
                  d.licenseClass,
                  d.vehiclePlate,
                  `${d.completedTrips} chuyến`,
                  d.onTimeRate,
                  `${d.rating} / 5.0`,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Danh Bạ (A4)
          </button>
          <Link
            href="/fleet/vehicles"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Đội xe Vận tải (6.1)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Họ tên & Điện thoại</th>
                <th className="py-3 px-4">Hạng Bằng Lái & Chứng chỉ</th>
                <th className="py-3 px-4">Xe Phụ trách</th>
                <th className="py-3 px-4 text-center">Số Chuyến / Đúng giờ</th>
                <th className="py-3 px-4 text-center">Điểm Tín nhiệm</th>
                <th className="py-3 px-4">Vị trí GPS Hiện tại</th>
                <th className="py-3 px-4 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {drivers.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">{d.name}</div>
                    <div className="text-slate-500 flex items-center gap-1 mt-0.5 font-mono text-[11px]">
                      <Phone className="w-3 h-3" /> {d.phone}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">{d.licenseClass}</div>
                    <div className="text-[11px] text-slate-500">Hạn GPLX: {d.licenseExpiry}</div>
                  </td>
                  <td className="py-4 px-4 font-mono font-black text-blue-600">{d.vehiclePlate}</td>
                  <td className="py-4 px-4 text-center font-mono">
                    <span className="font-bold text-slate-900">{d.completedTrips} chuyến</span> •{" "}
                    <span className="text-emerald-600 font-bold">{d.onTimeRate}</span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {d.rating}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-slate-600 max-w-xs">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" /> {d.currentLocation}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        d.status === "AVAILABLE"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {d.status === "AVAILABLE" ? "Đang chờ lệnh" : "Đang đi giao"}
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

