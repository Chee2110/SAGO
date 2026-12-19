"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  AlertTriangle,
  Download,
  Plus,
  Fuel,
  Ruler,
  Users,
  DollarSign,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";

interface VehicleRecord {
  id: string;
  plateNo: string;
  type: "TRUCK_BOX" | "CRANE_TRUCK" | "TRAILER_FLATBED";
  typeName: string;
  bedLengthM: number;
  bedWidthM: number;
  maxPayloadTon: number;
  fuelNormL100Km: number;
  inspectionExpiry: string;
  daysUntilExpiry: number;
  status: "AVAILABLE" | "ON_TRIP" | "MAINTENANCE";
  assignedDriver: string;
}

const INITIAL_VEHICLES: VehicleRecord[] = [
  {
    id: "veh-1",
    plateNo: "51D-889.24",
    type: "CRANE_TRUCK",
    typeName: "Xe Cẩu Tự Hành Hino 8 Tấn (Cẩu Unic 5T)",
    bedLengthM: 6.8,
    bedWidthM: 2.35,
    maxPayloadTon: 8.0,
    fuelNormL100Km: 22.5,
    inspectionExpiry: "15/08/2026",
    daysUntilExpiry: 138,
    status: "ON_TRIP",
    assignedDriver: "Nguyễn Văn Tài",
  },
  {
    id: "veh-2",
    plateNo: "51C-412.09",
    type: "TRAILER_FLATBED",
    typeName: "Đầu Kéo Hyundai HD1000 + Rơ-moóc Sàn 12.4m",
    bedLengthM: 12.4,
    bedWidthM: 2.5,
    maxPayloadTon: 32.0,
    fuelNormL100Km: 36.0,
    inspectionExpiry: "05/04/2026",
    daysUntilExpiry: 8,
    status: "AVAILABLE",
    assignedDriver: "Trần Quốc Tuấn",
  },
  {
    id: "veh-3",
    plateNo: "61C-551.78",
    type: "TRUCK_BOX",
    typeName: "Xe Tải Thùng Kín Isuzu 3.5 Tấn",
    bedLengthM: 4.3,
    bedWidthM: 1.95,
    maxPayloadTon: 3.5,
    fuelNormL100Km: 13.5,
    inspectionExpiry: "20/11/2026",
    daysUntilExpiry: 235,
    status: "AVAILABLE",
    assignedDriver: "Lê Minh Hoàng",
  },
  {
    id: "veh-4",
    plateNo: "50H-192.66",
    type: "CRANE_TRUCK",
    typeName: "Xe Cẩu Thaco Auman 15 Tấn",
    bedLengthM: 8.2,
    bedWidthM: 2.4,
    maxPayloadTon: 14.5,
    fuelNormL100Km: 26.0,
    inspectionExpiry: "30/03/2026",
    daysUntilExpiry: 2,
    status: "MAINTENANCE",
    assignedDriver: "Phạm Văn Sơn",
  },
];

