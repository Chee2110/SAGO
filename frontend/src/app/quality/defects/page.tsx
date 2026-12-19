"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  RefreshCcw,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

interface NcrRecord {
  id: string;
  ncrNo: string;
  moRef: string;
  sku: string;
  defectCode: string;
  defectDesc: string;
  qtyFailed: number;
  rootCause5Why: string;
  disposition: "REWORK" | "SCRAP" | "CONCESSION";
  capaAction: string;
  status: "OPEN" | "CAPA_VERIFIED" | "CLOSED";
}

const INITIAL_NCRS: NcrRecord[] = [
  {
    id: "ncr-1",
    ncrNo: "NCR-2026-0041",
    moRef: "MO-2026-0105",
    sku: "Khung gá servo CNC 6061-T6",
    defectCode: "DEF-CNC-02",
    defectDesc: "Lỗ doa Ø25H7 vượt dung sai +0.014mm",
    qtyFailed: 2,
    rootCause5Why: "Mòn mảnh dao doa Carbide sau 850 lỗ gia công liên tục chưa bù trừ Wear Offset",
    disposition: "SCRAP",
    capaAction: "Cài đặt giới hạn tuổi thọ dao 600 lỗ trên máy Phay CNC Haas & tự động tạo lệnh bù MO",
    status: "OPEN",
  },
  {
    id: "ncr-2",
    ncrNo: "NCR-2026-0038",
    moRef: "MO-2026-0099",
    sku: "Cánh tủ điện ngoài trời IP65",
    defectCode: "DEF-COAT-05",
    defectDesc: "Rỗ bề mặt sơn tĩnh điện RAL 7035",
    qtyFailed: 5,
    rootCause5Why: "Nhiệt độ bể tẩy dầu giảm xuống 42°C (chuẩn 55-60°C) làm sót vết dầu dập",
    disposition: "REWORK",
    capaAction: "Xả nhám & sơn lại 5 cánh tủ; bổ sung quy trình KTV kiểm tra & ghi nhật ký nhiệt độ bể tẩy dầu đầu mỗi ca",
    status: "CAPA_VERIFIED",
  },
];

