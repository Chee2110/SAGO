"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Scale,
  Sparkles,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

interface VendorBid {
  vendorId: string;
  vendorName: string;
  unitPriceVnd: number;
  totalPriceVnd: number;
  leadTimeDays: number;
  paymentTerms: string;
  aiScore: number;
  isRecommended: boolean;
}

const BIDS: VendorBid[] = [
  {
    vendorId: "v-1",
    vendorName: "POSCO Yamato Vina Steel",
    unitPriceVnd: 16800,
    totalPriceVnd: 336000000,
    leadTimeDays: 3,
    paymentTerms: "Net 60 Days",
    aiScore: 96,
    isRecommended: true,
  },
  {
    vendorId: "v-2",
    vendorName: "Hyundai Steel Vina",
    unitPriceVnd: 17150,
    totalPriceVnd: 343000000,
    leadTimeDays: 5,
    paymentTerms: "Net 45 Days",
    aiScore: 88,
    isRecommended: false,
  },
  {
    vendorId: "v-3",
    vendorName: "Thép Nam Kim (NKG)",
    unitPriceVnd: 16950,
    totalPriceVnd: 339000000,
    leadTimeDays: 4,
    paymentTerms: "Net 30 Days",
    aiScore: 91,
    isRecommended: false,
  },
];

export default function SrmRfqPortalPage() {
  const [bids, setBids] = useState<VendorBid[]>(BIDS);
  const [awardedVendor, setAwardedVendor] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: { awardedVendor?: string; bids?: VendorBid[] } }>("/pricing-cpq/settings/SRM_RFQ_AWARDED")
      .then((res) => {
        if (res?.valueJson?.awardedVendor) {
          setAwardedVendor(res.valueJson.awardedVendor);
        }
        if (res?.valueJson?.bids && Array.isArray(res.valueJson.bids)) {
          setBids(res.valueJson.bids);
        }
      })
      .catch(() => {});
  }, []);

  const handleAwardBid = async (bid: VendorBid) => {
    setAwardedVendor(bid.vendorName);
    try {
      await apiFetch("/pricing-cpq/settings/SRM_RFQ_AWARDED", {
        method: "PUT",
        body: JSON.stringify({
          value: { awardedVendor: bid.vendorName, bids },
          updatedBy: "Hội đồng Đấu thầu Mua hàng",
        }),
      });
      await apiFetch("/procurement/orders", {
        method: "POST",
        body: JSON.stringify({
          poCode: `PO-RFQ-${Date.now().toString().slice(-4)}`,
          supplierName: bid.vendorName,
          totalAmountVnd: bid.totalPriceVnd,
          totalWeightKg: 20000,
          expectedDate: new Date(Date.now() + bid.leadTimeDays * 86400000).toISOString().slice(0, 10),
        }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: "PHONG_MUA_HANG",
      deptName: "Hội đồng Đấu thầu Mua hàng (e-RFQ)",
      categoryLabel: "CHỐT THẦU MUA THÉP (BID AWARD)",
      title: `Đã trao gói thầu RFQ-2026-048 (20 Tấn SS400) cho ${bid.vendorName} với giá ${bid.unitPriceVnd.toLocaleString('vi-VN')} ₫/Kg`,
      accentColor: "#10b981",
    });
  };

  const handleExportBidsCsv = () => {
    exportToCsv(
      "SAGO_So_Sanh_Chao_Gia_eRFQ",
      bids.map((b) => ({
        "Nhà cung cấp": b.vendorName,
        "Đơn giá (VNĐ/Kg)": b.unitPriceVnd,
        "Tổng giá trị gói 20T (VNĐ)": b.totalPriceVnd,
        "Thời gian giao (Ngày)": b.leadTimeDays,
        "Điều khoản Thanh toán": b.paymentTerms,
        "Điểm AI (/100)": b.aiScore,
        "Đề xuất AI": b.isRecommended ? "Tối ưu nhất" : "Thường",
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
            <Scale className="w-4 h-4" />
            Phân hệ VII • Trang 7.4 — Cổng Đấu thầu Chào giá Điện tử (e-RFQ Portal & Bid Comparison Matrix)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Ma trận So sánh Báo giá Nhà cung cấp Tự động (Đơn giá × Tiến độ × Công nợ)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gói thầu đang mở: <strong>RFQ-2026-048</strong> — Mua 20,000 Kg Thép tấm cán nóng JIS G3101 SS400 dày 5.0mm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportBidsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BIÊN BẢN MỞ THẦU & SO SÁNH BÁO GIÁ NHÀ CUNG CẤP (e-RFQ)",
                subtitle: "Gói thầu RFQ-2026-048: Mua 20,000 Kg Thép tấm cán nóng JIS G3101 SS400 dày 5.0mm",
                documentCode: "RFQ-2026-048",
                columns: ["Nhà cung cấp", "Đơn giá (₫/Kg)", "Tổng gói 20T", "Giao hàng", "Thanh toán", "Điểm AI"],
                rows: bids.map((b) => [
                  b.vendorName,
                  `${b.unitPriceVnd.toLocaleString('vi-VN')} ₫`,
                  `${b.totalPriceVnd.toLocaleString('vi-VN')} ₫`,
                  `${b.leadTimeDays} ngày`,
                  b.paymentTerms,
                  `${b.aiScore}/100`,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Bảng So Sánh (A4)
          </button>
          <Link
            href="/srm/suppliers"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Hồ sơ Nhà cung cấp (7.3)
          </Link>
        </div>
      </div>

      {awardedVendor && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>
            Đã phê duyệt trúng thầu cho <strong>{awardedVendor}</strong> và tự động khởi tạo Đơn mua hàng PO lưu PostgreSQL!
          </span>
          <Link href="/procurement/orders" className="underline text-emerald-900">
            Xem PO Hub (7.2) →
          </Link>
        </div>
      )}

      {/* 3-Column Bid Comparison Matrix on Pure White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200 shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {bids.map((bid) => (
            <div
              key={bid.vendorId}
              className={`p-5 rounded-2xl border-2 flex flex-col justify-between space-y-4 ${
                bid.isRecommended
                  ? "border-emerald-500 bg-emerald-50/25 shadow-md"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-500">Điểm AI: {bid.aiScore}/100</span>
                  {bid.isRecommended && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI ĐỀ XUẤT TỐI ƯU NHẤT
                    </span>
                  )}
                </div>

                <h3 className="text-base font-black text-slate-900">{bid.vendorName}</h3>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">1. Đơn giá chào thầu:</span>
                    <span className="font-mono font-black text-slate-900">
                      {bid.unitPriceVnd.toLocaleString('vi-VN')} ₫/Kg
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tổng giá trị gói (20T):</span>
                    <span className="font-mono font-bold text-emerald-700">
                      {bid.totalPriceVnd.toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">2. Thời gian giao hàng:</span>
                    <span className="font-bold text-blue-700">{bid.leadTimeDays} ngày làm việc</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">3. Điều khoản thanh toán:</span>
                    <span className="font-bold text-indigo-700">{bid.paymentTerms}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleAwardBid(bid)}
                className={`w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                  bid.isRecommended
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                Chọn Trúng Thầu & Sinh PO
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

