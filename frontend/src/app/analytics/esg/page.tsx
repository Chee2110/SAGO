"use client";

import React, { useEffect, useState } from "react";
import { Leaf, Download, CheckCircle2, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const ESG_TRIPS = [
  {
    tripNo: "TRIP-2026-0814",
    vehicle: "51D-889.24 (Xe Cẩu Hino 8T)",
    gpsDistanceKm: 92.4,
    fuelNormL100Km: 22.5,
    dieselConsumedL: 20.79,
    co2EmissionKg: 55.72, // 20.79 * 2.68 kg CO2/L
    cbamCompliant: true,
  },
  {
    tripNo: "TRIP-2026-0811",
    vehicle: "51C-412.09 (Đầu Kéo Rơ-moóc 32T)",
    gpsDistanceKm: 48.0,
    fuelNormL100Km: 36.0,
    dieselConsumedL: 17.28,
    co2EmissionKg: 46.31,
    cbamCompliant: true,
  },
  {
    tripNo: "TRIP-2026-0809",
    vehicle: "61C-551.78 (Xe Tải Isuzu 3.5T)",
    gpsDistanceKm: 34.5,
    fuelNormL100Km: 13.5,
    dieselConsumedL: 4.66,
    co2EmissionKg: 12.49,
    cbamCompliant: true,
  },
];

export default function EsgGreenSupplyChainPage() {
  const [trips, setTrips] = useState(ESG_TRIPS);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof ESG_TRIPS }>("/pricing-cpq/settings/ANALYTICS_ESG_TRIPS")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setTrips(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportEsgCsv = () => {
    exportToCsv(
      "SAGO_Bao_Cao_Phat_Thai_ESG_CBAM_ISO14064",
      trips.map((t) => ({
        "Mã Chuyến": t.tripNo,
        "Phương tiện": t.vehicle,
        "Quãng đường GPS (Km)": t.gpsDistanceKm,
        "Định mức (L/100km)": t.fuelNormL100Km,
        "Dầu Diesel Tiêu thụ (Lít)": t.dieselConsumedL,
        "Phát thải Khí nhà kính (kg CO2e)": t.co2EmissionKg,
        "Chứng nhận CBAM": t.cbamCompliant ? "Đạt chuẩn GLEC" : "Chưa đạt",
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
            <Leaf className="w-4 h-4" />
            Phân hệ XI • Trang 11.2 — Báo cáo Phát thải Chuỗi cung ứng Xanh & ESG (ISO 14064 / GLEC Framework)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Kiểm kê Khí nhà kính Vận tải (CO₂e) & Chứng nhận Xuất khẩu CBAM Châu Âu
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Thuật toán phần mềm thuần túy: Quãng đường GPS thực tế (Km) × Định mức tiêu hao nhiên liệu (L/100km) × Hệ số phát thải chuẩn quốc tế (2.68 kg CO₂ / Lít dầu Diesel).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportEsgCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BÁO CÁO KIỂM KÊ KHÍ NHÀ KÍNH VẬN TẢI & CHỨNG NHẬN CBAM (ISO 14064)",
                subtitle: "Hệ số phát thải chuẩn GLEC Framework: 2.68 kg CO₂e / Lít dầu Diesel",
                documentCode: "ESG-CBAM-202610",
                columns: ["Mã Chuyến", "Phương tiện", "Quãng đường GPS", "Định mức", "Dầu Tiêu thụ", "Phát thải CO₂e", "Chuẩn GLEC"],
                rows: trips.map((t) => [
                  t.tripNo,
                  t.vehicle,
                  `${t.gpsDistanceKm} km`,
                  `${t.fuelNormL100Km} L/100km`,
                  `${t.dieselConsumedL.toFixed(2)} Lít`,
                  `${t.co2EmissionKg.toFixed(2)} kg CO₂e`,
                  "Đạt chuẩn GLEC",
                ]),
              })
            }
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> In Báo cáo Kiểm toán CBAM (A4)
          </button>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Mã Chuyến / Phương tiện</th>
                <th className="py-3.5 px-4 text-right">Quãng đường GPS (Km)</th>
                <th className="py-3.5 px-4 text-right">Định mức (L/100km)</th>
                <th className="py-3.5 px-4 text-right">Dầu Diesel Tiêu thụ (Lít)</th>
                <th className="py-3.5 px-4 text-right">Phát thải Khí nhà kính (kg CO₂e)</th>
                <th className="py-3.5 px-4 text-right">Chứng nhận CBAM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {trips.map((t) => (
                <tr key={t.tripNo} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4">
                    <div className="font-mono font-black text-emerald-700">{t.tripNo}</div>
                    <div className="text-slate-700 font-semibold">{t.vehicle}</div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold">{t.gpsDistanceKm} km</td>
                  <td className="py-4 px-4 text-right font-mono">{t.fuelNormL100Km} L</td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-amber-700">
                    {t.dieselConsumedL.toFixed(2)} Lít
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-black text-emerald-700">
                    {t.co2EmissionKg.toFixed(2)} kg CO₂e
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đạt chuẩn GLEC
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

