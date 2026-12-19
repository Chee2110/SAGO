"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import {
  Truck,
  PackageCheck,
  Ruler,
  Weight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface PendingDeliveryOrder {
  id: string;
  doNo: string;
  customer: string;
  destination: string;
  weightKg: number;
  maxLengthM: number;
  requiresCrane: boolean;
  selected: boolean;
}

const INITIAL_DOS: PendingDeliveryOrder[] = [
  {
    id: "do-1",
    doNo: "DO-2026-0512",
    customer: "Tập đoàn Xây dựng Coteccons",
    destination: "Công trường KCN Phú Mỹ 3, Bà Rịa - Vũng Tàu",
    weightKg: 4250,
    maxLengthM: 6.0,
    requiresCrane: true,
    selected: true,
  },
  {
    id: "do-2",
    doNo: "DO-2026-0515",
    customer: "Nhà máy Kết cấu Thép Đại Dũng",
    destination: "KCN Nhơn Trạch 2, Đồng Nai (Cùng tuyến QL51)",
    weightKg: 2800,
    maxLengthM: 5.8,
    requiresCrane: true,
    selected: true,
  },
  {
    id: "do-3",
    doNo: "DO-2026-0519",
    customer: "Công ty Điện công nghiệp Phúc Thịnh",
    destination: "KCN Tân Bình, TP.HCM",
    weightKg: 950,
    maxLengthM: 2.2,
    requiresCrane: false,
    selected: false,
  },
];

