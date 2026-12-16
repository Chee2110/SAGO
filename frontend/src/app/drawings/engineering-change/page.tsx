'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import {
  AlertOctagon,
  CheckCircle2,
  Download,
  FileWarning,
  GitPullRequest,
  PauseCircle,
  PlayCircle,
  Printer,
} from 'lucide-react';

interface EcoTicket {
  id: string;
  ecoCode: string;
  drawingCode: string;
  oldRev: string;
  newRev: string;
  reasonCategory: 'CUSTOMER_CHANGE' | 'TOLERANCE_FIX' | 'MATERIAL_SUBSTITUTE';
  reasonDetail: string;
  affectedMos: string[];
  shopfloorStatus: 'RUNNING' | 'HOLD_NOTIFIED' | 'APPLIED_NEW_REV';
  createdAt: string;
}

const INITIAL_ECOS: EcoTicket[] = [
  {
    id: 'ECO-1',
    ecoCode: 'ECO-202610-014',
    drawingCode: 'BV-KC-DAM-I200',
    oldRev: 'Rev.01',
    newRev: 'Rev.02',
    reasonCategory: 'CUSTOMER_CHANGE',
    reasonDetail: 'Khách hàng Coteccons yêu cầu tăng độ dày bản mã chân cột từ 12mm lên 16mm để tăng chịu lực.',
    affectedMos: ['MO-202610-041 (Tổ Cắt CNC #01)', 'MO-202610-042 (Tổ Hàn #02)'],
    shopfloorStatus: 'RUNNING',
    createdAt: '24/10/2026 11:15',
  },
  {
    id: 'ECO-2',
    ecoCode: 'ECO-202610-015',
    drawingCode: 'BV-CK-2026-08',
    oldRev: 'Rev.01',
    newRev: 'Rev.02',
    reasonCategory: 'TOLERANCE_FIX',
    reasonDetail: 'Điều chỉnh dung sai lắp ghép rãnh then trục C45 Ø80 từ js6 sang k6 và bổ sung vát mép lỗ Ø22.',
    affectedMos: ['MO-202610-039 (Tổ Tiện Phay CNC)'],
    shopfloorStatus: 'HOLD_NOTIFIED',
    createdAt: '24/10/2026 09:30',
  },
];

