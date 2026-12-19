"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  CheckCircle2,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

interface TripSettlement {
  id: string;
  tripNo: string;
  driver: string;
  vehicle: string;
  fuelCost: number;
  botTollFee: number;
  craneAllowance: number;
  codCollected: number;
  status: "PENDING_CASHIER" | "SETTLED";
}

const INITIAL_SETTLEMENTS: TripSettlement[] = [
  {
    id: "st-1",
    tripNo: "TRIP-2026-0809",
    driver: "Lê Minh Hoàng",
    vehicle: "61C-551.78",
    fuelCost: 420000,
    botTollFee: 70000,
    craneAllowance: 0,
    codCollected: 18500000,
    status: "PENDING_CASHIER",
  },
  {
    id: "st-2",
    tripNo: "TRIP-2026-0811",
    driver: "Trần Quốc Tuấn",
    vehicle: "51C-412.09",
    fuelCost: 1380000,
    botTollFee: 240000,
    craneAllowance: 500000,
    codCollected: 0,
    status: "SETTLED",
  },
];

export default function TripReconciliationPage() {
  const [items, setItems] = useState<TripSettlement[]>(INITIAL_SETTLEMENTS);

  useEffect(() => {
    apiFetch<{ valueJson?: TripSettlement[] }>("/pricing-cpq/settings/TMS_TRIP_SETTLEMENTS")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setItems(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleSettle = async (row: TripSettlement) => {
    const updated: TripSettlement[] = items.map((r) =>
      r.id === row.id ? { ...r, status: "SETTLED" } : r
    );
    setItems(updated);
    try {
      await apiFetch("/pricing-cpq/settings/TMS_TRIP_SETTLEMENTS", {
        method: "PUT",
        body: JSON.stringify({ value: updated, updatedBy: "Thủ quỹ Kế toán" }),
      });
    } catch {
      // ignore fallback
    }

    emitDeptActivity({
      roomCode: "PHONG_KE_TOAN",
      deptName: "Phòng Kế toán & Quỹ Tiền mặt",
      categoryLabel: "ĐỐI SOÁT CHUYẾN XE & THU HỘ COD",
      title: `Đã nghiệm thu quyết toán ${row.tripNo} (${row.driver}): Thu quỹ COD ${row.codCollected.toLocaleString('vi-VN')} ₫`,
      accentColor: "#10b981",
    });
  };

  const handleExportSettlementCsv = () => {
    exportToCsv(
      "SAGO_Quyet_Toan_Chuyen_Xe_COD",
      items.map((r) => ({
        "Mã Chuyến": r.tripNo,
        "Tài xế": r.driver,
        "Biển số xe": r.vehicle,
        "Chi phí Dầu Diesel (VNĐ)": r.fuelCost,
        "Phí Cầu đường BOT (VNĐ)": r.botTollFee,
        "Phụ cấp Cẩu/Bốc xếp (VNĐ)": r.craneAllowance,
        "Tiền Thu hộ COD (VNĐ)": r.codCollected,
        "Trạng thái": r.status === "SETTLED" ? "Đã quyết toán" : "Chờ nộp quỹ",
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
            <DollarSign className="w-4 h-4" />
            Phân hệ VI • Trang 6.8 — Đối soát Cước Vận chuyển, Phí Cầu đường BOT & Tiền Thu hộ COD
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quyết toán Chi phí Chuyến xe (Dầu Diesel, Vé ePass/VETC) & Nộp Quỹ COD
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Đối chiếu tự động định mức nhiên liệu theo số Km GPS thực chạy, hóa đơn vé cầu đường điện tử và xác nhận thủ quỹ đã thu đủ tiền COD.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportSettlementCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "PHIẾU QUYẾT TOÁN CHI PHÍ CHUYẾN XE & ĐỐI SOÁT THU HỘ COD",
                subtitle: "Phòng Kế toán & Điều vận Đội xe SAGO TMS",
                documentCode: "SETTLE-TMS-202610",
                columns: ["Mã Chuyến", "Tài xế & Xe", "Chi phí Dầu", "Phí BOT", "Phụ cấp Cẩu", "Thu hộ COD", "Trạng thái"],
                rows: items.map((r) => [
                  r.tripNo,
                  `${r.driver} (${r.vehicle})`,
                  `${r.fuelCost.toLocaleString('vi-VN')} ₫`,
                  `${r.botTollFee.toLocaleString('vi-VN')} ₫`,
                  `${r.craneAllowance.toLocaleString('vi-VN')} ₫`,
                  `${r.codCollected.toLocaleString('vi-VN')} ₫`,
                  r.status === "SETTLED" ? "Đã quyết toán" : "Chờ nộp quỹ",
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Phiếu Quyết Toán (A4)
          </button>
          <Link
            href="/trips"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Danh sách Chuyến (6.5)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Mã Chuyến / Tài xế</th>
                <th className="py-3.5 px-4 text-right">Chi phí Dầu Diesel</th>
                <th className="py-3.5 px-4 text-right">Phí BOT (ePass/VETC)</th>
                <th className="py-3.5 px-4 text-right">Phụ cấp Bốc xếp / Cẩu</th>
                <th className="py-3.5 px-4 text-right">Tiền Thu hộ COD phải nộp</th>
                <th className="py-3.5 px-4 text-right">Trạng thái Quyết toán</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4">
                    <div className="font-mono font-black text-blue-600">{r.tripNo}</div>
                    <div className="font-semibold text-slate-800">
                      {r.driver} ({r.vehicle})
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono">{r.fuelCost.toLocaleString('vi-VN')} ₫</td>
                  <td className="py-4 px-4 text-right font-mono">{r.botTollFee.toLocaleString('vi-VN')} ₫</td>
                  <td className="py-4 px-4 text-right font-mono">{r.craneAllowance.toLocaleString('vi-VN')} ₫</td>
                  <td className="py-4 px-4 text-right font-mono font-extrabold text-emerald-700">
                    {r.codCollected.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="py-4 px-4 text-right">
                    {r.status === "SETTLED" ? (
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã Quyết toán Kế toán
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSettle(r)}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Xác nhận Thu COD & Quyết toán
                      </button>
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

