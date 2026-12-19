"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  ArrowLeft,
  Users,
  Download,
  Printer,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const PARETO_DEFECTS = [
  { reason: "Xước bề mặt khi vận chuyển nội bộ", count: 38, pct: 38, cumulative: 38 },
  { reason: "Lệch góc chấn CNC > 0.5° do đàn hồi tôn", count: 24, pct: 24, cumulative: 62 },
  { reason: "Bavia mép cắt Laser (Áp suất khí N2 sụt)", count: 18, pct: 18, cumulative: 80 },
  { reason: "Rỗ bọt khí lớp sơn tĩnh điện", count: 12, pct: 12, cumulative: 92 },
  { reason: "Sai bước ren taro M8", count: 8, pct: 8, cumulative: 100 },
];

const WORKER_SKILL_RANKING = [
  { name: "Nguyễn Văn Hùng", role: "Thợ vận hành Laser 12kW", totalMo: 142, fpy: "99.4%", defectRate: "0.6%", badge: "Bậc 5/5 (Master)" },
  { name: "Trần Minh Đức", role: "Thợ Chấn CNC Amada", totalMo: 118, fpy: "98.6%", defectRate: "1.4%", badge: "Bậc 4/5" },
  { name: "Lê Quốc Bảo", role: "Thợ Hàn MIG/TIG Kết cấu", totalMo: 96, fpy: "97.9%", defectRate: "2.1%", badge: "Bậc 4/5" },
  { name: "Phạm Hoàng Long", role: "Thợ Sơn Tĩnh điện", totalMo: 85, fpy: "96.2%", defectRate: "3.8%", badge: "Cần kèm cặp thêm" },
];

export default function QualityReportsPage() {
  const [pareto, setPareto] = useState(PARETO_DEFECTS);
  const [workers, setWorkers] = useState(WORKER_SKILL_RANKING);

  useEffect(() => {
    apiFetch<{ valueJson?: { pareto?: typeof PARETO_DEFECTS; workers?: typeof WORKER_SKILL_RANKING } }>(
      "/pricing-cpq/settings/QA_PARETO_REPORTS"
    )
      .then((res) => {
        if (res?.valueJson?.pareto) setPareto(res.valueJson.pareto);
        if (res?.valueJson?.workers) setWorkers(res.valueJson.workers);
      })
      .catch(() => {});
  }, []);

  const handleExportQualityReportsCsv = () => {
    exportToCsv(
      "SAGO_Bao_Cao_Pareto_Tay_Nghe_QA",
      workers.map((w) => ({
        "Họ tên Công nhân": w.name,
        "Vị trí Đứng máy": w.role,
        "Tổng Lệnh MO Hoàn thành": w.totalMo,
        "Tỷ lệ FPY%": w.fpy,
        "Tỷ lệ Phế phẩm": w.defectRate,
        "Xếp hạng Tay nghề": w.badge,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <BarChart3 className="w-4 h-4" />
            Phân hệ V • Trang 5.10 — Báo cáo Phân tích Chất lượng, Pareto 80/20 & Đánh giá Tay nghề
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Biểu đồ Pareto Nguyên nhân Lỗi (80/20) & Hiệu suất Tay nghề Công nhân
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Nhận diện 20% nguyên nhân gây ra 80% phế phẩm tại xưởng và thống kê tỷ lệ đạt ngay lần đầu (First Pass Yield - FPY%) theo từng thợ đứng máy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportQualityReportsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BÁO CÁO PHÂN TÍCH CHẤT LƯỢNG PARETO 80/20 & ĐÁNH GIÁ TAY NGHỀ",
                subtitle: "Phòng Đảm bảo Chất lượng SAGO QA/QC",
                documentCode: "QA-PARETO-202610",
                columns: ["Họ tên Công nhân", "Vị trí Đứng máy", "Tổng Lệnh MO", "Tỷ lệ FPY%", "Phế phẩm", "Xếp hạng"],
                rows: workers.map((w) => [w.name, w.role, `${w.totalMo}`, w.fpy, w.defectRate, w.badge]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Báo Cáo (A4)
          </button>
          <Link
            href="/quality"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại QA/QC Hub
          </Link>
        </div>
      </div>

      {/* Pareto 80/20 Chart on Pure White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-rose-600" />
            1. Phân tích Pareto 80/20 Các Nguyên nhân Gây Lỗi Hàng đầu (Tháng 03/2026)
          </h2>
          <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            3 nguyên nhân đầu chiếm đúng 80% tổng số lỗi
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {pareto.map((d, idx) => (
            <div key={d.reason} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-800">
                  #{idx + 1}. {d.reason}
                </span>
                <span className="font-mono">
                  <strong className="text-slate-900">{d.count} lỗi</strong> ({d.pct}%) • Tích lũy:{" "}
                  <strong className={d.cumulative <= 80 ? "text-rose-600" : "text-slate-500"}>
                    {d.cumulative}%
                  </strong>
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className={`h-full rounded-full ${
                    d.cumulative <= 80 ? "bg-rose-600" : "bg-slate-400"
                  }`}
                  style={{ width: `${d.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Worker Skill Matrix on Pure White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-600" />
          2. Bảng Đánh giá Tay nghề Thợ vận hành theo Tỷ lệ Đạt Ngay Lần Đầu (FPY%)
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Họ tên Công nhân</th>
                <th className="py-3 px-4">Vị trí Đứng máy</th>
                <th className="py-3 px-4 text-center">Tổng Lệnh MO Hoàn thành</th>
                <th className="py-3 px-4 text-center">Tỷ lệ FPY%</th>
                <th className="py-3 px-4 text-center">Tỷ lệ Phế phẩm</th>
                <th className="py-3 px-4 text-right">Xếp hạng Tay nghề</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {workers.map((w) => (
                <tr key={w.name} className="hover:bg-slate-50/80">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{w.name}</td>
                  <td className="py-3.5 px-4 text-slate-600">{w.role}</td>
                  <td className="py-3.5 px-4 text-center font-mono font-bold">{w.totalMo}</td>
                  <td className="py-3.5 px-4 text-center font-mono font-extrabold text-emerald-600">{w.fpy}</td>
                  <td className="py-3.5 px-4 text-center font-mono text-rose-600">{w.defectRate}</td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                      {w.badge}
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

