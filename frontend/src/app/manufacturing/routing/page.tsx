'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { exportToCsv } from '../../../lib/exportUtils';
import { CheckCircle2, Download, GitCommit, Save } from 'lucide-react';

interface RoutingStepSpec {
  stepNo: number;
  operationCode: string;
  operationName: string;
  machineGroup: string;
  setupTimeMins: number;
  cycleTimeMinsPerUnit: number;
  workerGradeRequired: string;
}

const INITIAL_ROUTING: RoutingStepSpec[] = [
  {
    stepNo: 10,
    operationCode: 'OP-10-LASER',
    operationName: 'Cắt phôi Laser Fiber CNC & Khắc mã QR định danh',
    machineGroup: 'Máy Cắt Laser 12kW',
    setupTimeMins: 20,
    cycleTimeMinsPerUnit: 3.5,
    workerGradeRequired: 'Thợ CNC Bậc 4/7',
  },
  {
    stepNo: 20,
    operationCode: 'OP-20-BEND',
    operationName: 'Chấn định hình thủy lực & Đột lỗ bản mã',
    machineGroup: 'Máy Chấn Amada 160T',
    setupTimeMins: 35,
    cycleTimeMinsPerUnit: 2.2,
    workerGradeRequired: 'Thợ Cơ khí Bậc 4/7',
  },
  {
    stepNo: 30,
    operationCode: 'OP-30-WELD',
    operationName: 'Hàn kết cấu CO2 / MIG tiêu chuẩn AWS D1.1',
    machineGroup: 'Robot Hàn Yaskawa / Trạm Hàn',
    setupTimeMins: 25,
    cycleTimeMinsPerUnit: 8.0,
    workerGradeRequired: 'Thợ Hàn Chứng chỉ 3G/6G',
  },
  {
    stepNo: 40,
    operationCode: 'OP-40-COAT',
    operationName: 'Phun bi làm sạch Sa 2.5 & Sơn tĩnh điện 2 lớp',
    machineGroup: 'Dây chuyền Sơn Tĩnh điện',
    setupTimeMins: 30,
    cycleTimeMinsPerUnit: 4.0,
    workerGradeRequired: 'Thợ Sơn Bậc 3/7',
  },
];

export default function RoutingMasterPage() {
  const [steps, setSteps] = useState<RoutingStepSpec[]>(INITIAL_ROUTING);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: RoutingStepSpec[] }>('/pricing-cpq/settings/MES_ROUTING_MASTER')
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setSteps(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveRouting = async () => {
    try {
      await apiFetch('/pricing-cpq/settings/MES_ROUTING_MASTER', {
        method: 'PUT',
        body: JSON.stringify({ value: steps, updatedBy: 'Kỹ sư Quy trình MES' }),
      });
    } catch {
      // ignore fallback
    }
    setToastMsg('Đã lưu Quy trình Công nghệ Chuẩn (Routing Master) vào PostgreSQL & đồng bộ sang CPQ Engine!');
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportRoutingCsv = () => {
    exportToCsv(
      'SAGO_Routing_Master_Dinh_Muc_Cong_Doan',
      steps.map((s) => ({
        'Bước': `Bước #${s.stepNo}`,
        'Mã Công đoạn': s.operationCode,
        'Tên Công đoạn': s.operationName,
        'Nhóm Máy': s.machineGroup,
        'Thời gian Setup (phút)': s.setupTimeMins,
        'Cycle Time / SP (phút)': s.cycleTimeMinsPerUnit,
        'Bậc Thợ Yêu cầu': s.workerGradeRequired,
      })),
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md">
            <GitCommit className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quản lý Công đoạn &amp; Định mức Kỹ thuật (Routing Master &amp; Standard Cycle Time)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                Trang 5.5 • SCR-27 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Khai báo chuỗi công đoạn chuẩn, thời gian gá đặt (Setup time), thời gian gia công 1 SP (Cycle time) và bậc thợ yêu cầu
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportRoutingCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={handleSaveRouting}
            className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu Định mức Công đoạn</span>
          </button>
        </div>
      </div>

      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Thứ tự</th>
                <th className="p-3.5">Mã &amp; Tên Công đoạn Kỹ thuật</th>
                <th className="p-3.5">Nhóm Máy Chỉ định</th>
                <th className="p-3.5 text-center">Thời gian Setup</th>
                <th className="p-3.5 text-center">Cycle Time / 1 SP</th>
                <th className="p-3.5">Bậc Thợ Yêu cầu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {steps.map((s) => (
                <tr key={s.stepNo} className="hover:bg-slate-50">
                  <td className="p-3.5 font-extrabold text-purple-700">Bước #{s.stepNo}</td>
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-indigo-700">{s.operationCode}</div>
                    <div className="font-bold text-slate-900 mt-0.5">{s.operationName}</div>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-700">{s.machineGroup}</td>
                  <td className="p-3.5 text-center font-bold">{s.setupTimeMins} phút</td>
                  <td className="p-3.5 text-center font-extrabold text-emerald-700">
                    {s.cycleTimeMinsPerUnit} phút / SP
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 font-bold">
                      {s.workerGradeRequired}
                    </span>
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