export default function DefectsNcrCapaPage() {
  const [ncrs, setNcrs] = useState<NcrRecord[]>(INITIAL_NCRS);

  useEffect(() => {
    apiFetch<{ valueJson?: NcrRecord[] }>("/pricing-cpq/settings/QA_NCR_CAPA_LIST")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setNcrs(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleTriggerDisposition = async (ncr: NcrRecord) => {
    const updated: NcrRecord[] = ncrs.map((item) =>
      item.id === ncr.id ? { ...item, status: "CLOSED" } : item
    );
    setNcrs(updated);
    try {
      await apiFetch("/pricing-cpq/settings/QA_NCR_CAPA_LIST", {
        method: "PUT",
        body: JSON.stringify({ value: updated, updatedBy: "Hội đồng MRB / QA" }),
      });
    } catch {
      // ignore fallback
    }

    emitDeptActivity({
      roomCode: "NHA_MAY_SAN_XUAT",
      deptName: "Hội đồng Xử lý Hàng lỗi (MRB / QA)",
      categoryLabel: ncr.disposition === "SCRAP" ? "HỦY PHẾ PHẨM & BÙ LỆNH SX" : "GIA CÔNG LẠI (REWORK)",
      title: `Đã đóng ${ncr.ncrNo} (${ncr.qtyFailed} sp): ${
        ncr.disposition === "SCRAP"
          ? "Chuyển kho Phế liệu & Tự động sinh MO sản xuất bù"
          : "Đã hoàn tất Rework và tái kiểm PQC đạt 100%"
      }`,
      accentColor: ncr.disposition === "SCRAP" ? "#ef4444" : "#f59e0b",
    });
  };

  const handleExportNcrCsv = () => {
    exportToCsv(
      "SAGO_Bao_Cao_Hang_Loi_NCR_CAPA",
      ncrs.map((n) => ({
        "Số NCR": n.ncrNo,
        "Lệnh SX": n.moRef,
        "Sản phẩm": n.sku,
        "Mã lỗi": n.defectCode,
        "Mô tả lỗi": n.defectDesc,
        "Số lượng lỗi": n.qtyFailed,
        "Nguyên nhân 5-Why": n.rootCause5Why,
        "Hướng xử lý MRB": n.disposition,
        "Hành động CAPA": n.capaAction,
        "Trạng thái": n.status,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
            <AlertTriangle className="w-4 h-4" />
            Phân hệ V • Trang 5.9 — Quản lý Hàng lỗi, Phế phẩm & Hành động Khắc phục (NCR & CAPA Hub)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Trung tâm Xử lý Sự cố Chất lượng (NCR) & Phòng ngừa Tái diễn (5-Why / CAPA)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Phân loại hướng xử lý Hàng lỗi: Gia công lại (Rework), Hủy phế phẩm & Tự động tạo MO bù (Scrap), hoặc Duyệt nhân nhượng (Concession).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportNcrCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BIÊN BẢN XỬ LÝ SỰ CỐ CHẤT LƯỢNG & HÀNH ĐỘNG KHẮC PHỤC (NCR & CAPA)",
                subtitle: "Hội đồng Đánh giá Vật tư Không Phù Hợp (MRB — ISO 9001:2015)",
                documentCode: "NCR-CAPA-202610",
                columns: ["Số NCR / MO", "Sản phẩm & Lỗi", "SL Lỗi", "Nguyên nhân 5-Why", "Hướng xử lý", "Hành động CAPA"],
                rows: ncrs.map((n) => [
                  `${n.ncrNo} (${n.moRef})`,
                  `${n.sku} — ${n.defectDesc}`,
                  `${n.qtyFailed} pcs`,
                  n.rootCause5Why,
                  n.disposition,
                  n.capaAction,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Biên Bản NCR (A4)
          </button>
          <Link
            href="/quality"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại QA/QC Hub
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Số NCR / Lệnh SX</th>
                <th className="py-3 px-4">Chi tiết Lỗi & Số lượng</th>
                <th className="py-3 px-4">Nguyên nhân Gốc rễ (5-Why)</th>
                <th className="py-3 px-4">Hướng Xử lý (MRB)</th>
                <th className="py-3 px-4">Hành động Khắc phục (CAPA)</th>
                <th className="py-3 px-4 text-right">Phê duyệt & Đóng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ncrs.map((ncr) => (
                <tr key={ncr.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-4">
                    <div className="font-mono font-extrabold text-rose-600">{ncr.ncrNo}</div>
                    <div className="text-[11px] font-bold text-slate-700 mt-0.5">{ncr.moRef}</div>
                    <div className="text-[11px] text-slate-500">{ncr.sku}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-mono font-bold text-[10px]">
                      {ncr.defectCode}
                    </span>
                    <div className="font-semibold text-slate-900 mt-1">{ncr.defectDesc}</div>
                    <div className="text-[11px] text-rose-600 font-bold mt-0.5">
                      Số lượng lỗi: {ncr.qtyFailed} pcs
                    </div>
                  </td>
                  <td className="py-4 px-4 max-w-xs text-slate-600">{ncr.rootCause5Why}</td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    {ncr.disposition === "SCRAP" ? (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                        <Trash2 className="w-3.5 h-3.5" /> Hủy phế &amp; Sản xuất bù
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                        <RefreshCcw className="w-3.5 h-3.5" /> Gia công sửa lại
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4 max-w-xs text-slate-700 font-medium">{ncr.capaAction}</td>
                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    {ncr.status === "CLOSED" ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã đóng hồ sơ
                      </span>
                    ) : (
                      <button
                        onClick={() => handleTriggerDisposition(ncr)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold text-[11px] transition cursor-pointer whitespace-nowrap"
                      >
                        Thực thi &amp; Đóng phiếu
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

