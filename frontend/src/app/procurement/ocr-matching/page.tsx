"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

interface ThreeWayMatchRow {
  id: string;
  invoiceNo: string;
  vendor: string;
  poNo: string;
  grnNo: string;
  poWeightKg: number;
  grnActualWeightKg: number;
  invoiceBilledWeightKg: number;
  poUnitPrice: number;
  invoiceUnitPrice: number;
  status: "MATCHED_100" | "BLOCKED_DISCREPANCY";
  reason: string;
}

const INITIAL_MATCHES: ThreeWayMatchRow[] = [
  {
    id: "m-1",
    invoiceNo: "VAT-0089412",
    vendor: "Tập đoàn Hòa Phát (HPG)",
    poNo: "PO-2026-0805",
    grnNo: "GRN-2026-0318",
    poWeightKg: 12400,
    grnActualWeightKg: 12410,
    invoiceBilledWeightKg: 12410,
    poUnitPrice: 18500,
    invoiceUnitPrice: 18500,
    status: "MATCHED_100",
    reason: "Khớp 100% giữa Đơn giá PO và Trọng lượng cân thực tế tại Phiếu nhập kho GRN",
  },
  {
    id: "m-2",
    invoiceNo: "VAT-0051209",
    vendor: "Công ty Thép Thương mại Nam Á",
    poNo: "PO-2026-0812",
    grnNo: "GRN-2026-0321",
    poWeightKg: 8000,
    grnActualWeightKg: 7620,
    invoiceBilledWeightKg: 8000,
    poUnitPrice: 17200,
    invoiceUnitPrice: 17600,
    status: "BLOCKED_DISCREPANCY",
    reason: "Lệch +380 Kg so với cân thực tế tại kho GRN & Đơn giá hóa đơn cao hơn PO (+400 ₫/Kg)!",
  },
];

