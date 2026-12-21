'use client';

import SectionQuickNav from '@/components/SectionQuickNav';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv } from '@/lib/exportUtils';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Download,
  Factory,
  Gauge,
  Wrench,
} from 'lucide-react';

interface MachineCard {
  id: string;
  code: string;
  name: string;
  zone: string;
  status: 'RUNNING' | 'SETUP' | 'DOWNTIME';
  currentMo: string;
  operator: string;
  progressPercent: number;
  oeePercent: number;
  downtimeDuration?: string;
  downtimeReason?: string;
}

const MACHINES: MachineCard[] = [
  {
    id: 'M-01',
    code: 'CNC-LASER-01',
    name: 'Máy Cắt Laser Fiber Bystronic 12kW #01',
    zone: 'Tổ Cắt Phôi CNC',
    status: 'RUNNING',
    currentMo: 'MO-202610-041 (Bản mã chân cột 16mm)',
    operator: 'Thợ bậc 5: Nguyễn Văn Kiên',
    progressPercent: 78,
    oeePercent: 92.4,
  },
  {
    id: 'M-02',
    code: 'CNC-LASER-02',
    name: 'Máy Cắt Laser Fiber Trumpf 8kW #02',
    zone: 'Tổ Cắt Phôi CNC',
    status: 'RUNNING',
    currentMo: 'MO-202610-042 (Gân tăng cứng SS400)',
    operator: 'Thợ bậc 4: Lê Văn Hùng',
    progressPercent: 64,
    oeePercent: 89.1,
  },
  {
    id: 'M-03',
    code: 'PRESS-AMADA-M03',
    name: 'Máy Chấn Thủy lực CNC Amada 160 Tấn #03',
    zone: 'Tổ Dập & Chấn Định hình',
    status: 'SETUP',
    currentMo: 'MO-202610-044 (Đang thay cối khuôn V16)',
    operator: 'Thợ bậc 5: Trần Minh Đức',
    progressPercent: 15,
    oeePercent: 84.0,
  },
  {
    id: 'M-04',
    code: 'PRESS-AMADA-M04',
    name: 'Máy Chấn Thủy lực CNC Amada 100 Tấn #04',
    zone: 'Tổ Dập & Chấn Định hình',
    status: 'DOWNTIME',
    currentMo: 'MO-202610-041 (Tạm dừng chờ thay bạc đạn)',
    operator: 'Đội Bảo trì CMMS đang xử lý',
    progressPercent: 45,
    oeePercent: 61.5,
    downtimeDuration: '00:34:18',
    downtimeReason: 'Cảnh báo quá nhiệt & rung chấn trục chính (> 7.8 mm/s)',
  },
  {
    id: 'M-05',
    code: 'ROBOT-WELD-01',
    name: 'Cánh tay Robot Hàn Hồ quang Yaskawa #01',
    zone: 'Tổ Hàn Kết cấu AWS D1.1',
    status: 'RUNNING',
    currentMo: 'MO-202610-039 (Cụm dầm chữ I200×100)',
    operator: 'Kỹ thuật viên: Phạm Quốc Tuấn',
    progressPercent: 88,
    oeePercent: 94.2,
  },
  {
    id: 'M-06',
    code: 'POWDER-COAT-01',
    name: 'Dây chuyền Phun bi Sa 2.5 & Buồng Sơn Tĩnh điện',
    zone: 'Tổ Xử lý Bề mặt & Sơn',
    status: 'RUNNING',
    currentMo: 'MO-202610-038 (Khung nhôm Xingfa 55 xám ghi)',
    operator: 'Tổ trưởng: Hoàng Văn Nam',
    progressPercent: 92,
    oeePercent: 90.8,
  },
];

