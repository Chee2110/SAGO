"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  QrCode,
  Factory,
  FlaskConical,
  Download,
  Award,
  ArrowLeft,
  Printer,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

export default function PublicLotVerifyPage() {
  const params = useParams();
  const lotId = typeof params?.lot_id === "string" ? decodeURIComponent(params.lot_id) : "LOT-2603-A01";
  const [inspectorName, setInspectorName] = useState("KS. Đặng Quốc Huy");

  useEffect(() => {
    apiFetch<Array<{ lotNumber?: string; inspector?: string }>>("/quality/inspections")
      .then((list) => {
        if (Array.isArray(list)) {
          const found = list.find((item) => item.lotNumber === lotId);
          if (found?.inspector) {
            setInspectorName(found.inspector);
          }
        }
      })
      .catch(() => {});
  }, [lotId]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Banner */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-emerald-200/80 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/25">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase">
              <CheckCircle2 className="w-3.5 h-3.5" /> Chứng nhận Chất lượng Điện tử Hợp lệ (Verified e-COA)
            </div>
            <h1 className="text-2xl font-black text-slate-900 mt-1">
              Hồ sơ Truy xuất Nguồn gốc Lô hàng: <span className="text-emerald-600 font-mono">{lotId}</span>
            </h1>
            <p className="text-xs text-slate-600">
              Cổng tra cứu công khai (Public QR Traceability Portal — Trang 5.7) được ký số bởi SAGO Quality Assurance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/quality"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> QA/QC Hub
          </Link>
          <button
            type="button"
            onClick={() =>
              exportToCsv(`SAGO_Chung_Chi_eCOA_${lotId}`, [
                {
                  "Mã Lô (Lot ID)": lotId,
                  "Nguồn gốc Phôi": "POSCO Yamato Vina (HEAT-POSCO-9981)",
                  "Mác thép": "SS400 / SPCC (JIS G3101)",
                  "Lệnh SX": "MO-2026-0102",
                  "Giới hạn chảy": "285 MPa (Chuẩn >= 245 MPa)",
                  "Độ bền kéo": "445 MPa (Chuẩn 400-510 MPa)",
                  "Trưởng QA Ký duyệt": inspectorName,
                },
              ])
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: `CHỨNG CHỈ CHẤT LƯỢNG & TRUY XUẤT NGUỒN GỐC (e-COA: ${lotId})`,
                subtitle: `Công ty CP Công nghiệp & Kết cấu Thép SAGO • Người ký duyệt: ${inspectorName}`,
                documentCode: lotId,
                columns: ["Chỉ tiêu kiểm tra", "Tiêu chuẩn quy định", "Giá trị thực đo", "Đánh giá"],
                rows: [
                  ["Hàm lượng Carbon (%C) / Mangan (%Mn)", "C <= 0.22% / Mn <= 1.40%", "C = 0.16% / Mn = 0.65%", "ĐẠT"],
                  ["Giới hạn chảy (Yield Strength)", ">= 245 MPa", "285 MPa", "ĐẠT"],
                  ["Độ bền kéo đứt (Tensile Strength)", "400 - 510 MPa", "445 MPa (Giãn dài 24.5%)", "ĐẠT"],
                  ["Dung sai kích thước hình học 3D", "+/- 0.20 mm (ISO 2768-mK)", "+ 0.05 mm", "ĐẠT"],
                ],
              })
            }
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> In Chứng Chỉ CO/CQ (A4)
          </button>
        </div>
      </div>

      {/* Main White Certificate Card */}
      <div className="sago-white-surface p-8 rounded-2xl border border-slate-200 shadow-lg space-y-6">
        <div className="flex flex-col md:flex-row justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase text-slate-400">Đơn vị Sản xuất & Chứng nhận</div>
            <div className="text-lg font-extrabold text-slate-900">
              CÔNG TY CỔ PHẦN CÔNG NGHIỆP & KẾT CẤU THÉP SAGO
            </div>
            <div className="text-xs text-slate-600">
              Hệ thống Quản lý Chất lượng đạt chuẩn ISO 9001:2015 • JIS G3101 • ASTM A123
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <QrCode className="w-12 h-12 text-slate-800" />
            <div className="text-xs">
              <div className="font-bold text-slate-900">Mã xác thực Blockchain / SHA-256</div>
              <div className="font-mono text-[11px] text-slate-500">0x8f94...e21b ({lotId})</div>
              <div className="text-[11px] text-emerald-600 font-semibold">Đã đóng dấu thời gian (Timestamped)</div>
            </div>
          </div>
        </div>

        {/* Traceability Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
              <FlaskConical className="w-4 h-4" /> 1. Nguồn gốc Phôi thép (Raw Material)
            </div>
            <div className="text-sm font-extrabold text-slate-900">POSCO Yamato Vina</div>
            <div className="text-xs text-slate-600">Số mẻ nấu (Heat No.): <span className="font-mono font-bold">HEAT-POSCO-9981</span></div>
            <div className="text-xs text-slate-600">Mác thép: SS400 / SPCC (JIS G3101)</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600">
              <Factory className="w-4 h-4" /> 2. Lệnh Sản xuất & Gia công (MES)
            </div>
            <div className="text-sm font-extrabold text-slate-900">Lệnh SX: MO-2026-0102</div>
            <div className="text-xs text-slate-600">Tổ hợp máy: Laser Fiber 12kW + Chấn CNC Amada</div>
            <div className="text-xs text-slate-600">Duyệt mẫu đầu chuyền: <span className="font-bold text-emerald-600">FAI-2026-0891 (PASS)</span></div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <Award className="w-4 h-4" /> 3. Kiểm định Xuất xưởng (OQC)
            </div>
            <div className="text-sm font-extrabold text-slate-900">Biên bản: OQC-2026-0774</div>
            <div className="text-xs text-slate-600">Độ dày lớp sơn / mạ: 82.4 µm (Đạt chuẩn ≥ 75 µm)</div>
            <div className="text-xs text-slate-600">Trưởng phòng QA ký duyệt: KS. Đặng Quốc Huy</div>
          </div>
        </div>

        {/* Chemical & Mechanical Table */}
        <div>
          <h3 className="text-xs font-extrabold uppercase text-slate-500 mb-3">
            Bảng Kết quả Thử nghiệm Thành phần Hóa học & Cơ lý tính (Trích xuất từ MTC gốc)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden text-xs">
              <thead className="bg-slate-100 text-slate-600 font-bold">
                <tr>
                  <th className="py-2.5 px-4">Chỉ tiêu kiểm tra</th>
                  <th className="py-2.5 px-4">Tiêu chuẩn quy định</th>
                  <th className="py-2.5 px-4">Giá trị thực đo</th>
                  <th className="py-2.5 px-4">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2.5 px-4 font-semibold">Hàm lượng Carbon (%C) / Mangan (%Mn)</td>
                  <td className="py-2.5 px-4">C ≤ 0.22% / Mn ≤ 1.40%</td>
                  <td className="py-2.5 px-4 font-mono font-bold">C = 0.16% / Mn = 0.65%</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-bold">ĐẠT</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold">Giới hạn chảy (Yield Strength)</td>
                  <td className="py-2.5 px-4">≥ 245 MPa</td>
                  <td className="py-2.5 px-4 font-mono font-bold">285 MPa</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-bold">ĐẠT</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold">Độ bền kéo đứt (Tensile Strength)</td>
                  <td className="py-2.5 px-4">400 – 510 MPa</td>
                  <td className="py-2.5 px-4 font-mono font-bold">445 MPa (Độ giãn dài 24.5%)</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-bold">ĐẠT</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold">Dung sai kích thước hình học 3D</td>
                  <td className="py-2.5 px-4">± 0.20 mm (ISO 2768-mK)</td>
                  <td className="py-2.5 px-4 font-mono font-bold">+ 0.05 mm</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-bold">ĐẠT</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

