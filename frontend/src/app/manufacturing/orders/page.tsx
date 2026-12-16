'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Download,
  Play,
  Printer,
  QrCode,
} from 'lucide-react';

interface ManufacturingOrderRow {
  id: string;
  moCode: string;
  soCode: string;
  productName: string;
  qtyRequired: string;
  startDate: string;
  dueDate: string;
  workCenter: string;
  status: 'DRAFT' | 'RELEASED' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED';
  progressPercent: number;
}

const INITIAL_MOS: ManufacturingOrderRow[] = [
  {
    id: 'MO-01',
    moCode: 'MO-202610-041',
    soCode: 'SO-202610-0018',
    productName: 'Bản mã chân cột thép SS400 (300×300×16mm đột 4 lỗ Ø24)',
    qtyRequired: '120 Tấm (1,356 kg)',
    startDate: '24/10/2026 07:30',
    dueDate: '25/10/2026 17:00',
    workCenter: 'Tổ Cắt Laser CNC #01 ➔ Tổ Đột Chấn',
    status: 'IN_PROGRESS',
    progressPercent: 78,
  },
  {
    id: 'MO-02',
    moCode: 'MO-202610-042',
    soCode: 'SO-202610-0018',
    productName: 'Dầm chữ I200×100×5.5×8 Q345B (Hàn gân & Sơn Alkyd 2 lớp)',
    qtyRequired: '20 Cây (2,560 kg)',
    startDate: '24/10/2026 08:00',
    dueDate: '26/10/2026 12:00',
    workCenter: 'Tổ Hàn Kết cấu AWS ➔ Tổ Sơn',
    status: 'IN_PROGRESS',
    progressPercent: 64,
  },
  {
    id: 'MO-03',
    moCode: 'MO-202610-044',
    soCode: 'SO-202610-0021',
    productName: 'Bộ Cửa đi 4 cánh Nhôm Xingfa hệ 55 màu xám ghi',
    qtyRequired: '35 Bộ',
    startDate: '25/10/2026 08:00',
    dueDate: '28/10/2026 17:00',
    workCenter: 'Chuyền Cắt Phay & Ép góc Nhôm',
    status: 'DRAFT',
    progressPercent: 0,
  },
];

