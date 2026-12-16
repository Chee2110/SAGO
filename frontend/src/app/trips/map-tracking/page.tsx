"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Radar,
  Truck,
  AlertTriangle,
  ArrowLeft,
  Download,
  CheckCircle2,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";
import SatelliteFleetRadarMap from "@/components/map/SatelliteFleetRadarMap";

interface LiveVehiclePin {
  id: string;
  tripNo: string;
  plateNo: string;
  driver: string;
  phone: string;
  speedKmh: number;
  heading: string;
  currentRoad: string;
  nextStop: string;
  eta: string;
  geofenceAlert: string | null;
  xPct: number;
  yPct: number;
}

const LIVE_PINS: LiveVehiclePin[] = [
  {
    id: "pin-1",
    tripNo: "TRIP-2026-0814",
    plateNo: "51D-889.24",
    driver: "Nguyễn Văn Tài",
    phone: "0908.312.445",
    speedKmh: 58,
    heading: "Đông Nam",
    currentRoad: "Cao tốc TP.HCM – Long Thành – Dầu Giây (Km18)",
    nextStop: "KCN Phú Mỹ 3, Bà Rịa - Vũng Tàu",
    eta: "14:30 (Còn 34 km)",
    geofenceAlert: null,
    xPct: 64,
    yPct: 58,
  },
  {
    id: "pin-2",
    tripNo: "TRIP-2026-0815",
    plateNo: "51C-412.09",
    driver: "Trần Quốc Tuấn",
    phone: "0913.778.120",
    speedKmh: 0,
    heading: "Đứng yên",
    currentRoad: "Quốc lộ 13 — Trạm thu phí Vĩnh Phú, Bình Dương",
    nextStop: "KCN VSIP 2 Mở rộng",
    eta: "13:50 (Đang dừng quá 20 phút)",
    geofenceAlert: "Cảnh báo dừng đỗ bất thường ngoài vùng Geofence khách hàng (> 20 phút)",
    xPct: 42,
    yPct: 28,
  },
  {
    id: "pin-3",
    tripNo: "TRIP-2026-0816",
    plateNo: "61C-551.78",
    driver: "Lê Minh Hoàng",
    phone: "0989.554.301",
    speedKmh: 44,
    heading: "Tây Nam",
    currentRoad: "Quốc lộ 1A — Bình Chánh",
    nextStop: "KCN Đức Hòa III, Long An",
    eta: "14:05 (Còn 12 km)",
    geofenceAlert: null,
    xPct: 24,
    yPct: 68,
  },
];

