"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  FileCheck2,
  Microscope,
  QrCode,
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  Sparkles,
  Wrench,
  BarChart3,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface InspectionRecord {
  id: string;
  code: string;
  stage: "IQC" | "FAI" | "PQC" | "OQC";
  refDoc: string;
  sku: string;
  lotNo: string;
  inspector: string;
  sampleQty: number;
  passQty: number;
  failQty: number;
  dimensionSpec: string;
  measuredValue: string;
  result: "PASS" | "FAIL" | "CONDITIONAL";
  timestamp: string;
}

const INITIAL_RECORDS: InspectionRecord[] = [
  {
    id: "qc-1",
    code: "FAI-2026-0891",
    stage: "FAI",
    refDoc: "MO-2026-0102",
    sku: "Vỏ tủ điện chống cháy 1200x800x300",
    lotNo: "LOT-2603-A01",
    inspector: "KS. Đặng Quốc Huy",
    sampleQty: 3,
    passQty: 3,
    failQty: 0,
    dimensionSpec: "800.0 ± 0.2mm / Góc chấn 90.0° ± 0.5°",
    measuredValue: "800.05mm / 90.1°",
    result: "PASS",
    timestamp: "10:15 28/03/2026",
  },
  {
    id: "qc-2",
    code: "IQC-2026-0442",
    stage: "IQC",
    refDoc: "GRN-2026-0318",
    sku: "Thép tấm cán nguội SPCC 1.5x1250x2500",
    lotNo: "HEAT-POSCO-9981",
    inspector: "Lê Hoàng Nam",
    sampleQty: 5,
    passQty: 5,
    failQty: 0,
    dimensionSpec: "Độ dày 1.50 ± 0.05mm / Độ cứng HRB ≤ 60",
    measuredValue: "1.49mm / HRB 54",
    result: "PASS",
    timestamp: "09:30 28/03/2026",
  },
  {
    id: "qc-3",
    code: "PQC-2026-1120",
    stage: "PQC",
    refDoc: "MO-2026-0105",
    sku: "Khung gá servo CNC 6061-T6",
    lotNo: "LOT-2603-B09",
    inspector: "Trần Thanh Tùng",
    sampleQty: 10,
    passQty: 8,
    failQty: 2,
    dimensionSpec: "Lỗ doa Ø25H7 (+0.021/0)",
    measuredValue: "Ø25.035mm (Vượt dung sai +0.014mm)",
    result: "FAIL",
    timestamp: "08:45 28/03/2026",
  },
  {
    id: "qc-4",
    code: "OQC-2026-0774",
    stage: "OQC",
    refDoc: "DO-2026-0512",
    sku: "Giá đỡ pin mặt trời mạ kẽm nhúng nóng",
    lotNo: "LOT-2603-C14",
    inspector: "KS. Đặng Quốc Huy",
    sampleQty: 15,
    passQty: 15,
    failQty: 0,
    dimensionSpec: "Lớp mạ kẽm ≥ 75 µm (ASTM A123)",
    measuredValue: "82.4 µm",
    result: "PASS",
    timestamp: "16:40 27/03/2026",
  },
];