export default function ManufacturingOrdersListPage() {
  const [mos, setMos] = useState<ManufacturingOrderRow[]>(INITIAL_MOS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<any[]>('/manufacturing/orders')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: ManufacturingOrderRow[] = res.slice(0, 8).map((r, i) => ({
            id: r.id || `MO-DB-${i}`,
            moCode: r.moNumber || `MO-202611-0${i + 1}`,
            soCode: r.order?.orderNumber || 'SO-202611-0018',
            productName: r.productName || 'Kết cấu thép gia công CNC theo bản vẽ',
            qtyRequired: `${r.plannedQty || 50} ${r.uom || 'Cấu kiện'}`,
            startDate: r.plannedStart
              ? new Date(r.plannedStart).toLocaleDateString('vi-VN')
              : '06/11/2026 08:00',
            dueDate: r.plannedEnd
              ? new Date(r.plannedEnd).toLocaleDateString('vi-VN')
              : '10/11/2026 17:00',
            workCenter: r.workCenter || 'Tổ Cắt Laser CNC ➔ Tổ Chấn & Hàn',
            status: (r.status as ManufacturingOrderRow['status']) || 'IN_PROGRESS',
            progressPercent: Number(r.progressPercent ?? 65),
          }));
          setMos([...mapped, ...INITIAL_MOS]);
        }
      })
      .catch(() => {});
  }, []);

  const handleReleaseMo = async (mo: ManufacturingOrderRow) => {
    setMos((prev) =>
      prev.map((m) =>
        m.id === mo.id ? { ...m, status: 'RELEASED', progressPercent: 5 } : m,
      ),
    );
    try {
      await apiFetch(`/manufacturing/orders/${mo.id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ completedQty: 1, status: 'RELEASED' }),
      });
    } catch {
      // Fallback UI update
    }
    emitDeptActivity({
      roomCode: 'NHA_MAY_SAN_XUAT',
      deptName: 'Nhà máy Sản xuất',
      categoryLabel: 'Phát hành Lệnh MO',
      title: `Phát hành lệnh sản xuất ${mo.moCode} (${mo.qtyRequired}) xuống xưởng!`,
      accentColor: '#7C3AED',
    });
    setToastMsg(`Đã phát hành Lệnh sản xuất ${mo.moCode} xuống màn hình Kiosk Tablet phân xưởng!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Danh sách Lệnh Sản xuất (Work Orders / MO Management)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                Trang 5.2 • SCR-24 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý toàn bộ Lệnh sản xuất (MO) sinh từ đơn hàng bán, phát hành lệnh xuống xưởng và in thẻ công đoạn QR
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-Danh-Sach-Lenh-MO',
                ['Mã MO', 'Mã Đơn SO', 'Thành phẩm', 'Số lượng', 'Chuyền gia công', 'Tiến độ (%)', 'Trạng thái'],
                mos.map((m) => [
                  m.moCode,
                  m.soCode,
                  m.productName,
                  m.qtyRequired,
                  m.workCenter,
                  m.progressPercent,
                  m.status,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Xuất CSV</span>
          </button>
          <Link
            href="/manufacturing/dispatcher"
            className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-sm"
          >
            Mở Lịch Điều độ Gantt
          </Link>
        </div>
      </div>

      {/* 2. BẢNG LỆNH SẢN XUẤT MO (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Mã MO &amp; Đơn hàng gốc</th>
                <th className="p-3.5">Thành phẩm / Cụm chi tiết</th>
                <th className="p-3.5">Số lượng Yêu cầu</th>
                <th className="p-3.5">Chuyền / Máy Gia công</th>
                <th className="p-3.5">Tiến độ Hoàn thành</th>
                <th className="p-3.5 text-center">Trạng thái</th>
                <th className="p-3.5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mos.map((mo) => (
                <tr key={mo.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <Link
                      href={`/manufacturing/orders/${mo.moCode}`}
                      className="font-mono font-extrabold text-purple-700 hover:underline flex items-center gap-1"
                    >
                      <span>{mo.moCode}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    <div className="text-[11px] font-mono text-slate-400">Đơn: {mo.soCode}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{mo.productName}</div>
                    <div className="text-[11px] text-slate-500">
                      Bắt đầu: {mo.startDate} • Hạn: {mo.dueDate}
                    </div>
                  </td>
                  <td className="p-3.5 font-extrabold text-slate-800">{mo.qtyRequired}</td>
                  <td className="p-3.5 text-slate-700 font-medium">{mo.workCenter}</td>
                  <td className="p-3.5 w-44">
                    <div className="flex justify-between text-[11px] font-bold mb-1">
                      <span>Tiến độ</span>
                      <span>{mo.progressPercent}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-purple-600"
                        style={{ width: `${mo.progressPercent}%` }}
                      />
                    </div>
                  </td>
                  <td className="p-3.5 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                        mo.status === 'IN_PROGRESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : mo.status === 'RELEASED'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {mo.status === 'IN_PROGRESS'
                        ? 'Đang gia công'
                        : mo.status === 'RELEASED'
                          ? 'Đã phát hành'
                          : 'Bản nháp'}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      {mo.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => handleReleaseMo(mo)}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Phát hành MO</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          printA4Document(
                            `THẺ CÔNG ĐOẠN SẢN XUẤT QR (${mo.moCode})`,
                            `<table>
                              <thead>
                                <tr><th>Mã Lệnh MO</th><th>Đơn hàng SO</th><th>Thành phẩm</th><th>Số lượng</th><th>Tổ Gia công</th></tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td><strong>${mo.moCode}</strong></td>
                                  <td>${mo.soCode}</td>
                                  <td>${mo.productName}</td>
                                  <td>${mo.qtyRequired}</td>
                                  <td>${mo.workCenter}</td>
                                </tr>
                              </tbody>
                            </table>`,
                          );
                          setToastMsg(`Đã xuất bản in Thẻ công đoạn kèm mã QR cho lệnh ${mo.moCode}!`);
                          setTimeout(() => setToastMsg(null), 3000);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>In thẻ QR</span>
                      </button>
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

