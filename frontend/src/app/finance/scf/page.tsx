"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Landmark,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

export default function SupplyChainFinanceScfPage() {
  const [activeTab, setActiveTab] = useState<"DISCOUNTING" | "FACTORING" | "SCORING">("DISCOUNTING");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: { lastAction?: string } }>("/pricing-cpq/settings/FINANCE_SCF_STATE")
      .then((res) => {
        if (res?.valueJson?.lastAction) {
          setStatusMsg(res.valueJson.lastAction);
        }
      })
      .catch(() => {});
  }, []);

  const handleTriggerScfAction = async (title: string) => {
    setStatusMsg(title);
    try {
      await apiFetch("/pricing-cpq/settings/FINANCE_SCF_STATE", {
        method: "PUT",
        body: JSON.stringify({ value: { lastAction: title }, updatedBy: "Giám đốc Tài chính CFO" }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: "PHONG_KE_TOAN",
      deptName: "Cổng Tài chính Chuỗi cung ứng (SCF Hub)",
      categoryLabel: "TÀI CHÍNH CHUỖI CUNG ỨNG (SCF)",
      title,
      accentColor: "#e11d48",
    });
  };

  const handleExportScfCsv = () => {
    exportToCsv("SAGO_Tai_Chinh_Chuoi_Cung_Ung_SCF", [
      {
        "Nghiệp vụ SCF": "Chiết khấu thanh toán sớm (Dynamic Discounting)",
        "Đối tác / Chứng từ": "VAT-0089412 — Tập đoàn Hòa Phát (PO-2026-0805)",
        "Giá trị gốc (VNĐ)": 229400000,
        "Chiết khấu / Giải ngân": "Tiết kiệm 2.0% (4,588,000 ₫)",
      },
      {
        "Nghiệp vụ SCF": "Bao thanh toán e-POD (Invoice Factoring 80%)",
        "Đối tác / Chứng từ": "SO-2026-1045 (ePOD-2026-0912 — VSIP 2)",
        "Giá trị gốc (VNĐ)": 820000000,
        "Chiết khấu / Giải ngân": "Giải ngân 80% (656,000,000 ₫)",
      },
    ]);
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
            <Landmark className="w-4 h-4" />
            Phân hệ XI • Trang 11.3 — Cổng Tài chính Chuỗi Cung ứng (Supply Chain Finance - SCF Hub)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Chiết khấu Thanh toán sớm, Bao thanh toán Hóa đơn e-POD & Chấm điểm Tín dụng AI
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kết nối dữ liệu nghiệm thu e-POD và đối soát 3 chiều với ngân hàng đối tác để giải ngân vốn lưu động trong 24 giờ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportScfCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "HỒ SƠ BAO THANH TOÁN e-POD & CHIẾT KHẤU THANH TOÁN SỚM (SCF HUB)",
                subtitle: "Phòng Tài chính Kế toán SAGO & Ngân hàng Đối tác",
                documentCode: "SCF-202610",
                columns: ["Nghiệp vụ SCF", "Chứng từ Đối chiếu", "Giá trị Gốc", "Hạn mức / Chiết khấu"],
                rows: [
                  ["Dynamic Discounting (2.0%)", "VAT-0089412 — Hòa Phát", "229,400,000 ₫", "Tiết kiệm 4,588,000 ₫"],
                  ["Invoice Factoring (80%)", "SO-2026-1045 — ePOD-2026-0912", "820,000,000 ₫", "Giải ngân 656,000,000 ₫"],
                ],
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Hồ Sơ SCF (A4)
          </button>
          <Link
            href="/finance"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Trung tâm Tài chính
          </Link>
        </div>
      </div>

      {/* 3 Sub-Module Switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "DISCOUNTING", label: "1. Chiết khấu Thanh toán sớm (Dynamic Discounting)" },
          { id: "FACTORING", label: "2. Bao thanh toán PO / e-POD (Invoice Factoring 80%)" },
          { id: "SCORING", label: "3. Chấm điểm Tín dụng Đại lý (AI Credit Scoring)" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as "DISCOUNTING" | "FACTORING" | "SCORING")}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === t.id
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* White Surface Content */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        {activeTab === "DISCOUNTING" && (
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900">
              Đề xuất Thanh toán Sớm trước hạn 30 ngày để hưởng Chiết khấu 1.8% – 2.0%
            </h2>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  Hóa đơn VAT-0089412 — Tập đoàn Hòa Phát (PO-2026-0805)
                </div>
                <div className="text-slate-600 mt-0.5">
                  Giá trị gốc: <strong>229,400,000 ₫</strong> • Hạn thanh toán gốc: 25/04/2026 (Net 30)
                </div>
                <div className="text-emerald-700 font-bold mt-1">
                  Chiết khấu thanh toán sớm hôm nay (2.0%): Tiết kiệm ngay 4,588,000 ₫!
                </div>
              </div>
              <button
                onClick={() =>
                  handleTriggerScfAction(
                    "Đã phê duyệt thanh toán sớm HĐ VAT-0089412 (Hòa Phát) — Hưởng chiết khấu 2.0% (4,588,000 ₫)"
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                Duyệt Thanh toán Sớm Ngay
              </button>
            </div>
          </div>
        )}

        {activeTab === "FACTORING" && (
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900">
              Giải ngân Ứng trước 80% Giá trị Đơn hàng ngay khi có Biên bản e-POD hợp lệ
            </h2>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  Đơn hàng SO-2026-1045 (Đã ký ePOD-2026-0912 — Công trường VSIP 2)
                </div>
                <div className="text-slate-600 mt-0.5">
                  Giá trị phải thu: <strong>820,000,000 ₫</strong> • Hạn mức giải ngân 80%:{" "}
                  <strong className="text-blue-700">656,000,000 ₫</strong>
                </div>
              </div>
              <button
                onClick={() =>
                  handleTriggerScfAction(
                    "Đã gửi hồ sơ Bao thanh toán ePOD-2026-0912 sang Vietcombank SCF — Giải ngân 656,000,000 ₫"
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
              >
                Gửi Yêu cầu Giải ngân 80%
              </button>
            </div>
          </div>
        )}

        {activeTab === "SCORING" && (
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900">
              Mô hình Chấm điểm Tín dụng Đại lý B2B (AI Credit Scoring)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                {
                  name: "Tập đoàn Xây dựng Coteccons",
                  score: "960 / 1000 (Hạng AAA)",
                  recommendedLimit: "5,000,000,000 ₫ (Net 45)",
                },
                {
                  name: "Công ty Cơ điện Lạnh REE",
                  score: "925 / 1000 (Hạng AA+)",
                  recommendedLimit: "3,500,000,000 ₫ (Net 30)",
                },
              ].map((c) => (
                <div key={c.name} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="font-bold text-slate-900 text-sm">{c.name}</div>
                  <div className="font-mono font-bold text-emerald-700 mt-1">Điểm tín nhiệm: {c.score}</div>
                  <div className="text-slate-600 mt-0.5">Hạn mức đề xuất tự động: {c.recommendedLimit}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

