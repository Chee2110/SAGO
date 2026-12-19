"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Printer,
  CheckCircle2,
  ArrowLeft,
  Truck,
  Download,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

export default function VendorSelfServicePortalPage() {
  const [confirmedPo, setConfirmedPo] = useState(false);
  const [printedLabels, setPrintedLabels] = useState(false);

  useEffect(() => {
    apiFetch<{ valueJson?: { confirmedPo?: boolean; printedLabels?: boolean } }>(
      "/pricing-cpq/settings/VENDOR_PORTAL_STATE"
    )
      .then((res) => {
        if (res?.valueJson) {
          setConfirmedPo(Boolean(res.valueJson.confirmedPo));
          setPrintedLabels(Boolean(res.valueJson.printedLabels));
        }
      })
      .catch(() => {});
  }, []);

  const handleConfirmPo = async () => {
    setConfirmedPo(true);
    try {
      await apiFetch("/pricing-cpq/settings/VENDOR_PORTAL_STATE", {
        method: "PUT",
        body: JSON.stringify({
          value: { confirmedPo: true, printedLabels },
          updatedBy: "POSCO Yamato Vina",
        }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: "PHONG_MUA_HANG",
      deptName: "Vendor Portal (POSCO Yamato Vina)",
      categoryLabel: "NHÀ CUNG CẤP XÁC NHẬN ĐƠN PO",
      title: "POSCO Yamato Vina đã xác nhận giao PO-2026-0824 (20.6 Tấn SS400) đúng hạn 30/03/2026",
      accentColor: "#10b981",
    });
  };

  const handlePrintWmsQr = async () => {
    setPrintedLabels(true);
    try {
      await apiFetch("/pricing-cpq/settings/VENDOR_PORTAL_STATE", {
        method: "PUT",
        body: JSON.stringify({
          value: { confirmedPo, printedLabels: true },
          updatedBy: "POSCO Yamato Vina",
        }),
      });
    } catch {
      // ignore fallback
    }
    printA4Document({
      title: "DANH SÁCH 10 TEM NHÃN QR ĐỊNH DANH KIỆN THÉP (WMS INBOUND QR)",
      subtitle: "Đơn mua: PO-2026-0824 • Nhà cung cấp: POSCO Yamato Vina • Mẻ nấu: HEAT-POSCO-9981",
      documentCode: "QR-PO-2026-0824",
      columns: ["Mã Tem Kiện QR", "Mã SKU", "Mẻ nấu (Heat No.)", "Khối lượng Kiện (Kg)", "Ngày Giao Cam Kết"],
      rows: Array.from({ length: 10 }, (_, idx) => [
        `LOT-POSCO-9981-B0${idx + 1}`,
        "TP-SS400-T5.0 (1500x6000mm)",
        "HEAT-POSCO-9981",
        "2,060 Kg",
        "30/03/2026",
      ]),
    });
    emitDeptActivity({
      roomCode: "PHONG_KHO",
      deptName: "Vendor Portal & Kho Inbound WMS",
      categoryLabel: "IN TEM QR TIÊU CHUẨN WMS TRƯỚC GIAO HÀNG",
      title: "Nhà cung cấp đã sinh 10 Tem QR chuẩn SAGO cho lô HEAT-POSCO-9981 kèm file CO/CQ",
      accentColor: "#2563eb",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <Truck className="w-4 h-4" />
            Phân hệ VIII • Trang 8.2 — Portal Nhà Cung cấp Tự phục vụ (Vendor Self-Service Portal)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Cổng Giao nhận Điện tử Dành cho Đối tác Cung ứng Phôi Thép (POSCO Yamato Vina)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Xác nhận lịch giao đơn mua hàng PO, tải lên chứng chỉ Mill Test Certificate (CO/CQ) và in trước Tem nhãn Barcode/QR chuẩn WMS SAGO dán lên cuộn thép.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() =>
              exportToCsv("SAGO_Vendor_Portal_PO_2026_0824", [
                {
                  "Mã Đơn PO": "PO-2026-0824",
                  "Nhà cung cấp": "POSCO Yamato Vina",
                  "Vật tư": "Thép tấm cán nóng JIS G3101 SS400 (5.0x1500x6000mm)",
                  "Khối lượng (Kg)": 20600,
                  "Số Kiện": 10,
                  "Xác nhận PO": confirmedPo ? "Đã xác nhận" : "Chưa xác nhận",
                  "In Tem QR WMS": printedLabels ? "Đã in 10 tem" : "Chưa in",
                },
              ])
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <Link
            href="/portal/customer"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Portal Khách hàng (8.1)
          </Link>
        </div>
      </div>

      {/* White Surface Card */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-5">
        <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-mono font-black text-base text-blue-600">
              PO-2026-0824 • Thép tấm cán nóng JIS G3101 SS400 (5.0×1500×6000mm)
            </div>
            <div className="text-xs text-slate-700">
              Khối lượng đặt: <strong>20,600 Kg (10 Kiện)</strong> • Ngày giao cam kết tại Kho Tân Tạo: <strong>30/03/2026</strong>
            </div>
            <div className="text-xs text-slate-500">
              Yêu cầu bắt buộc: Đính kèm PDF Mill Test Certificate (CO/CQ) và dán tem QR định danh từng kiện trước khi xe vào cổng cân.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleConfirmPo}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {confirmedPo ? "Đã Xác nhận Giao Đúng Hẹn" : "1. Xác nhận Nhận Đơn PO"}
            </button>

            <button
              onClick={handlePrintWmsQr}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {printedLabels ? "Đã In 10 Tem QR WMS" : "2. In Tem QR Kiện Thép & Gửi CO/CQ"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