export default function QualityHubPage() {
  const [records, setRecords] = useState<InspectionRecord[]>(INITIAL_RECORDS);
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [newStage, setNewStage] = useState<"IQC" | "FAI" | "PQC" | "OQC">("FAI");
  const [newRef, setNewRef] = useState("MO-2026-0108");
  const [newSku, setNewSku] = useState("Bản mã liên kết dầm I300 SS400");
  const [newSpec, setNewSpec] = useState("Khoảng cách tâm lỗ 180.0 ± 0.15mm");
  const [newMeasured, setNewMeasured] = useState("180.04mm");

  useEffect(() => {
    apiFetch<any[]>("/quality/inspections")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: InspectionRecord[] = res.slice(0, 4).map((r, i) => ({
            id: r.id || `qc-db-${i}`,
            code: r.inspectionCode || `FAI-2026-09${10 + i}`,
            stage: (r.stage as InspectionRecord["stage"]) || "FAI",
            refDoc: r.referenceNumber || "MO-2026-0102",
            sku: r.productName || "Bản mã kết cấu thép CNC",
            lotNo: r.lotNumber || `LOT-2611-A0${i + 1}`,
            inspector: "KS. Đặng Quốc Huy",
            sampleQty: Number(r.sampleSize || 5),
            passQty: Number(r.passedQty || 5),
            failQty: Number(r.failedQty || 0),
            dimensionSpec: "Dung sai ±0.15mm theo bản vẽ CAD",
            measuredValue: "Đạt chuẩn CMM",
            result: (r.result as InspectionRecord["result"]) || "PASS",
            timestamp: "Đồng bộ DB",
          }));
          setRecords([...mapped, ...INITIAL_RECORDS]);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = records.filter((r) => {
    const matchStage = stageFilter === "ALL" || r.stage === stageFilter;
    const matchSearch =
      r.code.toLowerCase().includes(search.toLowerCase()) ||
      r.sku.toLowerCase().includes(search.toLowerCase()) ||
      r.lotNo.toLowerCase().includes(search.toLowerCase()) ||
      r.refDoc.toLowerCase().includes(search.toLowerCase());
    return matchStage && matchSearch;
  });

  const handleCreateInspection = async (result: "PASS" | "FAIL") => {
    const created: InspectionRecord = {
      id: `qc-${Date.now()}`,
      code: `${newStage}-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      stage: newStage,
      refDoc: newRef,
      sku: newSku,
      lotNo: `LOT-2603-${Math.floor(100 + Math.random() * 899)}`,
      inspector: "KS. Đặng Quốc Huy",
      sampleQty: 5,
      passQty: result === "PASS" ? 5 : 3,
      failQty: result === "PASS" ? 0 : 2,
      dimensionSpec: newSpec,
      measuredValue: newMeasured,
      result,
      timestamp: "Vừa xong",
    };
    try {
      await apiFetch("/quality/inspections", {
        method: "POST",
        body: JSON.stringify({
          inspectionCode: created.code,
          stage: created.stage,
          referenceNumber: created.refDoc,
          lotNumber: created.lotNo,
          sampleSize: created.sampleQty,
          passedQty: created.passQty,
          failedQty: created.failQty,
          result: created.result,
        }),
      });
    } catch {
      // Fallback local
    }
    setRecords([created, ...records]);
    setShowModal(false);

    emitDeptActivity({
      roomCode: "NHA_MAY_SAN_XUAT",
      deptName: "Phòng QA/QC & Kiểm định",
      categoryLabel: `KIỂM ĐỊNH ${newStage}`,
      title: `${created.code} (${newRef}): Kết quả ${result === "PASS" ? "ĐẠT (Mở khóa lệnh SX)" : "LỖI (Tự động tạo phiếu NCR)"}`,
      accentColor: result === "PASS" ? "#10b981" : "#ef4444",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
            <ShieldCheck className="w-4 h-4" />
            Phân hệ V • Trang 5.6 — QA/QC & First Article Inspection (FAI) Hub
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Trung tâm Quản lý Chất lượng & Kiểm định Đầu chuyền
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kiểm soát chất lượng toàn trình IQC → FAI (Duyệt mẫu đầu chuyền mở khóa MO) → PQC → OQC và cấp mã QR Truy xuất nguồn gốc.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                "SAGO-QAQC-Inspections",
                ["Mã Phiếu", "Công đoạn", "Chứng từ gốc", "Số Lot", "Sản phẩm", "Mẫu", "Đạt", "Lỗi", "Kết quả"],
                filtered.map((r) => [
                  r.code,
                  r.stage,
                  r.refDoc,
                  r.lotNo,
                  r.sku,
                  r.sampleQty,
                  r.passQty,
                  r.failQty,
                  r.result,
                ])
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            Xuất CSV
          </button>
          <Link
            href="/quality/co-cq"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 transition"
          >
            <FileCheck2 className="w-4 h-4 text-blue-600" />
            Hồ sơ Lô & OCR CO/CQ
          </Link>
          <Link
            href="/quality/defects"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 transition"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            Quản lý Lỗi NCR / CAPA
          </Link>
          <Link
            href="/quality/reports"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 transition"
          >
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Phân tích Pareto 80/20
          </Link>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Lập Biên bản Kiểm định
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="sago-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Tỷ lệ Đạt Ngay Lần Đầu (FPY)</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">98.4%</div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">+0.6% so với mục tiêu ISO 9001 (97.8%)</div>
        </div>

        <div className="sago-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Duyệt Mẫu Đầu Chuyền (FAI)</span>
            <Microscope className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">14 / 15 MO</div>
          <div className="text-xs text-blue-600 font-semibold mt-1">Thời gian chờ duyệt TB: 11.5 phút</div>
        </div>

        <div className="sago-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Phiếu NCR Đang Mở</span>
            <XCircle className="w-5 h-5 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-600 mt-2">02 Phiếu</div>
          <div className="text-xs text-slate-500 mt-1">1 lỗi dung sai CNC, 1 lỗi xước bề mặt</div>
        </div>

        <div className="sago-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Chứng chỉ Lô QR Public</span>
            <QrCode className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">1,284 Lô</div>
          <Link
            href="/quality/verify/LOT-2603-A01"
            className="text-xs text-indigo-600 font-bold mt-1 inline-flex items-center gap-1 hover:underline"
          >
            Xem cổng QR khách hàng <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Filter Bar + White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {["ALL", "IQC", "FAI", "PQC", "OQC"].map((st) => (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  stageFilter === st
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL"
                  ? "Tất cả công đoạn"
                  : st === "IQC"
                  ? "IQC (Đầu vào)"
                  : st === "FAI"
                  ? "FAI (Mẫu đầu chuyền)"
                  : st === "PQC"
                  ? "PQC (Trong SX)"
                  : "OQC (Trước xuất kho)"}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã phiếu, MO, SKU, số Lot..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50/80">
                <th className="py-3 px-4">Mã Phiếu / Công đoạn</th>
                <th className="py-3 px-4">Chứng từ Gốc & Số Lot</th>
                <th className="py-3 px-4">Vật tư / Thành phẩm</th>
                <th className="py-3 px-4">Tiêu chuẩn & Thực đo</th>
                <th className="py-3 px-4 text-center">Mẫu / Đạt / Lỗi</th>
                <th className="py-3 px-4">Kết luận</th>
                <th className="py-3 px-4 text-right">Truy xuất QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{item.code}</div>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        item.stage === "FAI"
                          ? "bg-purple-100 text-purple-700"
                          : item.stage === "IQC"
                          ? "bg-blue-100 text-blue-700"
                          : item.stage === "PQC"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {item.stage}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-blue-600">{item.refDoc}</div>
                    <div className="text-slate-500 text-[11px] font-mono">{item.lotNo}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-800">{item.sku}</div>
                    <div className="text-[11px] text-slate-500">KTV: {item.inspector} • {item.timestamp}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-slate-600">Chuẩn: {item.dimensionSpec}</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">Đo thực tế: {item.measuredValue}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono">
                    <span className="font-bold text-slate-800">{item.sampleQty}</span> /{" "}
                    <span className="font-bold text-emerald-600">{item.passQty}</span> /{" "}
                    <span className="font-bold text-rose-600">{item.failQty}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    {item.result === "PASS" ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px] inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> FAIL (NCR)
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href={`/quality/verify/${item.lotNo}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-bold text-[11px] inline-flex items-center gap-1 transition"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Xem QR
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal tạo biên bản */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                Lập Biên bản Kiểm định Chất lượng (IQC / FAI / PQC / OQC)
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Công đoạn Kiểm định</label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value as "IQC" | "FAI" | "PQC" | "OQC")}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                >
                  <option value="FAI">FAI — Kiểm định Sản phẩm Đầu chuyền (Mở khóa MO)</option>
                  <option value="IQC">IQC — Kiểm định Nguyên vật liệu Nhập kho</option>
                  <option value="PQC">PQC — Kiểm soát Chất lượng Trong Sản xuất</option>
                  <option value="OQC">OQC — Kiểm định Thành phẩm Trước Xuất kho</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Chứng từ Tham chiếu (MO/GRN/DO)</label>
                  <input
                    value={newRef}
                    onChange={(e) => setNewRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tên Vật tư / Chi tiết</label>
                  <input
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tiêu chuẩn Kỹ thuật (Từ Bản vẽ CAD / BOM)</label>
                <input
                  value={newSpec}
                  onChange={(e) => setNewSpec(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Kết quả Đo thực tế (Thước cặp Digital / CMM)</label>
                <input
                  value={newMeasured}
                  onChange={(e) => setNewMeasured(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-emerald-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => handleCreateInspection("FAIL")}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 cursor-pointer"
              >
                Ký KHÔNG ĐẠT (Tạo NCR)
              </button>
              <button
                onClick={() => handleCreateInspection("PASS")}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Ký ĐẠT (PASS & Phát sóng Bản đồ 3D)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
