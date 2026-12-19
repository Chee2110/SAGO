"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";
import {
  FileText,
  CheckCircle2,
  Clock,
  Download,
  ArrowLeft,
  Printer,
  Send,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface PurchaseOrderRecord {
  id: string;
  poNo: string;
  vendor: string;
  itemsSummary: string;
  totalWeightKg: number;
  totalAmountVnd: number;
  promisedDate: string;
  inboundProgress: string;
  status: "PENDING_CEO" | "SENT_TO_VENDOR" | "RECEIVED_100";
}

const INITIAL_POS: PurchaseOrderRecord[] = [
  {
    id: "po-1",
    poNo: "PO-2026-0824",
    vendor: "POSCO Yamato Vina",
    itemsSummary: "Thép tấm cán nóng SS400 5.0×1500×6000mm (Gom 2 PR đạt MOQ)",
    totalWeightKg: 20600,
    totalAmountVnd: 346080000,
    promisedDate: "30/03/2026",
    inboundProgress: "0% (Chờ duyệt gửi NCC)",
    status: "PENDING_CEO",
  },
  {
    id: "po-2",
    poNo: "PO-2026-0819",
    vendor: "Formosa Hà Tĩnh (FHS)",
    itemsSummary: "Thép cuộn cán nguội SPCC-SD 1.5×1250mm",
    totalWeightKg: 15000,
    totalAmountVnd: 288000000,
    promisedDate: "29/03/2026",
    inboundProgress: "Đã nhập 10,000 / 15,000 Kg (67%)",
    status: "SENT_TO_VENDOR",
  },
  {
    id: "po-3",
    poNo: "PO-2026-0805",
    vendor: "Tập đoàn Hòa Phát (HPG)",
    itemsSummary: "Thép ống hộp mạ kẽm 50×100×2.0mm",
    totalWeightKg: 12400,
    totalAmountVnd: 229400000,
    promisedDate: "25/03/2026",
    inboundProgress: "Đã nhập kho đủ 100% (GRN-2026-0318)",
    status: "RECEIVED_100",
  },
];

export default function PurchaseOrdersHubPage() {
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>(INITIAL_POS);

  useEffect(() => {
    apiFetch<any[]>("/procurement/orders")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: PurchaseOrderRecord[] = res.slice(0, 4).map((r, i) => ({
            id: r.id || `po-db-${i}`,
            poNo: r.poNumber || `PO-2026-08${30 + i}`,
            vendor: r.supplier?.name || r.supplierName || "POSCO Yamato Vina",
            itemsSummary: "Thép tấm & Thép hình cán nóng theo đề xuất MRP",
            totalWeightKg: 18500,
            totalAmountVnd: Number(r.totalAmount || 310800000),
            promisedDate: "12/11/2026",
            inboundProgress: r.status === "APPROVED" ? "Đã gửi NCC" : "Chờ duyệt gửi NCC",
            status: r.status === "APPROVED" ? "SENT_TO_VENDOR" : "PENDING_CEO",
          }));
          setOrders([...mapped, ...INITIAL_POS]);
        }
      })
      .catch(() => {});
  }, []);

  const handleApproveAndSend = (po: PurchaseOrderRecord) => {
    setOrders((prev) =>
      prev.map((item) =>
        item.id === po.id
          ? {
              ...item,
              status: "SENT_TO_VENDOR",
              inboundProgress: "Đã phát hành EDI/Email sang Portal NCC",
            }
          : item
      )
    );

    emitDeptActivity({
      roomCode: "PHONG_MUA_HANG",
      deptName: "Phòng Mua hàng & Ban Giám đốc",
      categoryLabel: "PHÊ DUYỆT ĐƠN MUA HÀNG (PO)",
      title: `Đã ký duyệt & gửi ${po.poNo} (${(po.totalWeightKg / 1000).toFixed(1)} Tấn) tới ${po.vendor}`,
      accentColor: "#10b981",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <FileText className="w-4 h-4" />
            Phân hệ VII • Trang 7.2 — Danh sách & Quản lý Đơn Đặt hàng Mua (Purchase Orders - PO Hub)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quản lý Đơn Mua Nguyên Vật Liệu, Phê duyệt Ngân sách & Tiến độ Nhập kho
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi vòng đời PO từ lúc trình Ban Giám đốc phê duyệt, gửi tự động qua Vendor Portal cho đến khi nhập kho GRN đủ 100%.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                "SAGO-Purchase-Orders",
                ["Số PO", "Nhà cung cấp", "Mặt hàng", "Tổng KL (Kg)", "Tổng tiền (VNĐ)", "Hạn giao", "Trạng thái"],
                orders.map((po) => [
                  po.poNo,
                  po.vendor,
                  po.itemsSummary,
                  po.totalWeightKg,
                  po.totalAmountVnd,
                  po.promisedDate,
                  po.status,
                ])
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" /> Xuất CSV
          </button>
          <Link
            href="/procurement/requests"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Đề xuất Mua PR (7.1)
          </Link>
          <Link
            href="/procurement/contracts"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            Hợp đồng Khung NCC (7.5)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Số PO / Nhà cung cấp</th>
                <th className="py-3.5 px-4">Mặt hàng & Quy cách</th>
                <th className="py-3.5 px-4 text-right">Tổng Khối lượng</th>
                <th className="py-3.5 px-4 text-right">Giá trị Đơn mua (VNĐ)</th>
                <th className="py-3.5 px-4">Ngày giao cam kết & Tiến độ</th>
                <th className="py-3.5 px-4 text-right">Trạng thái / Phê duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {orders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/80">
                  <td className="py-4 px-4">
                    <div className="font-mono font-black text-blue-600 text-sm">{po.poNo}</div>
                    <div className="font-bold text-slate-800">{po.vendor}</div>
                  </td>
                  <td className="py-4 px-4 max-w-xs text-slate-700 font-medium">{po.itemsSummary}</td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-slate-900">
                    {po.totalWeightKg.toLocaleString('vi-VN')} Kg
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-black text-emerald-700">
                    {po.totalAmountVnd.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">Hạn giao: {po.promisedDate}</div>
                    <div className="text-[11px] text-slate-500">{po.inboundProgress}</div>
                  </td>
                  <td className="py-4 px-4 text-right">
                    {po.status === "PENDING_CEO" ? (
                      <button
                        onClick={() => handleApproveAndSend(po)}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" /> Duyệt & Gửi NCC
                      </button>
                    ) : po.status === "SENT_TO_VENDOR" ? (
                      <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                        Đang giao hàng về kho
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn tất 100%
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

