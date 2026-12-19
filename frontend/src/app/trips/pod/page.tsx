"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { printA4Document } from "@/lib/exportUtils";
import {
  FileSignature,
  Camera,
  CheckCircle2,
  KeyRound,
  ArrowLeft,
  Printer,
  ShieldCheck,
  MapPin,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface PodRecord {
  id: string;
  podNo: string;
  tripNo: string;
  doNo: string;
  customer: string;
  receiverName: string;
  otpCode: string;
  gpsCoord: string;
  signedAt: string;
  photoCount: number;
  status: "VERIFIED_OTP" | "DISCREPANCY_REPORTED";
  note: string;
}

const INITIAL_PODS: PodRecord[] = [
  {
    id: "pod-1",
    podNo: "ePOD-2026-0912",
    tripNo: "TRIP-2026-0811",
    doNo: "DO-2026-0508",
    customer: "Tập đoàn Xây dựng Hòa Bình — Công trường VSIP 2",
    receiverName: "KS. Chỉ huy trưởng Vũ Hoàng Sơn",
    otpCode: "884-920 (Đã xác thực SMS)",
    gpsCoord: "11.0452° N, 106.6814° E (Cách công trường 8m)",
    signedAt: "10:15 28/03/2026",
    photoCount: 4,
    status: "VERIFIED_OTP",
    note: "Đã cẩu hạ 28.4 tấn kết cấu thép dầm I300 nguyên đai kiện, chữ ký số hợp lệ.",
  },
  {
    id: "pod-2",
    podNo: "ePOD-2026-0909",
    tripNo: "TRIP-2026-0809",
    doNo: "DO-2026-0502",
    customer: "Công ty Cơ điện Lạnh REE",
    receiverName: "Thủ kho công trường Đỗ Văn Nam",
    otpCode: "512-304 (Đã xác thực Zalo ZNS)",
    gpsCoord: "10.8124° N, 106.6219° E",
    signedAt: "09:40 28/03/2026",
    photoCount: 3,
    status: "VERIFIED_OTP",
    note: "Giao đủ 15 vỏ tủ điện chống cháy, đã thu hộ COD 18,500,000 ₫.",
  },
];

export default function ElectronicPodRepositoryPage() {
  const [pods, setPods] = useState<PodRecord[]>(INITIAL_PODS);

  const handleSimulateNewPod = async () => {
    const created: PodRecord = {
      id: `pod-${Date.now()}`,
      podNo: `ePOD-2026-${Math.floor(915 + Math.random() * 80)}`,
      tripNo: "TRIP-2026-0814",
      doNo: "DO-2026-0512",
      customer: "Tập đoàn Xây dựng Coteccons — KCN Phú Mỹ 3",
      receiverName: "Ban Chỉ huy Công trường Lê Văn Khôi",
      otpCode: "779-108 (Xác thực OTP thành công)",
      gpsCoord: "10.5612° N, 107.0491° E",
      signedAt: "Vừa xong",
      photoCount: 5,
      status: "VERIFIED_OTP",
      note: "Đã chụp 5 ảnh kiện hàng trên sàn xe và dưới bãi hạ tải + Chữ ký điện tử khách hàng.",
    };
    try {
      await apiFetch("/transportation/stops/stop-1/pod", {
        method: "POST",
        body: JSON.stringify({
          receiverName: created.receiverName,
          otpVerified: true,
          gpsLat: 10.5612,
          gpsLng: 107.0491,
          notes: created.note,
        }),
      });
    } catch {
      // Fallback local
    }
    setPods([created, ...pods]);

    emitDeptActivity({
      roomCode: "KHO_XUAT_HANG",
      deptName: "Đội Xe Giao Hàng (Mobile e-POD)",
      categoryLabel: "KÝ NHẬN GIAO HÀNG ĐIỆN TỬ (e-POD)",
      title: `Tài xế Nguyễn Văn Tài đã hoàn tất ${created.podNo} (${created.doNo}) kèm chữ ký số & OTP khách hàng`,
      accentColor: "#10b981",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <FileSignature className="w-4 h-4" />
            Phân hệ VI • Trang 6.7 — Kho Lưu trữ Chứng từ Giao hàng Điện tử (Electronic POD Repository)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Bằng chứng Giao hàng Điện tử (Ảnh chụp Công trường + Chữ ký Cảm ứng + Mã OTP)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Mỗi biên bản e-POD đều đính kèm tọa độ GPS lúc ký nhận để chống gian lận và tự động mở khóa xuất Hóa đơn điện tử tại Phân hệ Kế toán.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/trips"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Danh sách Chuyến (6.5)
          </Link>
          <button
            onClick={handleSimulateNewPod}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            + Mô phỏng Tài xế Gửi e-POD Mới
          </button>
        </div>
      </div>

      {/* White Surface POD Cards */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        {pods.map((p) => (
          <div
            key={p.id}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono font-black text-sm text-indigo-700">{p.podNo}</span>
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-mono font-bold text-[11px]">
                  {p.tripNo} / {p.doNo}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực chữ ký & OTP
                </span>
              </div>

              <div className="text-sm font-extrabold text-slate-900">{p.customer}</div>
              <div className="text-xs text-slate-600">
                Người ký nhận: <strong>{p.receiverName}</strong> • Mã OTP: <span className="font-mono font-bold text-emerald-700">{p.otpCode}</span>
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-rose-500" /> {p.gpsCoord} • Thời gian: {p.signedAt}
              </div>
              <div className="text-xs text-slate-700 italic pt-1">&ldquo;{p.note}&rdquo;</div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
                <Camera className="w-5 h-5 text-blue-600 mx-auto" />
                <div className="text-[11px] font-bold text-slate-800 mt-1">{p.photoCount} Ảnh kiện hàng</div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
                <FileSignature className="w-5 h-5 text-emerald-600 mx-auto" />
                <div className="text-[11px] font-bold text-slate-800 mt-1">Chữ ký Vector SVG</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  printA4Document(
                    `BIÊN BẢN BÀN GIAO HÀNG HÓA ĐIỆN TỬ (${p.podNo})`,
                    `<table>
                      <thead><tr><th>Mã e-POD</th><th>Chuyến / DO</th><th>Khách hàng</th><th>Người ký nhận</th><th>Tọa độ GPS</th></tr></thead>
                      <tbody><tr><td><strong>${p.podNo}</strong></td><td>${p.tripNo} / ${p.doNo}</td><td>${p.customer}</td><td>${p.receiverName} (${p.otpCode})</td><td>${p.gpsCoord}</td></tr></tbody>
                    </table>
                    <p style="margin-top:12px">Ghi chú nghiệm thu: ${p.note}</p>`
                  )
                }
                className="p-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-center cursor-pointer"
              >
                <Printer className="w-5 h-5 text-rose-600 mx-auto" />
                <div className="text-[11px] font-bold text-rose-800 mt-1">In Biên bản A4</div>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
