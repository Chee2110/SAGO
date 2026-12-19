"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const PROVINCE_DENSITY = [
  { province: "TP. Hồ Chí Minh (KCN Tân Tạo, Tân Bình, Hiệp Phước)", trips: 148, otif: "98.2%", unitCost: "1,420 ₫ / Tấn.Km" },
  { province: "Bình Dương (VSIP 1, VSIP 2, Sóng Thần, Mỹ Phước)", trips: 112, otif: "97.5%", unitCost: "1,380 ₫ / Tấn.Km" },
  { province: "Đồng Nai & Bà Rịa - Vũng Tàu (Nhơn Trạch, Phú Mỹ)", trips: 84, otif: "96.4%", unitCost: "1,310 ₫ / Tấn.Km" },
  { province: "Long An & Tiền Giang (Đức Hòa, Bến Lức)", trips: 52, otif: "96.9%", unitCost: "1,490 ₫ / Tấn.Km" },
];

export default function LogisticsBiReportPage() {
  const [provinces, setProvinces] = useState(PROVINCE_DENSITY);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof PROVINCE_DENSITY }>("/pricing-cpq/settings/BI_LOGISTICS_PROVINCES")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setProvinces(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportLogisticsCsv = () => {
    exportToCsv(
      "SAGO_Bao_Cao_KPI_Logistics_OTIF",
      provinces.map((p) => ({
        "Tuyến Tỉnh Thành / Cụm KCN": p.province,
        "Tổng Chuyến xe Tháng": p.trips,
        "Chỉ số OTIF %": p.otif,
        "Đơn giá Vận chuyển / Tấn.Km": p.unitCost,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <BarChart3 className="w-4 h-4" />
            Phân hệ XII • Trang 12.2 — Báo cáo Hiệu suất Chuỗi Cung ứng & KPI Logistics (Logistics & Supply Chain BI)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Bộ 4 Chỉ số Vàng Logistics Quốc tế (Lead Time • Fill Rate • OTIF% • Unit Freight Cost)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Phân tích hiệu quả vận chuyển đội xe nội bộ so với thuê ngoài 3PL và mật độ giao hàng theo các khu công nghiệp trọng điểm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportLogisticsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BÁO CÁO HIỆU SUẤT CHUỖI CUNG ỨNG & BỘ 4 CHỈ SỐ VÀNG LOGISTICS",
                subtitle: "Lead Time: 36.4h • Fill Rate: 98.8% • OTIF: 97.4% • Unit Cost: 1,385 ₫/Tấn.Km",
                documentCode: "BI-LOG-202610",
                columns: ["Tuyến Tỉnh Thành / Cụm KCN", "Tổng Chuyến Tháng", "Chỉ số OTIF %", "Đơn giá / Tấn.Km"],
                rows: provinces.map((p) => [p.province, `${p.trips} chuyến`, p.otif, p.unitCost]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Báo Cáo (A4)
          </button>
          <Link
            href="/reports"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Trung tâm BI
          </Link>
          <Link
            href="/reports/operations"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            Báo cáo Doanh thu & Margin (12.3) →
          </Link>
        </div>
      </div>

      {/* 4 Golden Executive KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">1. Order Lead Time</div>
          <div className="text-2xl font-black text-slate-900 mt-1">36.4 Giờ</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">Đạt cam kết SLA ≤ 48 giờ</div>
        </div>
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">2. Order Fill Rate</div>
          <div className="text-2xl font-black text-blue-600 mt-1">98.8%</div>
          <div className="text-xs text-slate-500 mt-1">Giao đủ 100% ngay đợt đầu</div>
        </div>
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">3. On-Time In-Full (OTIF)</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">97.4%</div>
          <div className="text-xs text-emerald-600 font-bold mt-1">Vượt mục tiêu chuẩn ≥ 96.0%</div>
        </div>
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">4. Unit Freight Cost</div>
          <div className="text-2xl font-black text-indigo-700 mt-1 font-mono">1,385 ₫</div>
          <div className="text-xs text-slate-500 mt-1">Chi phí bình quân / Tấn.Km</div>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <h2 className="text-sm font-extrabold text-slate-900 mb-4">
          Mật độ Giao hàng & Hiệu suất OTIF theo Tuyến Khu Công Nghiệp
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Tuyến Tỉnh Thành / Cụm KCN</th>
                <th className="py-3.5 px-4 text-center">Tổng Chuyến xe Tháng</th>
                <th className="py-3.5 px-4 text-center">Chỉ số OTIF %</th>
                <th className="py-3.5 px-4 text-right">Đơn giá Vận chuyển / Tấn.Km</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {provinces.map((p) => (
                <tr key={p.province} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4 font-bold text-slate-900">{p.province}</td>
                  <td className="py-4 px-4 text-center font-mono font-bold">{p.trips} chuyến</td>
                  <td className="py-4 px-4 text-center font-mono font-extrabold text-emerald-600">{p.otif}</td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-indigo-700">{p.unitCost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

