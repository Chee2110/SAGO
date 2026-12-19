"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Truck,
  FileCheck2,
  Download,
  RotateCcw,
  MapPin,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const CUSTOMER_ORDERS = [
  {
    soNo: "SO-2026-1082",
    project: "Khu phức hợp Công nghiệp Phú Mỹ 3 — Hạng mục Kết cấu Thép",
    stage: "Đang trên xe giao đến công trình (TRIP-2026-0814)",
    vehicle: "51D-889.24 (Tài xế Nguyễn Văn Tài — 0908.312.445)",
    eta: "Dự kiến tới cổng công trình lúc 14:30 hôm nay",
    amount: "485,000,000 ₫",
    lotId: "LOT-2603-A01",
  },
  {
    soNo: "SO-2026-1045",
    project: "Nhà máy Điện mặt trời Ninh Thuận — Khung giá đỡ mạ kẽm",
    stage: "Đã bàn giao hoàn tất & Ký e-POD (ePOD-2026-0912)",
    vehicle: "51C-412.09 (Hoàn thành 25/03/2026)",
    eta: "Đã nghiệm thu 100%",
    amount: "820,000,000 ₫",
    lotId: "LOT-2603-C14",
  },
];

export default function CustomerSelfServicePortalPage() {
  const [orders, setOrders] = useState(CUSTOMER_ORDERS);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof CUSTOMER_ORDERS }>("/pricing-cpq/settings/PORTAL_CUSTOMER_ORDERS")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setOrders(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportPortalOrdersCsv = () => {
    exportToCsv(
      "SAGO_Portal_Khach_Hang_B2B_Coteccons",
      orders.map((o) => ({
        "Mã Đơn Hàng": o.soNo,
        "Dự Án": o.project,
        "Trạng Thái Vận Chuyển": o.stage,
        "Phương Tiện & Tài Xế": o.vehicle,
        "Dự Kiến Tới (ETA)": o.eta,
        "Giá Trị Đơn Hàng": o.amount,
        "Mã Lô CO/CQ": o.lotId,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
            <Building2 className="w-4 h-4" />
            Phân hệ VIII • Trang 8.1 — Portal Khách hàng Tự phục vụ B2B (Customer Self-Service Portal)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Không gian Đối tác: Tập đoàn Xây dựng Coteccons (Mã KH: CUS-B2B-001)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tra cứu tiến độ sản xuất & vị trí xe giao hàng thời gian thực, đối chiếu hạn mức công nợ và tải bộ chứng từ số (Hợp đồng, e-POD, CO/CQ, Hóa đơn VAT).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPortalOrdersCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <Link
            href="/portal/vendor"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200"
          >
            Portal Nhà cung cấp (8.2)
          </Link>
          <Link
            href="/portal/rma"
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Khiếu nại & Đổi trả RMA (8.3)
          </Link>
        </div>
      </div>

      {/* Credit & Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">Hạn mức Tín dụng Được cấp</div>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono">5,000,000,000 ₫</div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">Điều khoản: Net 45 Days • Hạng Kim Cương</div>
        </div>
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">Dư nợ Công nợ Hiện tại</div>
          <div className="text-2xl font-black text-blue-700 mt-1 font-mono">1,305,000,000 ₫</div>
          <div className="text-xs text-slate-500 mt-1">Còn khả dụng: 3,695,000,000 ₫ (Không có nợ quá hạn)</div>
        </div>
        <div className="sago-card p-5 rounded-2xl">
          <div className="text-xs font-bold uppercase text-slate-500">Chứng từ Điện tử Sẵn sàng Tải</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">24 Bộ Hồ sơ</div>
          <div className="text-xs text-slate-500 mt-1">Bao gồm e-COA, Mill Test Cert, e-POD & Hóa đơn VAT</div>
        </div>
      </div>

      {/* Live Order Tracker & Digital Document Vault on Pure White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Truck className="w-4 h-4 text-teal-600" />
          Theo dõi Đơn hàng Thời gian thực (Live Order Tracker) & Kho Chứng từ Số
        </h2>

        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.soNo}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-black text-sm text-teal-700">{ord.soNo}</span>
                  <span className="font-mono font-bold text-xs text-slate-900">{ord.amount}</span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">{ord.project}</div>
                <div className="text-xs text-blue-700 font-bold">{ord.stage}</div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" /> {ord.vehicle} • <strong>{ord.eta}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/quality/verify/${ord.lotId}`}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Chứng chỉ CO/CQ ({ord.lotId})
                </Link>
                <Link
                  href="/trips/pod"
                  className="px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <FileCheck2 className="w-4 h-4" /> Biên bản e-POD
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    printA4Document({
                      title: `HÓA ĐƠN GIÁ TRỊ GIA TĂNG ĐIỆN TỬ (${ord.soNo})`,
                      subtitle: `Khách hàng: Tập đoàn Xây dựng Coteccons • Dự án: ${ord.project}`,
                      documentCode: `VAT-${ord.soNo}`,
                      columns: ["Mã Đơn Hàng", "Hạng mục Dự án", "Mã Lô CO/CQ", "Phương tiện Giao", "Tổng Thanh Toán (Đã gồm VAT)"],
                      rows: [[ord.soNo, ord.project, ord.lotId, ord.vehicle, ord.amount]],
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> In Hóa đơn VAT (A4)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

