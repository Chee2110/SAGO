"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { exportToCsv } from "@/lib/exportUtils";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Download,
  Gauge,
  Plus,
  RotateCcw,
  ShieldAlert,
  Clock,
  Cpu,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface ToolingAsset {
  id: string;
  code: string;
  name: string;
  machineCenter: string;
  currentShots: number;
  maxShotsLimit: number;
  lastMaintenance: string;
  status: "HEALTHY" | "WARNING_PM" | "LOCKED_OVERDUE";
}

interface DowntimeTicket {
  id: string;
  ticketNo: string;
  machine: string;
  symptom: string;
  priority: "CRITICAL" | "HIGH" | "NORMAL";
  reportedBy: string;
  status: "OPEN" | "IN_REPAIR" | "RESOLVED";
  downtimeMinutes: number;
}

const INITIAL_ASSETS: ToolingAsset[] = [
  {
    id: "tl-1",
    code: "MOLD-PUNCH-01",
    name: "Bộ chày cối đột lỗ Oval 12x25 Amada",
    machineCenter: "CNC-PUNCH-02",
    currentShots: 48200,
    maxShotsLimit: 50000,
    lastMaintenance: "10/03/2026",
    status: "WARNING_PM",
  },
  {
    id: "tl-2",
    code: "NOZZLE-LASER-12KW",
    name: "Đầu cắt & Thấu kính hội tụ Laser Bystronic 12kW",
    machineCenter: "LASER-01",
    currentShots: 19400,
    maxShotsLimit: 35000,
    lastMaintenance: "20/03/2026",
    status: "HEALTHY",
  },
  {
    id: "tl-3",
    code: "DIE-BEND-V16",
    name: "Khuôn chấn chữ V16x88° dài 3000mm",
    machineCenter: "BEND-CNC-01",
    currentShots: 101200,
    maxShotsLimit: 100000,
    lastMaintenance: "15/01/2026",
    status: "LOCKED_OVERDUE",
  },
];

const INITIAL_TICKETS: DowntimeTicket[] = [
  {
    id: "dt-1",
    ticketNo: "MNT-2026-041",
    machine: "BEND-CNC-01 (Chấn Amada 130T)",
    symptom: "Cảnh báo áp suất thủy lực trục Y1 dao động ±15 bar",
    priority: "CRITICAL",
    reportedBy: "Tổ trưởng Nguyễn Văn Hùng",
    status: "IN_REPAIR",
    downtimeMinutes: 42,
  },
  {
    id: "dt-2",
    ticketNo: "MNT-2026-039",
    machine: "LASER-02 (Cắt Fiber 6kW)",
    symptom: "Thay kính bảo vệ dưới (Protective Window) định kỳ",
    priority: "NORMAL",
    reportedBy: "KTV Bảo trì Lê Tuấn",
    status: "RESOLVED",
    downtimeMinutes: 18,
  },
];