export default function TripDispatcherCreatePage() {
  const [orders, setOrders] = useState<PendingDeliveryOrder[]>(INITIAL_DOS);
  const [selectedVehicle, setSelectedVehicle] = useState<"CRANE_8T" | "TRUCK_3_5T" | "TRAILER_32T">("CRANE_8T");
  const [dispatchedTripNo, setDispatchedTripNo] = useState<string | null>(null);

  const selectedOrders = orders.filter((o) => o.selected);
  const totalWeightKg = selectedOrders.reduce((acc, o) => acc + o.weightKg, 0);
  const maxItemLengthM = selectedOrders.reduce((acc, o) => Math.max(acc, o.maxLengthM), 0);

  const vehicleCapKg =
    selectedVehicle === "CRANE_8T" ? 8000 : selectedVehicle === "TRUCK_3_5T" ? 3500 : 32000;
  const vehicleBedLengthM =
    selectedVehicle === "CRANE_8T" ? 6.8 : selectedVehicle === "TRUCK_3_5T" ? 4.3 : 12.4;

  const weightPct = Math.min(100, Math.round((totalWeightKg / vehicleCapKg) * 100));
  const isLengthValid = maxItemLengthM <= vehicleBedLengthM;
  const isWeightValid = totalWeightKg <= vehicleCapKg;

  const toggleOrder = (id: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, selected: !o.selected } : o))
    );
  };

  const handleDispatchTrip = async () => {
    const tripCode = `TRIP-2026-0${Math.floor(810 + Math.random() * 180)}`;
    try {
      await apiFetch("/transportation/trips", {
        method: "POST",
        body: JSON.stringify({
          tripCode,
          driverName: selectedVehicle === "CRANE_8T" ? "Nguyễn Văn Tài" : "Trần Quốc Tuấn",
          totalWeightKg,
          stops: selectedOrders.map((o, idx) => ({
            stopSequence: idx + 1,
            customerName: o.customer,
            address: o.destination,
          })),
        }),
      });
    } catch {
      // Fallback local state
    }
    setDispatchedTripNo(tripCode);

    emitDeptActivity({
      roomCode: "KHO_XUAT_HANG",
      deptName: "Trung tâm Điều vận TMS",
      categoryLabel: "PHÁT LỆNH CHUYẾN XE (DISPATCH)",
      title: `Đã lập ${tripCode} ghép ${selectedOrders.length} DO (${(totalWeightKg / 1000).toFixed(2)} Tấn) giao bằng xe 51D-889.24`,
      accentColor: "#2563eb",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Truck className="w-4 h-4" />
            Phân hệ VI • Trang 6.4 — Bàn Điều phối Gom đơn & Lập Chuyến Xe (Trip Dispatcher Console)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Ghép Đơn Hàng Đa Điểm (Multi-Stop Consolidation) & Kiểm tra Khổ Thùng Xe
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động kiểm tra ràng buộc Tải trọng (Kg) và Chiều dài thanh thép tối đa (m) so với kích thước lòng thùng xe.
          </p>
        </div>

        <Link
          href="/trips"
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold border border-slate-200 flex items-center gap-1.5 self-start"
        >
          Danh sách Chuyến xe (6.5) <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 2-Column Dispatcher Console on Pure White Surfaces */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Ready Delivery Orders */}
        <div className="lg:col-span-7 sago-white-surface p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-blue-600" />
              1. Các Phiếu Xuất Kho (DO) Đã Qua OQC — Chờ Ghép Chuyến
            </h2>
            <span className="text-xs font-bold text-blue-600">
              Đã chọn: {selectedOrders.length} điểm giao
            </span>
          </div>

          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                onClick={() => toggleOrder(o.id)}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer ${
                  o.selected
                    ? "border-blue-600 bg-blue-50/30"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={o.selected}
                      onChange={() => {}}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span className="font-mono font-black text-sm text-slate-900">{o.doNo}</span>
                    <span className="text-xs font-bold text-slate-700">— {o.customer}</span>
                  </div>
                  {o.requiresCrane && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                      Yêu cầu Xe Cẩu
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 mt-1.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" /> {o.destination}
                </div>

                <div className="flex items-center gap-4 mt-2 pt-2 border-t border-slate-100 text-xs font-mono">
                  <span className="font-bold text-slate-800">
                    Trọng lượng cân thực tế: {o.weightKg.toLocaleString("vi-VN")} Kg
                  </span>
                  <span className="font-bold text-indigo-700">
                    Chiều dài kiện lớn nhất: {o.maxLengthM.toFixed(1)} m
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Vehicle Selector & Load Utilization Bar */}
        <div className="lg:col-span-5 sago-white-surface p-6 rounded-2xl border border-slate-200 shadow-md space-y-5">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-600" />
            2. Chọn Phương tiện & Kiểm tra Thanh Tải Trọng
          </h2>

          <div className="space-y-2.5 text-xs">
            {[
              {
                id: "CRANE_8T",
                label: "51D-889.24 — Xe Cẩu Tự Hành Hino 8 Tấn (Thùng dài 6.8m)",
                driver: "Tài xế: Nguyễn Văn Tài",
              },
              {
                id: "TRUCK_3_5T",
                label: "61C-551.78 — Xe Tải Thùng Kín 3.5 Tấn (Thùng dài 4.3m)",
                driver: "Tài xế: Lê Minh Hoàng",
              },
              {
                id: "TRAILER_32T",
                label: "51C-412.09 — Đầu Kéo Rơ-moóc Sàn 32 Tấn (Dài 12.4m)",
                driver: "Tài xế: Trần Quốc Tuấn",
              },
            ].map((v) => (
              <div
                key={v.id}
                onClick={() => setSelectedVehicle(v.id as "CRANE_8T" | "TRUCK_3_5T" | "TRAILER_32T")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition ${
                  selectedVehicle === v.id
                    ? "border-emerald-600 bg-emerald-50/40"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="font-bold text-slate-900">{v.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{v.driver}</div>
              </div>
            ))}
          </div>

          {/* Load Bar */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="font-bold text-slate-700">
                  Tải trọng ghép: {totalWeightKg.toLocaleString("vi-VN")} / {vehicleCapKg.toLocaleString("vi-VN")} Kg
                </span>
                <span className={`font-black ${isWeightValid ? "text-emerald-600" : "text-rose-600"}`}>
                  {weightPct}%
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${isWeightValid ? "bg-emerald-600" : "bg-rose-600"}`}
                  style={{ width: `${weightPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200">
              <span>Kiểm tra khổ dài lòng thùng ({vehicleBedLengthM}m):</span>
              {isLengthValid ? (
                <span className="font-bold text-emerald-600 inline-flex items-center gap-1 whitespace-nowrap">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> Đạt (Kiện dài nhất {maxItemLengthM}m)
                </span>
              ) : (
                <span className="font-bold text-rose-600 inline-flex items-center gap-1 whitespace-nowrap">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> Quá khổ thùng ({maxItemLengthM}m &gt; {vehicleBedLengthM}m)!
                </span>
              )}
            </div>
          </div>

          <button
            disabled={!isLengthValid || !isWeightValid || selectedOrders.length === 0}
            onClick={handleDispatchTrip}
            className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black text-xs shadow-lg transition cursor-pointer"
          >
            PHÁT LỆNH CHUYẾN XE & ĐẨY XUỐNG APP TÀI XẾ
          </button>

          {dispatchedTripNo && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-bold flex items-center justify-between">
              <span>Đã phát hành chuyến {dispatchedTripNo} thành công!</span>
              <Link href="/trips/map-tracking" className="underline text-emerald-900">
                Xem Radar GPS →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
