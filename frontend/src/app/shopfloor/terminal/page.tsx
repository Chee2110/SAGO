"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { printA4Document } from "@/lib/exportUtils";
import {
  Cpu,
  Play,
  Pause,
  CheckCircle2,
  AlertOctagon,
  FileCode2,
  QrCode,
  Wrench,
  Layers,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

type TerminalTab = "TBL-01" | "TBL-02" | "TBL-03" | "TBL-04";

export default function ShopfloorTabletTerminalPage() {
  const [activeTab, setActiveTab] = useState<TerminalTab>("TBL-01");
  const [machineState, setMachineState] = useState<"IDLE" | "SETUP" | "RUNNING" | "PAUSED">("RUNNING");
  const [goodQty, setGoodQty] = useState(145);
  const [scrapQty, setScrapQty] = useState(2);
  const [targetQty] = useState(200);
  const [activeMoId, setActiveMoId] = useState<string>("MO-2026-0102");

  useEffect(() => {
    apiFetch<any[]>("/manufacturing/orders")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0 && res[0]?.id) {
          setActiveMoId(res[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleAction = async (actionLabel: string, nextState?: "IDLE" | "SETUP" | "RUNNING" | "PAUSED") => {
    if (nextState) setMachineState(nextState);
    try {
      await apiFetch(`/manufacturing/orders/${activeMoId}/progress`, {
        method: "PATCH",
        body: JSON.stringify({
          completedQty: goodQty,
          scrapQty,
          status: nextState === "PAUSED" ? "PAUSED" : "IN_PROGRESS",
        }),
      });
    } catch {
      // Fallback local
    }
    emitDeptActivity({
      roomCode: "NHA_MAY_SAN_XUAT",
      deptName: "Trạm Tablet Xưởng (LASER-01)",
      categoryLabel: "SHOPFLOOR TABLET TERMINAL",
      title: `Công nhân Nguyễn Văn Hùng: ${actionLabel} trên lệnh MO-2026-0102 (${goodQty}/${targetQty} sp)`,
      accentColor: nextState === "PAUSED" ? "#ef4444" : "#10b981",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Top Industrial Tablet Header */}
      <div className="sago-glass-panel p-5 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center font-mono font-black text-sm shadow-md">
            MES
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Phân hệ V & X • Paperless Shopfloor Tablet Terminal (Chống bụi/dầu mỡ — Nút bấm ≥ 60px)
            </div>
            <h1 className="text-xl font-black text-slate-900">
              TRẠM MÁY: LASER-01 (Bystronic Fiber 12kW) • Ca 1: Nguyễn Văn Hùng
            </h1>
          </div>
        </div>

        {/* 4 Screen Switcher Tabs (TBL-01 -> TBL-04) */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "TBL-01", label: "TBL-01: Chọn Việc & Quét QR" },
            { id: "TBL-02", label: "TBL-02: Màn hình Đứng máy & CAD" },
            { id: "TBL-03", label: "TBL-03: Báo cáo Sản lượng & Tem Lô" },
            { id: "TBL-04", label: "TBL-04: Báo Sự cố Andon" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as TerminalTab)}
              className={`px-4 py-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === t.id
                  ? "bg-slate-900 text-white shadow-md"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main White Surface Tablet Area */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200 shadow-lg">
        {activeTab === "TBL-01" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  TBL-01: Danh sách Công đoạn Được Giao Tại Máy LASER-01
                </h2>
                <p className="text-xs text-slate-500">
                  Chỉ hiển thị các Lệnh sản xuất (MO) đã được duyệt mẫu đầu chuyền (FAI PASS) hoặc sẵn sàng Setup.
                </p>
              </div>
              <button
                onClick={() => handleAction("Quét QR Lệnh sản xuất MO-2026-0102")}
                className="min-h-[56px] px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-md cursor-pointer"
              >
                <QrCode className="w-5 h-5" /> Quét Mã vạch / QR Phiếu MO
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  mo: "MO-2026-0102",
                  sku: "Vỏ tủ điện chống cháy 1200x800x300",
                  step: "Bước 10/40: Cắt Laser Phôi Tôn SPCC 1.5mm",
                  qty: "145 / 200 Tấm",
                  fai: "FAI ĐÃ DUYỆT (MỞ KHÓA)",
                  active: true,
                },
                {
                  mo: "MO-2026-0108",
                  sku: "Bản mã liên kết dầm I300 SS400 (Dày 12mm)",
                  step: "Bước 10/20: Cắt Laser Oxy-Gas 12kW",
                  qty: "0 / 500 Bản mã",
                  fai: "CHỜ DUYỆT MẪU FAI (CHỈ CHO PHÉP CHẠY MẪU)",
                  active: false,
                },
              ].map((job) => (
                <div
                  key={job.mo}
                  className={`p-5 rounded-2xl border-2 space-y-3 ${
                    job.active ? "border-emerald-500 bg-emerald-50/30" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-base text-slate-900">{job.mo}</span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        job.active ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {job.fai}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-800">{job.sku}</div>
                  <div className="text-xs text-slate-600">{job.step}</div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono font-extrabold text-sm text-blue-600">Tiến độ: {job.qty}</span>
                    <button
                      onClick={() => setActiveTab("TBL-02")}
                      className="min-h-[52px] px-5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs transition cursor-pointer"
                    >
                      Mở Màn hình Thực thi →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "TBL-02" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left CAD Preview */}
            <div className="lg:col-span-7 bg-slate-950 rounded-2xl p-5 text-white flex flex-col justify-between min-h-[380px]">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <FileCode2 className="w-4 h-4" />
                  BẢN VẼ HIỆN HÀNH: DWG-2026-089-REV.B (ĐÃ KHÓA PHIÊN BẢN CŨ)
                </div>
                <span className="px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                  Dung sai: ±0.15mm
                </span>
              </div>

              {/* Simulated Vector Nesting Sheet */}
              <div className="my-auto py-6 flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-xl bg-slate-900/60">
                <div className="text-xs font-mono text-slate-400 mb-2">
                  Sơ đồ Nesting Tấm SPCC 1.5x1250x2500mm (Hiệu suất điền đầy 89.4%)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-2 border-cyan-500/60 rounded-lg bg-slate-950">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((part) => (
                    <div
                      key={part}
                      className="w-20 h-14 border border-emerald-400/80 rounded bg-emerald-500/10 flex items-center justify-center font-mono text-[10px] text-emerald-300"
                    >
                      PART #{part}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800">
                <span>Áp suất khí cắt N2: 16.5 Bar</span>
                <span>Tốc độ cắt chuẩn: 18.5 m/phút</span>
              </div>
            </div>

            {/* Right Giant Touch Controls (>= 60px height) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Trạng thái Máy Hiện tại</span>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                    {machineState}
                  </span>
                </div>
                <div className="text-2xl font-black text-slate-900">MO-2026-0102</div>
                <div className="text-xs text-slate-600">
                  Sản lượng đạt: <strong className="text-emerald-600 text-sm">{goodQty}</strong> / {targetQty} pcs • Phế phẩm:{" "}
                  <strong className="text-rose-600">{scrapQty}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleAction("Bắt đầu Gá đặt Khuôn / Setup", "SETUP")}
                  className="min-h-[68px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Wrench className="w-5 h-5" /> BẮT ĐẦU SETUP
                </button>
                <button
                  onClick={() => handleAction("Chạy máy chính thức (RUN)", "RUNNING")}
                  className="min-h-[68px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Play className="w-5 h-5" /> CHẠY MÁY (RUN)
                </button>
                <button
                  onClick={() => handleAction("Tạm dừng máy (PAUSE)", "PAUSED")}
                  className="min-h-[68px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Pause className="w-5 h-5" /> TẠM DỪNG (PAUSE)
                </button>
                <button
                  onClick={() => setActiveTab("TBL-03")}
                  className="min-h-[68px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" /> CHỐT CA & IN TEM
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "TBL-03" && (
          <div className="max-w-2xl mx-auto space-y-5">
            <h2 className="text-base font-black text-slate-900">
              TBL-03: Khai báo Sản lượng Thực tế, Phôi thừa (Off-cut) & In Tem Bán thành phẩm (WIP)
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <label className="text-xs font-bold uppercase text-emerald-800 block mb-2">
                  Số lượng Thành phẩm ĐẠT (Good Qty)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setGoodQty(Math.max(0, goodQty - 1))}
                    className="w-14 h-14 rounded-xl bg-white border border-emerald-300 font-black text-xl cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-3xl font-black font-mono text-emerald-900 flex-1 text-center">
                    {goodQty}
                  </span>
                  <button
                    onClick={() => setGoodQty(goodQty + 5)}
                    className="w-14 h-14 rounded-xl bg-emerald-600 text-white font-black text-xl cursor-pointer"
                  >
                    +5
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                <label className="text-xs font-bold uppercase text-rose-800 block mb-2">
                  Số lượng Hỏng / Phế phẩm (Scrap Qty)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setScrapQty(Math.max(0, scrapQty - 1))}
                    className="w-14 h-14 rounded-xl bg-white border border-rose-300 font-black text-xl cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-3xl font-black font-mono text-rose-900 flex-1 text-center">
                    {scrapQty}
                  </span>
                  <button
                    onClick={() => setScrapQty(scrapQty + 1)}
                    className="w-14 h-14 rounded-xl bg-rose-600 text-white font-black text-xl cursor-pointer"
                  >
                    +1
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                handleAction(`Hoàn thành bước Cắt Laser (${goodQty} đạt, ${scrapQty} lỗi) & In tem WIP`);
                printA4Document(
                  "TEM QR BÁN THÀNH PHẨM (WIP-MO-2026-0102)",
                  `<table>
                    <thead><tr><th>Mã Lệnh MO</th><th>Trạm Máy</th><th>SL Đạt (Good)</th><th>SL Phế phẩm</th><th>Công đoạn kế tiếp</th></tr></thead>
                    <tbody><tr><td>MO-2026-0102</td><td>LASER-01 (12kW)</td><td><strong>${goodQty} pcs</strong></td><td>${scrapQty} pcs</td><td>Chấn CNC (BEND-CNC-01)</td></tr></tbody>
                  </table>`
                );
              }}
              className="w-full min-h-[64px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Printer className="w-5 h-5" /> XÁC NHẬN SẢN LƯỢNG & IN TEM QR BÁN THÀNH PHẨM (CHUYỂN SANG BƯỚC CHẤN CNC)
            </button>
          </div>
        )}

        {activeTab === "TBL-04" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="text-base font-black text-rose-600 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5" />
              TBL-04: Bảng Gọi Hỗ Trợ Khẩn Cấp (Andon System)
            </h2>
            <p className="text-xs text-slate-600">
              Bấm nút lớn bên dưới để phát tín hiệu chuông/đèn Andon ngay lập tức lên Bản đồ 3D Trung tâm Điều hành và điều động Tổ Bảo trì / Tổ QC.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {[
                { label: "HỎNG MÁY / SỤT ÁP SUẤT KHÍ CẮT", color: "bg-rose-600 hover:bg-rose-700" },
                { label: "GỌI KỸ SƯ QC DUYỆT MẪU ĐẦU CHUYỀN (FAI)", color: "bg-indigo-600 hover:bg-indigo-700" },
                { label: "THIẾU PHÔI TÔN / CHỜ XE NÂNG CẤP PHÔI", color: "bg-amber-600 hover:bg-amber-700" },
                { label: "MÒN CHÀY CỐI / CẦN THAY BÉC CẮT LASER", color: "bg-slate-900 hover:bg-slate-800" },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={() => handleAction(`Báo động Andon: ${btn.label}`, "PAUSED")}
                  className={`min-h-[76px] p-4 rounded-2xl ${btn.color} text-white font-black text-xs shadow-lg cursor-pointer`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
