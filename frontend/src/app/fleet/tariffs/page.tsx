"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DollarSign, ArrowLeft, Download, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const TARIFFS = [
  {
    zone: "Khu vực 1: Nội thành TP.HCM (Bán kính ≤ 25km)",
    truck3_5T: "850,000 ₫ / chuyến",
    crane8T: "1,850,000 ₫ / chuyến",
    trailer32T: "3,200,000 ₫ / chuyến",
    craneFee: "+ 450,000 ₫ / ca cẩu hạ hàng",
  },
  {
    zone: "Khu vực 2: KCN Bình Dương (VSIP 1, VSIP 2, Sóng Thần, Mỹ Phước)",
    truck3_5T: "1,250,000 ₫ / chuyến",
    crane8T: "2,450,000 ₫ / chuyến",
    trailer32T: "4,100,000 ₫ / chuyến",
    craneFee: "+ 500,000 ₫ / ca cẩu hạ hàng",
  },
  {
    zone: "Khu vực 3: KCN Đồng Nai & Bà Rịa - Vũng Tàu (Amata, Nhơn Trạch, Phú Mỹ)",
    truck3_5T: "1,650,000 ₫ / chuyến",
    crane8T: "3,150,000 ₫ / chuyến",
    trailer32T: "5,400,000 ₫ / chuyến",
    craneFee: "+ 650,000 ₫ / ca cẩu hạ hàng",
  },
  {
    zone: "Khu vực 4: KCN Long An & Tiền Giang (Đức Hòa, Bến Lức, Tân Hương)",
    truck3_5T: "1,400,000 ₫ / chuyến",
    crane8T: "2,750,000 ₫ / chuyến",
    trailer32T: "4,600,000 ₫ / chuyến",
    craneFee: "+ 500,000 ₫ / ca cẩu hạ hàng",
  },
];

export default function TransportTariffsPage() {
  const [tariffs, setTariffs] = useState(TARIFFS);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof TARIFFS }>("/pricing-cpq/settings/FLEET_TARIFF_ZONES")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setTariffs(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportTariffsCsv = () => {
    exportToCsv(
      "SAGO_Bang_Gia_Cuoc_Van_Tai_TMS",
      tariffs.map((t) => ({
        "Tuyến Đường / Khu vực": t.zone,
        "Xe Tải 3.5 Tấn": t.truck3_5T,
        "Xe Cẩu 8 Tấn": t.crane8T,
        "Đầu Kéo 32 Tấn": t.trailer32T,
        "Phụ phí Cẩu hạ": t.craneFee,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
            <DollarSign className="w-4 h-4" />
            Phân hệ VI • Trang 6.3 — Cấu hình Bảng giá Cước & Phụ phí Vận tải (Transport Tariffs)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Biểu phí Vận chuyển theo Khu vực Địa lý, Tải trọng Xe & Phụ phí Cẩu hàng
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động tính chi phí vận chuyển dự kiến trên Báo giá CPQ (Trang 2.3) và đối soát cước phí chuyến xe (Trang 6.8).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportTariffsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BIỂU PHÍ CƯỚC VẬN CHUYỂN & PHỤ PHÍ CẨU HẠ CÔNG TRƯỜNG",
                subtitle: "Áp dụng cho Hệ thống Tự động Tính giá CPQ & Quyết toán TMS",
                documentCode: "TARIFF-TMS-2026",
                columns: ["Khu vực Địa lý", "Xe Tải 3.5T", "Xe Cẩu 8T", "Đầu Kéo 32T", "Phụ phí Cẩu hạ"],
                rows: tariffs.map((t) => [t.zone, t.truck3_5T, t.crane8T, t.trailer32T, t.craneFee]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Biểu Phí (A4)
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
                <th className="py-3.5 px-4">Tuyến Đường / Khu Vực Giao Hàng</th>
                <th className="py-3.5 px-4 text-right">Xe Tải 3.5 Tấn (≤ 4.3m)</th>
                <th className="py-3.5 px-4 text-right">Xe Cẩu 8 Tấn (Thùng 6.8m)</th>
                <th className="py-3.5 px-4 text-right">Đầu Kéo Rơ-moóc 32 Tấn (12.4m)</th>
                <th className="py-3.5 px-4 text-right">Phụ phí Cẩu hạ tại Công trường</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {tariffs.map((t) => (
                <tr key={t.zone} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4 font-bold text-slate-900">{t.zone}</td>
                  <td className="py-4 px-4 text-right font-mono font-semibold text-slate-700">{t.truck3_5T}</td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-blue-700">{t.crane8T}</td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-indigo-700">{t.trailer32T}</td>
                  <td className="py-4 px-4 text-right font-mono text-emerald-700 font-semibold">{t.craneFee}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