export default function MesDashboardPage() {
  const [filterZone, setFilterZone] = useState('ALL');
  const [machines, setMachines] = useState<MachineCard[]>(MACHINES);

  useEffect(() => {
    apiFetch<any[]>('/maintenance/machines')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setMachines((prev) =>
            prev.map((m, idx) => {
              const dbM = res[idx];
              if (!dbM) return m;
              return {
                ...m,
                code: dbM.machineCode || m.code,
                name: dbM.name || m.name,
              };
            }),
          );
        }
      })
      .catch(() => {});
  }, []);

  const visibleMachines = machines.filter(
    (m) => filterZone === 'ALL' || m.zone.includes(filterZone),
  );

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      <SectionQuickNav
        items={[
          { label: 'Tổng quan xưởng', href: '/manufacturing' },
          { label: 'Lệnh sản xuất', href: '/manufacturing/orders' },
          { label: 'Lịch chạy máy', href: '/manufacturing/dispatcher' },
          { label: 'Các bước gia công', href: '/manufacturing/routing' },
          { label: 'Kế hoạch sản xuất', href: '/planning' },
          { label: 'Màn hình thợ làm việc', href: '/shopfloor/terminal' },
          { label: 'Lịch sử sửa bản vẽ', href: '/drawings/engineering-change' },
          { label: 'Chất lượng (QC)', href: '/quality' },
          { label: 'Bảo trì máy móc', href: '/maintenance' },
        ]}
      />
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md">
            <Factory className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Dashboard Giám sát Phân xưởng Thời gian thực (MES Control Panel)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                Trang 5.1 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi chỉ số OEE toàn nhà máy, trạng thái từng cụm máy CNC/Robot hàn và đồng hồ đếm thời gian dừng sự cố (Downtime)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-MES-OEE-Machines',
                ['Mã Máy', 'Tên Máy', 'Tổ Sản xuất', 'Trạng thái', 'Lệnh MO hiện tại', 'Thợ vận hành', 'Tiến độ (%)', 'OEE (%)'],
                visibleMachines.map((m) => [
                  m.code,
                  m.name,
                  m.zone,
                  m.status,
                  m.currentMo,
                  m.operator,
                  m.progressPercent,
                  m.oeePercent,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất OEE CSV</span>
          </button>
          <Link
            href="/manufacturing/orders"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold"
          >
            Danh sách Lệnh MO
          </Link>
          <Link
            href="/manufacturing/dispatcher"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold"
          >
            Lịch Gantt Điều độ Máy
          </Link>
          <Link
            href="/shopfloor/terminal"
            className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-sm"
          >
            Mở Kiosk Tablet Thợ máy
          </Link>
        </div>
      </div>

      {/* 2. HÀNG CHỈ SỐ OEE NHÀ MÁY (4 KPI CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Hiệu suất Thiết bị Tổng thể (OEE %)
          </div>
          <div className="text-2xl font-extrabold text-purple-700 mt-1 tabular-nums">86.4%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Availability × Performance × Quality
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Tỷ lệ Khả dụng Máy (Availability)
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">91.7%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            11/12 máy hoạt động • 1 máy dừng bảo trì
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Hiệu suất Tốc độ Máy (Performance)
          </div>
          <div className="text-2xl font-extrabold text-sky-600 mt-1 tabular-nums">95.8%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Sản lượng ca đạt 44.2 / 46.0 tấn mục tiêu
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">
            Tỷ lệ Đạt Chuẩn Chất lượng (Quality Rate)
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">98.4%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tỷ lệ phế phẩm cắt/chấn &lt; 1.6%
          </div>
        </div>
      </div>

      {/* 3. GRID TRẠNG THÁI TỪNG DÂY CHUYỀN / CỤM MÁY (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-sm font-bold text-slate-900">
              Trạng thái Trực tuyến Từng Dây chuyền &amp; Cụm Máy Gia công
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {['ALL', 'Tổ Cắt', 'Tổ Dập', 'Tổ Hàn', 'Tổ Xử lý'].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setFilterZone(z)}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  filterZone === z
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {z === 'ALL' ? 'Tất cả Tổ máy' : z}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleMachines.map((m) => {
            const isRunning = m.status === 'RUNNING';
            const isSetup = m.status === 'SETUP';
            return (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border-2 transition flex flex-col justify-between space-y-3 ${
                  isRunning
                    ? 'bg-emerald-50/35 border-emerald-200'
                    : isSetup
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-rose-50/50 border-rose-300'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold text-slate-700">
                      {m.code}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold whitespace-nowrap ${
                        isRunning
                          ? 'bg-emerald-600 text-white'
                          : isSetup
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white animate-pulse'
                      }`}
                    >
                      {isRunning
                        ? '● Đang chạy gia công'
                        : isSetup
                          ? '● Đang căn chỉnh khuôn'
                          : `Dừng sự cố (${m.downtimeDuration})`}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{m.name}</h3>
                  <div className="text-xs text-slate-600 font-medium">{m.currentMo}</div>
                </div>

                {m.downtimeReason && (
                  <div className="p-2.5 rounded-xl bg-rose-100/80 border border-rose-200 text-[11px] font-bold text-rose-800">
                    Sự cố: {m.downtimeReason}
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-slate-200/70 text-xs">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>{m.operator}</span>
                    <span>OEE: {m.oeePercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-slate-200">
                    <div
                      className={`h-full ${
                        isRunning
                          ? 'bg-emerald-500'
                          : isSetup
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${m.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