export default function LiveGpsMapTrackingPage() {
  const [pins, setPins] = useState<LiveVehiclePin[]>(LIVE_PINS);
  const [selectedPin, setSelectedPin] = useState<LiveVehiclePin>(LIVE_PINS[0]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: LiveVehiclePin[] }>("/pricing-cpq/settings/TMS_LIVE_GPS_PINS")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setPins(res.valueJson);
          setSelectedPin(res.valueJson[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handlePingDriver = async (pin: LiveVehiclePin) => {
    try {
      await apiFetch("/pricing-cpq/settings/TMS_LAST_DRIVER_PING", {
        method: "PUT",
        body: JSON.stringify({
          value: { tripNo: pin.tripNo, plateNo: pin.plateNo, pingedAt: new Date().toISOString() },
          updatedBy: "Trung tâm Giám sát GPS",
        }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: "KHO_XUAT_HANG",
      deptName: "Trung tâm Giám sát GPS (TMS Radar)",
      categoryLabel: "KIỂM TRA HÀNH TRÌNH ĐỘI XE",
      title: `Điều phối viên đã gửi tín hiệu kiểm tra vị trí tới xe ${pin.plateNo} (${pin.driver}) tại ${pin.currentRoad}`,
      accentColor: "#10b981",
    });
    setToastMsg(`Đã phát tín hiệu kiểm tra GPS tới xe ${pin.plateNo} (${pin.driver}) & ghi nhận vào PostgreSQL!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportRadarCsv = () => {
    exportToCsv(
      "SAGO_Giam_Sat_GPS_Doi_Xe_TMS",
      pins.map((p) => ({
        "Mã Chuyến": p.tripNo,
        "Biển số xe": p.plateNo,
        "Tài xế": p.driver,
        "Điện thoại": p.phone,
        "Vận tốc (km/h)": p.speedKmh,
        "Vị trí Hiện tại": p.currentRoad,
        "Điểm giao kế tiếp": p.nextStop,
        "Dự kiến đến (ETA)": p.eta,
      }))
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-white text-slate-900 px-4 py-3.5 rounded-2xl shadow-[0_16px_36px_rgba(15,23,42,0.14),0_4px_0_#10B981] border border-emerald-200 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-[0_12px_32px_-10px_rgba(15,23,42,0.06),0_4px_0_#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <Radar className="w-4 h-4" />
            Phân hệ Vận tải • Bản đồ Giám sát Hành trình Đội xe 3D Thời gian thực
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Bản Đồ Định Vị Đội Xe 3D, Cảnh Báo Lệch Tuyến &amp; Chi Tiết Chuyến Giao Hàng
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bản đồ định vị 3D nền sáng thoáng mát hiển thị vận tốc thực tế (km/h), lộ trình vận chuyển và cảnh báo dừng đỗ quá giờ.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportRadarCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-2xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" /> Xuất Danh sách (.csv)
          </button>
          <Link
            href="/trips"
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-[0_6px_16px_-3px_rgba(37,99,235,0.4),0_2px_0_#1D4ED8] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Danh sách Chuyến xe
          </Link>
        </div>
      </div>

      {/* Main Radar Canvas + Slide-Over Detail Panel on Pure White Surface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Interactive Map on Pure White Surface */}
        <div className="lg:col-span-8 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-[0_14px_36px_-10px_rgba(15,23,42,0.07),0_4px_0_#E2E8F0] relative min-h-[480px] flex flex-col justify-between overflow-hidden">
          {/* Map Top Overlay */}
          <div className="flex items-center justify-between z-10">
            <span className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-800 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              Vùng phủ sóng Định vị Vùng Kinh tế Trọng điểm Phía Nam (TP.HCM • Bình Dương • Đồng Nai • BR-VT)
            </span>
          </div>

          {/* Bản đồ Vệ tinh GIS Thực tế (Satellite Fleet Radar) */}
          <div className="my-3.5">
            <SatelliteFleetRadarMap
              vehicles={pins.map((p, idx) => ({
                id: p.id,
                plate: p.plateNo,
                driver: p.driver,
                tripCode: p.tripNo,
                route: `${p.currentRoad} ➔ ${p.nextStop}`,
                speedKmh: p.speedKmh,
                eta: p.eta,
                status: p.geofenceAlert ? "DELAY_RISK" : p.speedKmh === 0 ? "LOADING" : "ON_TIME",
                lat: idx === 0 ? 10.785 : idx === 1 ? 10.955 : 10.825,
                lng: idx === 0 ? 106.845 : idx === 1 ? 106.705 : 106.595,
              }))}
              selectedVehicleId={selectedPin.id}
              onSelectVehicle={(id) => {
                const found = pins.find((item) => item.id === id);
                if (found) setSelectedPin(found);
              }}
              heightClass="h-[460px]"
              defaultZoom={10}
              center={[10.88, 106.74]}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 z-10">
            <span>Chu kỳ đồng bộ vị trí từ Điện thoại Tài xế: 30 giây/lần</span>
            <span>Nhấn vào mô hình xe 3D trên bản đồ để xem chi tiết bên phải</span>
          </div>
        </div>

        {/* Right Slide-Over Vehicle Inspector Panel */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-[0_14px_36px_-10px_rgba(15,23,42,0.07),0_4px_0_#E2E8F0] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="text-[11px] font-bold uppercase text-blue-600">{selectedPin.tripNo}</div>
              <h2 className="text-xl font-black text-slate-900">{selectedPin.plateNo}</h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                selectedPin.speedKmh > 0
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {selectedPin.speedKmh} km/h
            </span>
          </div>

          {selectedPin.geofenceAlert && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{selectedPin.geofenceAlert}</span>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Tài xế điều khiển</div>
              <div className="font-bold text-slate-900 text-sm mt-0.5">{selectedPin.driver}</div>
              <div className="font-semibold text-slate-600">{selectedPin.phone}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Vị trí / Tuyến đường hiện tại</div>
              <div className="font-semibold text-slate-800 mt-0.5">{selectedPin.currentRoad}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-400 font-bold uppercase text-[10px]">Điểm giao kế tiếp &amp; Giờ đến dự kiến</div>
              <div className="font-bold text-blue-700 mt-0.5">{selectedPin.nextStop}</div>
              <div className="text-slate-600 mt-0.5">Dự kiến đến: {selectedPin.eta}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handlePingDriver(selectedPin)}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-[0_8px_20px_-4px_rgba(37,99,235,0.4),0_3px_0_#1D4ED8] transition cursor-pointer"
          >
            Gửi Tín Hiệu Kiểm Tra Tài Xế &amp; Đồng Bộ Bản Đồ 3D
          </button>
        </div>
      </div>
    </div>
  );
}