export default function EngineeringChangeOrderPage() {
  const [ecos, setEcos] = useState<EcoTicket[]>(INITIAL_ECOS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: any }>('/pricing-cpq/settings/ECO_TICKETS_V2')
      .then((res) => {
        if (Array.isArray(res?.valueJson?.ecos) && res.valueJson.ecos.length > 0) {
          setEcos(res.valueJson.ecos);
        }
      })
      .catch(() => {});
  }, []);

  const handleSendHoldSignal = (eco: EcoTicket) => {
    setEcos((prev) =>
      prev.map((item) =>
        item.id === eco.id ? { ...item, shopfloorStatus: 'HOLD_NOTIFIED' } : item,
      ),
    );
    emitDeptActivity({
      roomCode: 'PHONG_SAN_XUAT',
      deptName: 'Xưởng Sản xuất',
      categoryLabel: `Lệnh Dừng Khẩn ${eco.ecoCode}`,
      title: `Tạm dừng gia công ${eco.drawingCode} (${eco.oldRev}) chờ cập nhật ${eco.newRev}!`,
      accentColor: '#F43F5E',
    });
    setToastMsg(
      `Đã bắn tín hiệu HOLD_NOTIFICATION xuống Tablet Xưởng cho các lệnh: ${eco.affectedMos.join(', ')}!`,
    );
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleApproveApplyNewRev = (eco: EcoTicket) => {
    setEcos((prev) =>
      prev.map((item) =>
        item.id === eco.id ? { ...item, shopfloorStatus: 'APPLIED_NEW_REV' } : item,
      ),
    );
    emitDeptActivity({
      roomCode: 'PHONG_KY_THUAT',
      deptName: 'Phòng Kỹ thuật R&D',
      categoryLabel: `Áp dụng ${eco.newRev}`,
      title: `Đã phát hành bản vẽ ${eco.drawingCode} (${eco.newRev}) xuống chuyền sản xuất!`,
      accentColor: '#10B981',
    });
    setToastMsg(
      `Đã phê duyệt ${eco.ecoCode} và đồng bộ bản vẽ mới ${eco.newRev} xuống màn hình Kiosk Thợ máy!`,
    );
    setTimeout(() => setToastMsg(null), 4000);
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md">
            <GitPullRequest className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quản lý Yêu cầu Thay đổi Kỹ thuật trên Chuyền (ECR / ECO Shopfloor Hub)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Trang 3.4 • SCR-21 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Xử lý thay đổi thiết kế khẩn cấp khi đơn đã vào xưởng: Tự động phát cảnh báo dừng gia công bản vẽ cũ và đẩy phiên bản mới xuống Tablet
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-ECO-Engineering-Changes',
                ['Mã ECO', 'Bản vẽ', 'Từ Rev', 'Sang Rev', 'Lý do thay đổi', 'Trạng thái Chuyền'],
                ecos.map((e) => [
                  e.ecoCode,
                  e.drawingCode,
                  e.oldRev,
                  e.newRev,
                  e.reasonDetail,
                  e.shopfloorStatus,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Xuất CSV</span>
          </button>
          <Link
            href="/drawings/BV-CK-2026-08/review"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            Về Màn hình Dual-Screen Review
          </Link>
        </div>
      </div>

      {/* 2. BẢNG QUẢN LÝ PHIẾU THAY ĐỔI KỸ THUẬT ECO (FLOATING WHITE SURFACE) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách Phiếu Thay đổi Kỹ thuật (Engineering Change Orders - ECO)
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Số Phiếu ECO</th>
                <th className="p-3.5">Bản vẽ &amp; Phiên bản</th>
                <th className="p-3.5">Lý do Thay đổi Kỹ thuật</th>
                <th className="p-3.5">Lệnh Sản xuất (MO) Bị ảnh hưởng</th>
                <th className="p-3.5 text-center">Trạng thái Chuyền</th>
                <th className="p-3.5 text-center">Thao tác Điều độ Khẩn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ecos.map((eco) => (
                <tr key={eco.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-amber-700">{eco.ecoCode}</div>
                    <div className="text-[11px] text-slate-400">{eco.createdAt}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-indigo-700">{eco.drawingCode}</div>
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      {eco.oldRev} ➔ <span className="text-emerald-700 font-bold">{eco.newRev}</span>
                    </div>
                  </td>
                  <td className="p-3.5 max-w-md text-slate-700 font-medium">
                    {eco.reasonDetail}
                  </td>
                  <td className="p-3.5">
                    <div className="space-y-1">
                      {eco.affectedMos.map((mo, idx) => (
                        <span
                          key={idx}
                          className="block px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono text-[11px] font-bold"
                        >
                          {mo}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3.5 text-center">
                    {eco.shopfloorStatus === 'RUNNING' && (
                      <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold text-[10.5px]">
                        ⚠️ Chuyền vẫn đang chạy bản cũ
                      </span>
                    )}
                    {eco.shopfloorStatus === 'HOLD_NOTIFIED' && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[10.5px]">
                        ⏸ Đã tạm dừng chờ duyệt
                      </span>
                    )}
                    {eco.shopfloorStatus === 'APPLIED_NEW_REV' && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10.5px]">
                        ✓ Đã áp dụng {eco.newRev}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="inline-flex items-center gap-2">
                      {eco.shopfloorStatus === 'RUNNING' && (
                        <button
                          type="button"
                          onClick={() => handleSendHoldSignal(eco)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Bắn Lệnh Dừng Chuyền</span>
                        </button>
                      )}
                      {eco.shopfloorStatus !== 'APPLIED_NEW_REV' && (
                        <button
                          type="button"
                          onClick={() => handleApproveApplyNewRev(eco)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Phê duyệt &amp; Áp dụng {eco.newRev}</span>
                        </button>
                      )}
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

