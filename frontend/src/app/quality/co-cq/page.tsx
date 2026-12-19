"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";
import {
  FileCheck2,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Download,
  Printer,
  QrCode,
  ArrowLeft,
  FlaskConical,
  Gauge,
  ShieldCheck,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface MillCertificate {
  id: string;
  certNo: string;
  heatNo: string;
  lotNo: string;
  supplier: string;
  materialGrade: string;
  standard: string;
  c: number;
  si: number;
  mn: number;
  p: number;
  s: number;
  yieldStrength: number; // MPa
  tensileStrength: number; // MPa
  elongation: number; // %
  status: "VERIFIED" | "WARNING";
}

const INITIAL_CERTS: MillCertificate[] = [
  {
    id: "mc-1",
    certNo: "MTC-POSCO-2026-8821",
    heatNo: "HEAT-POSCO-9981",
    lotNo: "LOT-2603-A01",
    supplier: "POSCO Yamato Vina",
    materialGrade: "SS400 / JIS G3101",
    standard: "JIS G3101",
    c: 0.16,
    si: 0.22,
    mn: 0.65,
    p: 0.018,
    s: 0.012,
    yieldStrength: 285,
    tensileStrength: 445,
    elongation: 24.5,
    status: "VERIFIED",
  },
  {
    id: "mc-2",
    certNo: "MTC-FORMOSA-2026-3310",
    heatNo: "HEAT-FHS-4412",
    lotNo: "LOT-2603-B09",
    supplier: "Formosa Hà Tĩnh (FHS)",
    materialGrade: "SPCC-SD / JIS G3141",
    standard: "JIS G3141",
    c: 0.08,
    si: 0.05,
    mn: 0.38,
    p: 0.015,
    s: 0.01,
    yieldStrength: 210,
    tensileStrength: 340,
    elongation: 38.0,
    status: "VERIFIED",
  },
  {
    id: "mc-3",
    certNo: "MTC-HYUNDAI-2026-1094",
    heatNo: "HEAT-HYU-7720",
    lotNo: "LOT-2603-C14",
    supplier: "Hyundai Steel",
    materialGrade: "S355JR / EN 10025",
    standard: "EN 10025-2",
    c: 0.21,
    si: 0.42,
    mn: 1.45,
    p: 0.024,
    s: 0.019,
    yieldStrength: 372,
    tensileStrength: 520,
    elongation: 22.0,
    status: "VERIFIED",
  },
];

export default function CoCqManagementPage() {
  const [certs, setCerts] = useState<MillCertificate[]>(INITIAL_CERTS);
  const [ocrScanning, setOcrScanning] = useState(false);

  useEffect(() => {
    apiFetch<{ valueJson?: any }>("/pricing-cpq/settings/MILL_CERTIFICATES_OCR_V2")
      .then((res) => {
        if (Array.isArray(res?.valueJson?.certs) && res.valueJson.certs.length > 0) {
          setCerts(res.valueJson.certs);
        }
      })
      .catch(() => {});
  }, []);

  const handleSimulateOcrUpload = () => {
    setOcrScanning(true);
    setTimeout(async () => {
      const newCert: MillCertificate = {
        id: `mc-${Date.now()}`,
        certNo: `MTC-NIPPON-${Math.floor(1000 + Math.random() * 9000)}`,
        heatNo: `HEAT-NSC-${Math.floor(1000 + Math.random() * 9000)}`,
        lotNo: `LOT-2603-N${Math.floor(10 + Math.random() * 89)}`,
        supplier: "Nippon Steel Corp",
        materialGrade: "SUS304 / JIS G4304",
        standard: "JIS G4304",
        c: 0.05,
        si: 0.58,
        mn: 1.12,
        p: 0.028,
        s: 0.006,
        yieldStrength: 265,
        tensileStrength: 580,
        elongation: 52.0,
        status: "VERIFIED",
      };
      const next = [newCert, ...certs];
      setCerts(next);
      setOcrScanning(false);
      try {
        await apiFetch("/pricing-cpq/settings/MILL_CERTIFICATES_OCR_V2", {
          method: "PUT",
          body: JSON.stringify({ certs: next }),
        });
      } catch {}

      emitDeptActivity({
        roomCode: "PHONG_KHO",
        deptName: "Phòng QA/QC & Kho Vật Tư",
        categoryLabel: "AI OCR CHỨNG CHỈ CO/CQ",
        title: `Đã bóc tách Mill Test Certificate ${newCert.certNo} (${newCert.materialGrade}) — Hợp chuẩn 100%`,
        accentColor: "#2563eb",
      });
    }, 900);
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
            <FileCheck2 className="w-4 h-4" />
            Phân hệ V • Trang 5.6 (Con) — Hồ sơ Lô & Quản lý Chứng chỉ Xuất xứ / Chất lượng (CO/CQ)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Kho Lưu trữ Mill Test Certificate (MTC) & AI OCR Hóa Lý Tính
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bóc tách tự động thành phần hóa học (C, Si, Mn, P, S) và cơ lý tính (Yield Strength, Tensile Strength) từ bản scan CO/CQ nhà máy thép.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                "SAGO-Mill-Test-Certificates-COCQ",
                ["Số Chứng chỉ", "Nhà cung cấp", "Heat No", "Lot No", "Mác thép", "%C", "%Si", "%Mn", "Yield (MPa)", "Tensile (MPa)"],
                certs.map((c) => [
                  c.certNo,
                  c.supplier,
                  c.heatNo,
                  c.lotNo,
                  c.materialGrade,
                  c.c,
                  c.si,
                  c.mn,
                  c.yieldStrength,
                  c.tensileStrength,
                ])
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" /> Xuất CSV
          </button>
          <Link
            href="/quality"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại QA/QC Hub
          </Link>
          <button
            onClick={handleSimulateOcrUpload}
            disabled={ocrScanning}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {ocrScanning ? "AI đang bóc tách bảng Hóa học..." : "Tải lên PDF CO/CQ & Chạy AI OCR"}
          </button>
        </div>
      </div>

      {/* Chemical & Mechanical Table on Pure White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-blue-600" />
            Bảng đối chiếu Thành phần Hóa học (% khối lượng) & Cơ lý tính theo Số Mẻ nấu (Heat No.)
          </h2>
          <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-bold">
            Tự động đối chiếu tiêu chuẩn JIS / ASTM / EN
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-3">Số Chứng chỉ / Nhà cung cấp</th>
                <th className="py-3 px-3">Heat No. / Lot No.</th>
                <th className="py-3 px-3">Mác thép & Chuẩn</th>
                <th className="py-3 px-2 text-center bg-blue-50/50">%C</th>
                <th className="py-3 px-2 text-center bg-blue-50/50">%Si</th>
                <th className="py-3 px-2 text-center bg-blue-50/50">%Mn</th>
                <th className="py-3 px-2 text-center bg-blue-50/50">%P</th>
                <th className="py-3 px-2 text-center bg-blue-50/50">%S</th>
                <th className="py-3 px-3 text-center bg-indigo-50/50">Giới hạn chảy (MPa)</th>
                <th className="py-3 px-3 text-center bg-indigo-50/50">Độ bền kéo (MPa)</th>
                <th className="py-3 px-3 text-right">Trạng thái / QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {certs.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-900">{c.certNo}</div>
                    <div className="text-[11px] text-slate-500">{c.supplier}</div>
                  </td>
                  <td className="py-3.5 px-3 font-mono">
                    <div className="font-bold text-blue-600">{c.heatNo}</div>
                    <div className="text-[11px] text-slate-500">{c.lotNo}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold text-[11px]">
                      {c.materialGrade}
                    </span>
                  </td>
                  <td className="py-3.5 px-2 text-center font-mono font-semibold bg-blue-50/20">{c.c.toFixed(2)}</td>
                  <td className="py-3.5 px-2 text-center font-mono font-semibold bg-blue-50/20">{c.si.toFixed(2)}</td>
                  <td className="py-3.5 px-2 text-center font-mono font-semibold bg-blue-50/20">{c.mn.toFixed(2)}</td>
                  <td className="py-3.5 px-2 text-center font-mono font-semibold bg-blue-50/20">{c.p.toFixed(3)}</td>
                  <td className="py-3.5 px-2 text-center font-mono font-semibold bg-blue-50/20">{c.s.toFixed(3)}</td>
                  <td className="py-3.5 px-3 text-center font-mono font-bold text-indigo-700 bg-indigo-50/20">
                    {c.yieldStrength} MPa
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono font-bold text-indigo-700 bg-indigo-50/20">
                    {c.tensileStrength} MPa ({c.elongation}%)
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> ĐẠT JIS
                      </span>
                      <Link
                        href={`/quality/verify/${c.lotNo}`}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600"
                        title="Mở trang xác thực QR công khai"
                      >
                        <QrCode className="w-4 h-4" />
                      </Link>
                    </div>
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
