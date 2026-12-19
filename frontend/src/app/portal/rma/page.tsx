"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";
import {
  RotateCcw,
  Wrench,
  Trash2,
  Download,
  Printer,
  PackageCheck,
  Receipt,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface RmaTicket {
  id: string;
  rmaNo: string;
  customer: string;
  soRef: string;
  sku: string;
  returnedQty: number;
  issueDesc: string;
  disposition: "PENDING_QC" | "SCRAP_RECYCLE" | "REWORK_MO" | "RESTOCK";
  creditMemoNo: string | null;
  creditAmountVnd: number;
}

const INITIAL_RMAS: RmaTicket[] = [
  {
    id: "rma-1",
    rmaNo: "RMA-2026-0019",
    customer: "Công ty Cơ điện Lạnh REE",
    soRef: "SO-2026-1041",
    sku: "Vỏ tủ điện ngoài trời IP65 (Trầy sơn do va quệt lúc hạ cẩu)",
    returnedQty: 3,
    issueDesc: "Xước lớp sơn tĩnh điện cánh cửa tủ, kết cấu thép bên trong còn nguyên vẹn",
    disposition: "PENDING_QC",
    creditMemoNo: null,
    creditAmountVnd: 13500000,
  },
  {
    id: "rma-2",
    rmaNo: "RMA-2026-0014",
    customer: "Nhà máy Kết cấu Thép Đại Dũng",
    soRef: "SO-2026-1018",
    sku: "Bản mã liên kết dầm I300 SS400",
    returnedQty: 12,
    issueDesc: "Đột lệch tâm lỗ bulong M20 do sai gốc tọa độ phôi",
    disposition: "SCRAP_RECYCLE",
    creditMemoNo: "CM-2026-0088",
    creditAmountVnd: 8400000,
  },
];

export default function RmaReverseLogisticsPortalPage() {
  const [rmas, setRmas] = useState<RmaTicket[]>(INITIAL_RMAS);

  useEffect(() => {
    apiFetch<any[]>("/reverse-logistics/rma")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: RmaTicket[] = res.slice(0, 4).map((r, i) => ({
            id: r.id || `rma-db-${i}`,
            rmaNo: r.rmaNumber || `RMA-2026-00${25 + i}`,
            customer: r.customerName || "Công ty Cơ điện Lạnh REE",
            soRef: r.orderNumber || "SO-2026-1041",
            sku: r.reason || "Cấu kiện thép đổi trả kiểm định lại",
            returnedQty: Number(r.returnedQty || 2),
            issueDesc: r.notes || "Kiểm tra ngoại quan lớp mạ & dung sai lắp ghép",
            disposition: "PENDING_QC",
            creditMemoNo: null,
            creditAmountVnd: Number(r.refundAmount || 9500000),
          }));
          setRmas([...mapped, ...INITIAL_RMAS]);
        }
      })
      .catch(() => {});
  }, []);

  const handleDispositionAndCreditMemo = async (
    ticket: RmaTicket,
    choice: "SCRAP_RECYCLE" | "REWORK_MO" | "RESTOCK"
  ) => {
    const cmCode = `CM-2026-00${Math.floor(90 + Math.random() * 90)}`;
    try {
      await apiFetch("/reverse-logistics/rma", {
        method: "POST",
        body: JSON.stringify({
          rmaNumber: ticket.rmaNo,
          reason: `${choice} - ${ticket.issueDesc}`,
          refundAmount: ticket.creditAmountVnd,
        }),
      });
    } catch {}
    setRmas((prev) =>
      prev.map((r) =>
        r.id === ticket.id
          ? { ...r, disposition: choice, creditMemoNo: cmCode }
          : r
      )
    );

    emitDeptActivity({
      roomCode: "PHONG_KE_TOAN",
      deptName: "Cổng Logistics Ngược (RMA & Kế toán Công nợ)",
      categoryLabel: "PHÂN LUỒNG HÀNG TRẢ VỀ & CREDIT MEMO",
      title: `Đã xử lý ${ticket.rmaNo} (${choice}) & Tự động phát hành Chứng từ giảm trừ công nợ ${cmCode} (${ticket.creditAmountVnd.toLocaleString('vi-VN')} ₫)`,
      accentColor: "#10b981",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
            <RotateCcw className="w-4 h-4" />
            Phân hệ VIII • Trang 8.3 — Cổng Đổi trả & Khiếu nại Logistics Ngược (RMA Portal & Credit Memo)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Phân luồng Xử lý Hàng Trả Về (Return Dispositioning) & Tự động Khấu trừ Công nợ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bộ phận QC kiểm định hàng trả về để quyết định: (1) Tái chế phế phẩm, (2) Sinh Lệnh SX sửa chữa (Rework MO), hoặc (3) Nhập lại kho — và tự động cấp Credit Memo.
          </p>
        </div>

        <Link
          href="/portal/customer"
          className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5 self-start"
        >
          <ArrowLeft className="w-4 h-4" /> Portal Khách hàng (8.1)
        </Link>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Mã RMA / Đơn gốc</th>
                <th className="py-3.5 px-4">Khách hàng & Sản phẩm trả về</th>
                <th className="py-3.5 px-4">Mô tả Tình trạng Lỗi</th>
                <th className="py-3.5 px-4">Quyết định Phân luồng QC</th>
                <th className="py-3.5 px-4 text-right">Chứng từ Giảm trừ (Credit Memo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rmas.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4">
                    <div className="font-mono font-black text-rose-600">{r.rmaNo}</div>
                    <div className="font-mono text-[11px] text-slate-500">{r.soRef}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">{r.customer}</div>
                    <div className="text-slate-600">
                      {r.sku} (SL: <strong>{r.returnedQty}</strong>)
                    </div>
                  </td>
                  <td className="py-4 px-4 max-w-xs text-slate-600">{r.issueDesc}</td>
                  <td className="py-4 px-4">
                    {r.disposition === "PENDING_QC" ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => handleDispositionAndCreditMemo(r, "REWORK_MO")}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Sửa chữa (Sinh Rework MO)
                        </button>
                        <button
                          onClick={() => handleDispositionAndCreditMemo(r, "SCRAP_RECYCLE")}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Phế liệu & Cấp Credit Memo
                        </button>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                        {r.disposition === "REWORK_MO"
                          ? "Đã đẩy xưởng Rework MO"
                          : "Đã chuyển Kho Phế liệu"}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-right font-mono">
                    {r.creditMemoNo ? (
                      <div>
                        <span className="font-black text-emerald-700">{r.creditMemoNo}</span>
                        <div className="text-[11px] text-slate-600">
                          -{r.creditAmountVnd.toLocaleString('vi-VN')} ₫
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Chờ duyệt QC</span>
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