export default function MaintenanceCmmsPage() {
  const [assets, setAssets] = useState<ToolingAsset[]>(INITIAL_ASSETS);
  const [tickets, setTickets] = useState<DowntimeTicket[]>(INITIAL_TICKETS);

  useEffect(() => {
    apiFetch<any[]>("/maintenance/machines")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setAssets((prev) =>
            prev.map((a, idx) => {
              const dbM = res[idx];
              if (!dbM) return a;
              return {
                ...a,
                machineCenter: dbM.machineCode || a.machineCenter,
              };
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleResetShotCounter = (assetId: string) => {
    setAssets((prev) =>
      prev.map((a) => {
        if (a.id !== assetId) return a;
        emitDeptActivity({
          roomCode: "NHA_MAY_SAN_XUAT",
          deptName: "Tổ Bảo trì Cơ điện (CMMS)",
          categoryLabel: "BẢO TRÌ KHUÔN / MÀI CHÀY CỐI",
          title: `Đã hoàn tất mài/bảo dưỡng ${a.code} — Reset bộ đếm Shot về 0 & Mở khóa gán lệnh MO`,
          accentColor: "#10b981",
        });
        return {
          ...a,
          currentShots: 0,
          lastMaintenance: "Hôm nay (28/03/2026)",
          status: "HEALTHY",
        };
      })
    );
  };

  const handleCreateEmergencyTicket = () => {
    const created: DowntimeTicket = {
      id: `dt-${Date.now()}`,
      ticketNo: `MNT-2026-0${Math.floor(42 + Math.random() * 50)}`,
      machine: "WELD-ROBOT-01 (Robot Hàn Panasonic)",
      symptom: "Kẹt dây hàn CO2 1.2mm tại mỏ hàn tự động",
      priority: "HIGH",
      reportedBy: "Tablet Xưởng TBL-03",
      status: "OPEN",
      downtimeMinutes: 5,
    };
    setTickets([created, ...tickets]);

    emitDeptActivity({
      roomCode: "NHA_MAY_SAN_XUAT",
      deptName: "Tổ Bảo trì Cơ điện (CMMS)",
      categoryLabel: "SỰ CỐ DỪNG MÁY (DOWNTIME)",
      title: `Phiếu khẩn ${created.ticketNo}: ${created.machine} — ${created.symptom}`,
      accentColor: "#ef4444",
    });
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
            <Wrench className="w-4 h-4" />
            Phân hệ V • Trang 5.8 — Quản lý Bảo trì Khuôn mẫu & Thiết bị (CMMS & Tooling Lifecycle)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Theo dõi Tuổi thọ Khuôn (Shot Counter) & Phiếu Sự cố Dừng máy
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tự động cộng dồn số lần dập/cắt (Shots) từ các lệnh sản xuất MO hoàn thành và khóa khuôn tự động khi vượt ngưỡng bảo dưỡng định kỳ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              exportToCsv(
                "SAGO-CMMS-Tooling-ShotCounter",
                ["Mã Khuôn", "Tên Khuôn", "Máy CNC", "Số Shot Hiện tại", "Giới hạn Shot", "Bảo dưỡng gần nhất", "Trạng thái"],
                assets.map((a) => [
                  a.code,
                  a.name,
                  a.machineCenter,
                  a.currentShots,
                  a.maxShotsLimit,
                  a.lastMaintenance,
                  a.status,
                ])
              )
            }
            className="px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            Xuất CSV Khuôn
          </button>
          <button
            onClick={handleCreateEmergencyTicket}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            Báo Sự cố Dừng máy Khẩn cấp (Andon)
          </button>
        </div>
      </div>

      {/* Tooling Lifecycle Table on White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-indigo-600" />
            1. Tuổi thọ Khuôn mẫu / Dao cụ CNC (Shot Counter tự động cộng dồn từ MO)
          </h2>
          <span className="text-xs text-slate-500">
            Cảnh báo vàng tại ≥ 90% định mức • Tự động khóa gán lệnh tại 100%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Mã Khuôn / Dao cụ</th>
                <th className="py-3 px-4">Máy CNC Gắn kết</th>
                <th className="py-3 px-4">Số lần Dập / Cắt (Shot Counter)</th>
                <th className="py-3 px-4">Bảo dưỡng gần nhất</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác Bảo trì</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {assets.map((asset) => {
                const pct = Math.min(100, Math.round((asset.currentShots / asset.maxShotsLimit) * 100));
                return (
                  <tr key={asset.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{asset.code}</div>
                      <div className="text-slate-500 text-[11px]">{asset.name}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{asset.machineCenter}</td>
                    <td className="py-3.5 px-4 w-72">
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span className="font-bold text-slate-900">
                          {asset.currentShots.toLocaleString('vi-VN')} / {asset.maxShotsLimit.toLocaleString('vi-VN')} shots
                        </span>
                        <span className="font-extrabold">{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            asset.status === "LOCKED_OVERDUE"
                              ? "bg-rose-600"
                              : asset.status === "WARNING_PM"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{asset.lastMaintenance}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {asset.status === "HEALTHY" && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 font-bold text-[11px] whitespace-nowrap">
                          Sẵn sàng sản xuất
                        </span>
                      )}
                      {asset.status === "WARNING_PM" && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[11px] whitespace-nowrap">
                          Sắp đến hạn mài khuôn
                        </span>
                      )}
                      {asset.status === "LOCKED_OVERDUE" && (
                        <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold text-[11px] whitespace-nowrap">
                          Đã khóa (Quá hạn dập)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleResetShotCounter(asset.id)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Nghiệm thu Bảo dưỡng & Reset
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Downtime Tickets on White Surface */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-rose-600" />
          2. Nhật ký Sự cố Dừng máy (Machine Downtime Tickets)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-xs text-slate-900">{t.ticketNo}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
                      t.priority === "CRITICAL"
                        ? "bg-rose-100 text-rose-700"
                        : t.priority === "HIGH"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {t.priority === "CRITICAL" ? "Khẩn cấp" : t.priority === "HIGH" ? "Ưu tiên cao" : "Bình thường"}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">{t.machine}</div>
                <div className="text-xs text-slate-600">{t.symptom}</div>
                <div className="text-[11px] text-slate-400">
                  Báo bởi: {t.reportedBy} • Thời gian dừng: <strong className="text-rose-600">{t.downtimeMinutes} phút</strong>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                  t.status === "RESOLVED"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {t.status === "RESOLVED" ? "Đã khắc phục" : "Đang sửa chữa"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