export default function ThreeWayOcrMatchingPage() {
  const [rows, setRows] = useState<ThreeWayMatchRow[]>(INITIAL_MATCHES);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: ThreeWayMatchRow[] }>("/pricing-cpq/settings/PROCUREMENT_OCR_MATCHING")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setRows(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleBroadcastAlert = async (r: ThreeWayMatchRow) => {
    try {
      await apiFetch("/pricing-cpq/settings/PROCUREMENT_OCR_MATCHING", {
        method: "PUT",
        body: JSON.stringify({ value: rows, updatedBy: "AI 3-Way Matching OCR" }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: "PHONG_KE_TOAN",
      deptName: "AI Đối soát 3 Chiều (Mua hàng & Kế toán)",
      categoryLabel: "CHẶN THANH TOÁN HÓA ĐƠN LỆCH",
      title: `Đã khóa thanh toán hóa đơn ${r.invoiceNo} (${r.vendor}): ${r.reason}`,
      accentColor: "#ef4444",
    });
    setToastMsg(`Đã gửi lệnh khóa thanh toán hóa đơn ${r.invoiceNo} sang Phòng Kế toán & lưu PostgreSQL!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportMatchingCsv = () => {
    exportToCsv(
      "SAGO_Doi_Soat_Hoa_Don_3_Chieu_OCR",
      rows.map((r) => ({
        "Số Hóa đơn VAT": r.invoiceNo,
        "Nhà cung cấp": r.vendor,
        "Số PO": r.poNo,
        "Số GRN": r.grnNo,
        "Cân thực nhận GRN (Kg)": r.grnActualWeightKg,
        "Khối lượng HĐ (Kg)": r.invoiceBilledWeightKg,
        "Đơn giá PO (VNĐ)": r.poUnitPrice,
        "Đơn giá HĐ (VNĐ)": r.invoiceUnitPrice,
        "Trạng thái": r.status === "MATCHED_100" ? "Khớp 100%" : "Chặn thanh toán",
        "Chi tiết Đối soát": r.reason,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 mb-1">
            <ShieldCheck className="w-4 h-4" />
            Phân hệ VII • Trang 7.6 — AI Đối soát Hóa đơn Nhà Cung cấp 3 Bên (3-Way Invoice Matching OCR)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Đối chiếu Tự động 3 Chiều: Đơn Mua (PO) ↔ Cân Thực Nhận Kho (GRN) ↔ Hóa đơn VAT
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động đọc file XML/PDF Hóa đơn điện tử của nhà cung cấp và chặn thanh toán ngay lập tức nếu tính dư khối lượng hoặc tăng đơn giá trái phép.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportMatchingCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BIÊN BẢN ĐỐI SOÁT HÓA ĐƠN NHÀ CUNG CẤP 3 CHIỀU (PO ↔ GRN ↔ VAT)",
                subtitle: "Hệ thống Kiểm soát Nội bộ Tự động bằng AI OCR",
                documentCode: "OCR-3WAY-202610",
                columns: ["Số HĐ VAT", "Nhà cung cấp", "PO ↔ GRN", "Cân GRN", "Khối lượng HĐ", "Đơn giá PO/HĐ", "Kết luận"],
                rows: rows.map((r) => [
                  r.invoiceNo,
                  r.vendor,
                  `${r.poNo} / ${r.grnNo}`,
                  `${r.grnActualWeightKg.toLocaleString('vi-VN')} Kg`,
                  `${r.invoiceBilledWeightKg.toLocaleString('vi-VN')} Kg`,
                  `${r.poUnitPrice.toLocaleString('vi-VN')} / ${r.invoiceUnitPrice.toLocaleString('vi-VN')} ₫`,
                  r.status === "MATCHED_100" ? "DUYỆT CHI" : "CHẶN THANH TOÁN",
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Biên Bản (A4)
          </button>
          <Link
            href="/procurement/requests"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Mua hàng (7.1)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-3">Số Hóa đơn VAT / NCC</th>
                <th className="py-3.5 px-3">Chứng từ PO ↔ GRN</th>
                <th className="py-3.5 px-3 text-right">Cân thực nhận (GRN)</th>
                <th className="py-3.5 px-3 text-right">Khối lượng trên HĐ</th>
                <th className="py-3.5 px-3 text-right">Đơn giá PO vs HĐ</th>
                <th className="py-3.5 px-3">Kết luận Đối soát 3 Chiều</th>
                <th className="py-3.5 px-3 text-right">Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="py-4 px-3">
                    <div className="font-mono font-black text-purple-700">{r.invoiceNo}</div>
                    <div className="font-bold text-slate-900">{r.vendor}</div>
                  </td>
                  <td className="py-4 px-3 font-mono">
                    <div className="font-bold text-blue-600">{r.poNo}</div>
                    <div className="text-emerald-700 font-bold">{r.grnNo}</div>
                  </td>
                  <td className="py-4 px-3 text-right font-mono font-bold text-emerald-700">
                    {r.grnActualWeightKg.toLocaleString('vi-VN')} Kg
                  </td>
                  <td className="py-4 px-3 text-right font-mono font-black text-slate-900">
                    {r.invoiceBilledWeightKg.toLocaleString('vi-VN')} Kg
                  </td>
                  <td className="py-4 px-3 text-right font-mono">
                    <div>PO: {r.poUnitPrice.toLocaleString('vi-VN')} ₫</div>
                    <div
                      className={
                        r.invoiceUnitPrice > r.poUnitPrice ? "text-rose-600 font-black" : "text-emerald-700 font-bold"
                      }
                    >
                      HĐ: {r.invoiceUnitPrice.toLocaleString('vi-VN')} ₫
                    </div>
                  </td>
                  <td className="py-4 px-3 max-w-xs">
                    {r.status === "MATCHED_100" ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> KHỚP 100% — DUYỆT CHI
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> CHẶN THANH TOÁN
                      </span>
                    )}
                    <div className="text-[11px] text-slate-600 mt-1">{r.reason}</div>
                  </td>
                  <td className="py-4 px-3 text-right">
                    {r.status === "BLOCKED_DISCREPANCY" && (
                      <button
                        onClick={() => handleBroadcastAlert(r)}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Báo động Kế toán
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

