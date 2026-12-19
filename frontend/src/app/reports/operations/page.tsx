"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, ArrowLeft, Download, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const PRODUCT_LINES = [
  {
    category: "1. Kết cấu Thép & Bản mã Gia công Laser/Chấn (Make-to-Order)",
    revenue: "6,450,000,000 ₫",
    cogs: "4,837,500,000 ₫",
    grossMarginPct: "25.0%",
    conversionRate: "68.5%",
  },
  {
    category: "2. Vỏ Tủ điện Công nghiệp & Giá đỡ Pin Mặt trời Sơn tĩnh điện",
    revenue: "4,120,000,000 ₫",
    cogs: "2,966,400,000 ₫",
    grossMarginPct: "28.0%",
    conversionRate: "74.2%",
  },
  {
    category: "3. Thép Tấm / Thép Hình Thương mại Cắt theo Quy cách",
    revenue: "3,890,000,000 ₫",
    cogs: "3,306,500,000 ₫",
    grossMarginPct: "15.0%",
    conversionRate: "81.0%",
  },
];

export default function ExecutiveOperationsBiPage() {
  const [lines, setLines] = useState(PRODUCT_LINES);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof PRODUCT_LINES }>("/pricing-cpq/settings/BI_OPERATIONS_LINES")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setLines(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportOpsCsv = () => {
    exportToCsv(
      "SAGO_Bao_Cao_Doanh_Thu_Gross_Margin_BI",
      lines.map((l) => ({
        "Nhóm Ngành Sản Phẩm": l.category,
        "Doanh thu Thực hiện": l.revenue,
        "Giá vốn Hàng bán (COGS)": l.cogs,
        "Biên Lợi nhuận Gộp (%)": l.grossMarginPct,
        "Tỷ lệ Chốt Báo giá (Quote-to-Order)": l.conversionRate,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
            <TrendingUp className="w-4 h-4" />
            Phân hệ XII • Trang 12.3 — Báo cáo Tổng hợp Vận hành & Doanh thu Đơn hàng (Executive Operations BI)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Phân tích Doanh thu, Biên Lợi nhuận Gộp (Gross Margin %) & Tỷ lệ Chốt Báo giá CPQ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tổng hợp hiệu quả kinh doanh theo từng nhóm ngành gia công cơ khí và tỷ lệ chuyển đổi từ Báo giá sang Đơn hàng (Quote-to-Order Conversion Rate).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/reports/logistics"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> KPI Logistics (12.2)
          </Link>
          <button
            type="button"
            onClick={handleExportOpsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BÁO CÁO TỔNG HỢP DOANH THU, GIÁ VỐN (COGS) & BIÊN LỢI NHUẬN GỘP",
                subtitle: "Tài liệu Họp Hội đồng Quản trị & Ban Giám đốc SAGO",
                documentCode: "BI-EXEC-202610",
                columns: ["Nhóm Ngành Sản Phẩm", "Doanh thu", "Giá vốn COGS", "Gross Margin %", "Quote-to-Order"],
                rows: lines.map((l) => [l.category, l.revenue, l.cogs, l.grossMarginPct, l.conversionRate]),
              })
            }
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> In Báo cáo HĐQT (A4)
          </button>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Nhóm Ngành Sản Phẩm Gia Công / Thương Mại</th>
                <th className="py-3.5 px-4 text-right">Doanh thu Thực hiện</th>
                <th className="py-3.5 px-4 text-right">Giá vốn Hàng bán (COGS)</th>
                <th className="py-3.5 px-4 text-center">Biên Lợi nhuận Gộp (Gross Margin)</th>
                <th className="py-3.5 px-4 text-right">Tỷ lệ Chốt Báo giá (Quote-to-Order)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {lines.map((line) => (
                <tr key={line.category} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4 font-bold text-slate-900">{line.category}</td>
                  <td className="py-4 px-4 text-right font-mono font-black text-slate-900">{line.revenue}</td>
                  <td className="py-4 px-4 text-right font-mono text-slate-600">{line.cogs}</td>
                  <td className="py-4 px-4 text-center">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono font-extrabold">
                      {line.grossMarginPct}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-blue-700">
                    {line.conversionRate}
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

