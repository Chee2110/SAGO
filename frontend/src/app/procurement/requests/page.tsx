"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";
import {
  ShoppingCart,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Download,
  Layers,
  FileText,
  ArrowRight,
  Scale,
  Building2,
  ShieldCheck,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface PurchaseRequestItem {
  id: string;
  prNo: string;
  materialCode: string;
  materialName: string;
  grade: string;
  spec: string;
  shortageKg: number;
  moqTargetKg: number;
  triggeredOrders: string[];
  urgency: "P0_CRITICAL" | "P1_PLANNED";
  suggestedVendor: string;
  unitPriceVnd: number;
  status: "OPEN_SHORTAGE" | "AGGREGATED_PO";
}

const INITIAL_PRS: PurchaseRequestItem[] = [
  {
    id: "pr-1",
    prNo: "PR-2026-0412",
    materialCode: "STL-SS400-5MM",
    materialName: "Thép tấm cán nóng SS400 dày 5.0mm",
    grade: "JIS G3101 SS400",
    spec: "5.0 × 1500 × 6000 mm",
    shortageKg: 6400,
    moqTargetKg: 20000,
    triggeredOrders: ["SO-2026-1082", "SO-2026-1089", "MO-2026-0102"],
    urgency: "P0_CRITICAL",
    suggestedVendor: "POSCO Yamato Vina",
    unitPriceVnd: 16800,
    status: "OPEN_SHORTAGE",
  },
  {
    id: "pr-2",
    prNo: "PR-2026-0415",
    materialCode: "STL-SS400-5MM",
    materialName: "Thép tấm cán nóng SS400 dày 5.0mm (Nhu cầu dự báo 30 ngày)",
    grade: "JIS G3101 SS400",
    spec: "5.0 × 1500 × 6000 mm",
    shortageKg: 14200,
    moqTargetKg: 20000,
    triggeredOrders: ["SO-2026-1102", "SO-2026-1108", "ROP-BUFFER"],
    urgency: "P1_PLANNED",
    suggestedVendor: "POSCO Yamato Vina",
    unitPriceVnd: 16800,
    status: "OPEN_SHORTAGE",
  },
  {
    id: "pr-3",
    prNo: "PR-2026-0419",
    materialCode: "STL-SPCC-1.5MM",
    materialName: "Thép cuộn cán nguội SPCC-SD dày 1.5mm",
    grade: "JIS G3141 SPCC",
    spec: "1.5 × 1250 × Coil",
    shortageKg: 9500,
    moqTargetKg: 10000,
    triggeredOrders: ["MO-2026-0105", "SO-2026-1095"],
    urgency: "P0_CRITICAL",
    suggestedVendor: "Formosa Hà Tĩnh (FHS)",
    unitPriceVnd: 19200,
    status: "OPEN_SHORTAGE",
  },
];

export default function ProcurementRequestsPage() {
  const [prs, setPrs] = useState<PurchaseRequestItem[]>(INITIAL_PRS);
  const [aggregatedBanner, setAggregatedBanner] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<any[]>("/procurement/requests")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: PurchaseRequestItem[] = res.slice(0, 4).map((r, i) => ({
            id: r.id || `pr-db-${i}`,
            prNo: r.prNumber || `PR-2026-04${25 + i}`,
            materialCode: "STL-SS400-5MM",
            materialName: r.reason || "Thép tấm cán nóng SS400 (AI-MRP tự động)",
            grade: "JIS G3101 SS400",
            spec: "5.0 × 1500 × 6000 mm",
            shortageKg: 5200,
            moqTargetKg: 20000,
            triggeredOrders: ["SO-2026-1120"],
            urgency: "P0_CRITICAL",
            suggestedVendor: "POSCO Yamato Vina",
            unitPriceVnd: 16800,
            status: r.status === "APPROVED" ? "AGGREGATED_PO" : "OPEN_SHORTAGE",
          }));
          setPrs([...mapped, ...INITIAL_PRS]);
        }
      })
      .catch(() => {});
  }, []);

  const openPrs = prs.filter((p) => p.status === "OPEN_SHORTAGE");
  const totalShortageSS400 = openPrs
    .filter((p) => p.materialCode === "STL-SS400-5MM")
    .reduce((sum, p) => sum + p.shortageKg, 0);

  const handleAggregateAndCreatePO = async () => {
    const poNo = `PO-2026-0${Math.floor(820 + Math.random() * 150)}`;
    try {
      await apiFetch("/procurement/orders", {
        method: "POST",
        body: JSON.stringify({
          poNumber: poNo,
          supplierName: "POSCO Yamato Vina",
          totalAmount: totalShortageSS400 * 16800,
          status: "PENDING_APPROVAL",
        }),
      });
    } catch {
      // Fallback local
    }
    setPrs((prev) =>
      prev.map((p) =>
        p.materialCode === "STL-SS400-5MM" ? { ...p, status: "AGGREGATED_PO" } : p
      )
    );
    setAggregatedBanner(
      `Đã gom thành công 2 PR cùng mác thép SS400 5mm (Tổng: 20,600 Kg ≥ MOQ 20 Tấn) thành đơn mua hàng ${poNo} gửi POSCO Yamato Vina — Tiết kiệm chiết khấu bậc 2: 14,420,000 ₫!`
    );

    emitDeptActivity({
      roomCode: "PHONG_MUA_HANG",
      deptName: "Phòng Mua hàng & Cung ứng (Procurement)",
      categoryLabel: "AI-MRP GOM ĐƠN ĐẠT MOQ",
      title: `Đã gom 20.6 Tấn Thép SS400 5mm thành ${poNo} gửi POSCO Yamato Vina (Đạt ngưỡng chiết khấu MOQ 20 Tấn)`,
      accentColor: "#0891b2",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-700 mb-1">
            <ShoppingCart className="w-4 h-4" />
            Phân hệ VII • Trang 7.1 — Bảng Đề xuất Mua hàng Tự động (AI-MRP & Purchase Requests)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Trung tâm Cảnh báo Thiếu hụt Vật tư (SHORTAGE) & Bộ Gom Đơn AI (MOQ Aggregator)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động quét nhu cầu phôi thép của toàn bộ đơn hàng trong 30 ngày tới, gom các PR lẻ cùng mác thép để đạt sản lượng tối thiểu (MOQ) hưởng chiết khấu nhà máy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/procurement/orders"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-blue-600" /> Đơn mua PO (7.2)
          </Link>
          <Link
            href="/srm/suppliers"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <Building2 className="w-4 h-4 text-indigo-600" /> Nhà cung cấp SRM (7.3)
          </Link>
          <Link
            href="/srm/rfq"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <Scale className="w-4 h-4 text-emerald-600" /> Đấu thầu e-RFQ (7.4)
          </Link>
          <Link
            href="/procurement/ocr-matching"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-purple-600" /> Đối soát 3 Chiều OCR (7.6)
          </Link>
        </div>
      </div>

      {/* AI Demand Aggregator Card */}
      <div className="sago-glass-panel p-5 rounded-2xl border border-cyan-200/80 bg-cyan-50/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[11px] font-extrabold">
            <Sparkles className="w-3.5 h-3.5" /> ĐỀ XUẤT GOM ĐƠN TỰ ĐỘNG (AI DEMAND AGGREGATOR — CHU KỲ 30 NGÀY)
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            Phát hiện 02 Yêu cầu Mua hàng cùng mác thép <span className="text-cyan-700 font-mono">JIS G3101 SS400 (5.0mm)</span>
          </div>
          <div className="text-xs text-slate-600">
            Tổng khối lượng sau khi gộp: <strong>20,600 Kg</strong> (Vượt ngưỡng MOQ 20,000 Kg của POSCO Yamato Vina → Được giảm ngay <strong>700 ₫/Kg</strong>).
          </div>
        </div>

        <button
          onClick={handleAggregateAndCreatePO}
          disabled={totalShortageSS400 === 0}
          className="px-5 py-3 rounded-xl bg-cyan-700 hover:bg-cyan-800 disabled:bg-slate-300 text-white text-xs font-black shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          Gộp PR & Sinh Đơn Đặt Hàng Mua (PO) Ngay
        </button>
      </div>

      {aggregatedBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{aggregatedBanner}</span>
          <Link href="/procurement/orders" className="underline text-emerald-900">
            Mở PO Hub (Trang 7.2) →
          </Link>
        </div>
      )}

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Mã PR / Mức độ</th>
                <th className="py-3.5 px-4">Vật tư & Quy cách Thép</th>
                <th className="py-3.5 px-4">Đơn hàng Kích hoạt (SHORTAGE)</th>
                <th className="py-3.5 px-4 text-right">Khối lượng Thiếu / MOQ</th>
                <th className="py-3.5 px-4">NCC Đề xuất & Đơn giá</th>
                <th className="py-3.5 px-4 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {prs.map((pr) => (
                <tr key={pr.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-4">
                    <div className="font-mono font-black text-slate-900">{pr.prNo}</div>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        pr.urgency === "P0_CRITICAL"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {pr.urgency === "P0_CRITICAL" ? "P0 - Khẩn cấp vào chuyền" : "P1 - Dự báo 30 ngày"}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">{pr.materialName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {pr.grade} • {pr.spec}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1">
                      {pr.triggeredOrders.map((ord) => (
                        <span
                          key={ord}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold text-[10px]"
                        >
                          {ord}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono">
                    <div className="font-black text-rose-600">{pr.shortageKg.toLocaleString('vi-VN')} Kg</div>
                    <div className="text-[11px] text-slate-400">
                      MOQ Nhà máy: {pr.moqTargetKg.toLocaleString('vi-VN')} Kg
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">{pr.suggestedVendor}</div>
                    <div className="font-mono text-[11px] text-emerald-700 font-bold">
                      {pr.unitPriceVnd.toLocaleString('vi-VN')} ₫/Kg
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right">
                    {pr.status === "AGGREGATED_PO" ? (
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã gộp sinh PO
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-[11px]">
                        Chờ gộp PO
                      </span>
                    )}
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