export default function FleetVehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(INITIAL_VEHICLES);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  useEffect(() => {
    apiFetch<{ valueJson?: VehicleRecord[] }>("/pricing-cpq/settings/FLEET_VEHICLES_EXTENDED")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setVehicles(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = vehicles.filter(
    (v) => filterStatus === "ALL" || v.status === filterStatus
  );

  const handleRenewInspection = async (v: VehicleRecord) => {
    const updated: VehicleRecord[] = vehicles.map((item) =>
      item.id === v.id
        ? {
            ...item,
            inspectionExpiry: "28/03/2027",
            daysUntilExpiry: 365,
            status: "AVAILABLE",
          }
        : item
    );
    setVehicles(updated);
    try {
      await apiFetch("/pricing-cpq/settings/FLEET_VEHICLES_EXTENDED", {
        method: "PUT",
        body: JSON.stringify({ value: updated, updatedBy: "Đội trưởng Xe TMS" }),
      });
    } catch {
      // ignore fallback
    }

    emitDeptActivity({
      roomCode: "KHO_XUAT_HANG",
      deptName: "Đội Xe & Điều vận TMS",
      categoryLabel: "CẬP NHẬT ĐĂNG KIỂM ĐỘI XE",
      title: `Xe ${v.plateNo} (${v.typeName}) đã gia hạn đăng kiểm đến 28/03/2027 — Sẵn sàng nhận chuyến`,
      accentColor: "#10b981",
    });
  };

  const handleExportVehiclesCsv = () => {
    exportToCsv(
      "SAGO_Ho_So_Doi_Xe_Van_Tai_TMS",
      filtered.map((v) => ({
        "Biển kiểm soát": v.plateNo,
        "Loại xe": v.typeName,
        "Kích thước lòng thùng (m)": `${v.bedLengthM}m x ${v.bedWidthM}m`,
        "Tải trọng tối đa (Tấn)": v.maxPayloadTon,
        "Định mức Dầu (L/100km)": v.fuelNormL100Km,
        "Hạn Đăng kiểm": v.inspectionExpiry,
        "Tài xế Phụ trách": v.assignedDriver,
        "Trạng thái": v.status,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Truck className="w-4 h-4" />
            Phân hệ VI • Trang 6.1 — Quản lý Đội xe Vận tải & Định mức Kỹ thuật (Fleet Vehicle Management)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hồ sơ Đội xe, Kích thước Lòng thùng & Cảnh báo Hạn Đăng kiểm
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Quản lý tải trọng tối đa, chiều dài lòng thùng (phục vụ thuật toán ghép đơn thép hình ≥ 6m), định mức dầu Diesel và hạn kiểm định.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportVehiclesCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <Link
            href="/fleet/drivers"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <Users className="w-4 h-4 text-indigo-600" /> Hồ sơ Tài xế (6.2)
          </Link>
          <Link
            href="/fleet/tariffs"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <DollarSign className="w-4 h-4 text-emerald-600" /> Bảng giá Cước (6.3)
          </Link>
          <Link
            href="/trips/create"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Lập Chuyến Xe Mới (6.4)
          </Link>
        </div>
      </div>

      {/* White Surface Vehicle Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            {["ALL", "AVAILABLE", "ON_TRIP", "MAINTENANCE"].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filterStatus === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL"
                  ? "Tất cả phương tiện"
                  : st === "AVAILABLE"
                  ? "Đang rảnh tại bãi"
                  : st === "ON_TRIP"
                  ? "Đang đi giao hàng"
                  : "Bảo dưỡng / Sắp hết đăng kiểm"}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Biển kiểm soát & Loại xe</th>
                <th className="py-3 px-4">Kích thước Lòng thùng</th>
                <th className="py-3 px-4 text-center">Tải trọng Tối đa</th>
                <th className="py-3 px-4 text-center">Định mức Dầu</th>
                <th className="py-3 px-4">Hạn Đăng kiểm / Bảo hiểm</th>
                <th className="py-3 px-4">Tài xế Phụ trách</th>
                <th className="py-3 px-4 text-right">Trạng thái / Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-black text-sm text-slate-900">{v.plateNo}</div>
                    <div className="text-slate-600 text-[11px]">{v.typeName}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-slate-800 flex items-center gap-1">
                      <Ruler className="w-3.5 h-3.5 text-blue-600" />
                      Dài {v.bedLengthM}m × Rộng {v.bedWidthM}m
                    </div>
                    {v.bedLengthM >= 6 && (
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                        Chở được thép cây ≥ 6m
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono font-black text-slate-900">
                    {v.maxPayloadTon.toFixed(1)} Tấn
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <Fuel className="w-3.5 h-3.5 text-amber-600" /> {v.fuelNormL100Km} L/100km
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-slate-800">{v.inspectionExpiry}</div>
                    {v.daysUntilExpiry <= 15 ? (
                      <span className="text-[11px] font-bold text-rose-600 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Còn {v.daysUntilExpiry} ngày!
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-semibold">
                        Còn {v.daysUntilExpiry} ngày
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">{v.assignedDriver}</td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          v.status === "AVAILABLE"
                            ? "bg-emerald-100 text-emerald-700"
                            : v.status === "ON_TRIP"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {v.status === "AVAILABLE"
                          ? "Sẵn sàng"
                          : v.status === "ON_TRIP"
                          ? "Đang chạy chuyến"
                          : "Cần đăng kiểm"}
                      </span>
                      {v.daysUntilExpiry <= 15 && (
                        <button
                          onClick={() => handleRenewInspection(v)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Gia hạn
                        </button>
                      )}
                    </div>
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
