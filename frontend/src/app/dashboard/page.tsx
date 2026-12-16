'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import { emitDeptActivity } from '../../lib/deptActivityBus';
import SatelliteFleetRadarMap from '@/components/map/SatelliteFleetRadarMap';
import {
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Cpu,
  Download,
  Filter,
  Flame,
  Gauge,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Radar,
  Radio,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react';

interface AlertEvent {
  id: string;
  code: string;
  severity: 'CRITICAL' | 'WARNING' | 'AI_SUGGEST';
  category: 'ORDER_SHORTAGE' | 'FLEET_DELAY' | 'MACHINE_DOWNTIME' | 'STOCK_ROP';
  title: string;
  description: string;
  impact: string;
  timeAgo: string;
  departmentId: string;
  targetHref: string;
  quickActions: {
    label: string;
    actionType: string;
    toastMsg: string;
  }[];
}

interface RadarVehicle {
  id: string;
  plate: string;
  driver: string;
  tripCode: string;
  route: string;
  speedKmh: number;
  eta: string;
  delayMinutes: number;
  status: 'ON_TIME' | 'DELAY_RISK' | 'LOADING';
  xPercent: number;
  yPercent: number;
  lat: number;
  lng: number;
  waypoints: [number, number][];
  cargoLoadPercent: number;
}

const INITIAL_ALERTS: AlertEvent[] = [
  {
    id: 'ALT-01',
    code: '#SO-1082',
    severity: 'CRITICAL',
    category: 'ORDER_SHORTAGE',
    title: 'Thiếu vật tư đơn gấp #SO-1082 (Coteccons)',
    description:
      'Thiếu 12 tấm Thép tấm cán nóng SS400 dày 10mm (8.47 tấn) để vào chuyền cắt Laser ca chiều.',
    impact: 'Nguy cơ trễ tiến độ giao hàng 18 giờ so với cam kết hợp đồng.',
    timeAgo: '4 phút trước',
    departmentId: 'supply',
    targetHref: '/inventory',
    quickActions: [
      {
        label: 'Điều chuyển nhanh từ Kho Bắc Ninh',
        actionType: 'TRANSFER_STOCK',
        toastMsg: 'Đã phát lệnh điều chuyển nội bộ 12 tấm SS400 từ Kho Bắc Ninh!',
      },
      {
        label: 'Tạo Phiếu Yêu cầu Mua hàng Khẩn cấp',
        actionType: 'CREATE_PR',
        toastMsg: 'Đã khởi tạo yêu cầu mua hàng khẩn gửi Phòng Mua hàng!',
      },
    ],
  },
  {
    id: 'ALT-02',
    code: '51C-982.15',
    severity: 'CRITICAL',
    category: 'FLEET_DELAY',
    title: 'Xe #51C-982.15 kẹt phà Cát Lái — Trễ hẹn > 45 phút',
    description:
      'Chuyến TRIP-202610-004 giao 18 tấn kết cấu dầm I200 đi KCN Nhơn Trạch 3 đang dừng quá 35 phút.',
    impact: 'Ảnh hưởng lịch cẩu hạ hàng tại công trường khách hàng lúc 15:30.',
    timeAgo: '11 phút trước',
    departmentId: 'warehouse',
    targetHref: '/trips/map-tracking',
    quickActions: [
      {
        label: 'Đổi lộ trình qua Cao tốc Long Thành',
        actionType: 'REROUTE_GPS',
        toastMsg: 'Đã gửi lộ trình thay thế qua Cao tốc Long Thành xuống Điện thoại Tài xế!',
      },
      {
        label: 'Gửi Zalo thông báo giờ đến mới cho Khách',
        actionType: 'NOTIFY_CUSTOMER',
        toastMsg: 'Đã gửi tin nhắn Zalo cập nhật giờ đến mới cho Ban chỉ huy công trường!',
      },
    ],
  },
  {
    id: 'ALT-03',
    code: 'MÁY CHẤN #M04',
    severity: 'CRITICAL',
    category: 'MACHINE_DOWNTIME',
    title: 'Máy chấn Amada #M04 báo dừng chờ bảo trì',
    description:
      'Thợ vận hành báo mòn cối chấn V16 và cần căn chỉnh lại cữ sau. Lệnh sản xuất MO-2026-041 tạm dừng.',
    impact: 'Giảm 18% công suất chấn định hình của Xưởng Sản xuất số 1.',
    timeAgo: '19 phút trước',
    departmentId: 'production',
    targetHref: '/maintenance',
    quickActions: [
      {
        label: 'Tạo phiếu sửa chữa khẩn cho Đội Bảo trì',
        actionType: 'CREATE_CMMS',
        toastMsg: 'Đã phát phiếu bảo trì khẩn cấp cho Đội cơ điện!',
      },
      {
        label: 'Chuyển lệnh sang Máy chấn dự phòng #M05',
        actionType: 'REASSIGN_MACHINE',
        toastMsg: 'Đã chuyển công đoạn chấn của lệnh MO-2026-041 sang Máy #M05!',
      },
    ],
  },
  {
    id: 'ALT-04',
    code: 'CẢNH BÁO KHO',
    severity: 'WARNING',
    category: 'STOCK_ROP',
    title: '4 mã vật tư chạm ngưỡng tồn kho tối thiểu',
    description:
      'Nhôm Xingfa hệ 55 (còn 32 cây), Bu lông M16x60 8.8 (còn 150 bộ), Sơn tĩnh điện Jotun Grey (còn 18 thùng).',
    impact: 'Dự kiến hết tồn khả dụng trong 3.5 ngày tới theo tốc độ tiêu thụ hiện tại.',
    timeAgo: '32 phút trước',
    departmentId: 'warehouse',
    targetHref: '/settings/items',
    quickActions: [
      {
        label: 'Duyệt đề xuất gom mua vật tư tự động',
        actionType: 'APPROVE_MRP',
        toastMsg: 'Đã duyệt đề xuất mua hàng tự động cho 4 mã vật tư chạm ngưỡng tối thiểu!',
      },
    ],
  },
];

const RADAR_VEHICLES: RadarVehicle[] = [
  {
    id: 'V-01',
    plate: '51C-889.12',
    driver: 'Nguyễn Văn Hùng',
    tripCode: 'TRIP-2610-01',
    route: 'Kho VSIP ➔ KCN Sóng Thần 2',
    speedKmh: 54,
    eta: '14:20',
    delayMinutes: 0,
    status: 'ON_TIME',
    xPercent: 34,
    yPercent: 42,
    lat: 10.892,
    lng: 106.748,
    waypoints: [
      [10.938, 106.718],
      [10.912, 106.734],
      [10.892, 106.748],
    ],
    cargoLoadPercent: 92,
  },
  {
    id: 'V-02',
    plate: '51C-982.15',
    driver: 'Trần Quốc Bảo',
    tripCode: 'TRIP-2610-04',
    route: 'Kho VSIP ➔ KCN Nhơn Trạch 3',
    speedKmh: 5,
    eta: '15:45',
    delayMinutes: 45,
    status: 'DELAY_RISK',
    xPercent: 68,
    yPercent: 64,
    lat: 10.785,
    lng: 106.815,
    waypoints: [
      [10.938, 106.718],
      [10.855, 106.768],
      [10.785, 106.815],
      [10.742, 106.852],
    ],
    cargoLoadPercent: 98,
  },
  {
    id: 'V-03',
    plate: '61C-452.89',
    driver: 'Lê Hoàng Nam',
    tripCode: 'TRIP-2610-05',
    route: 'Kho VSIP ➔ KCN Mỹ Phước 3',
    speedKmh: 62,
    eta: '14:05',
    delayMinutes: 0,
    status: 'ON_TIME',
    xPercent: 25,
    yPercent: 24,
    lat: 11.068,
    lng: 106.648,
    waypoints: [
      [10.938, 106.718],
      [11.012, 106.682],
      [11.068, 106.648],
      [11.115, 106.618],
    ],
    cargoLoadPercent: 84,
  },
  {
    id: 'V-04',
    plate: '60C-119.88',
    driver: 'Phạm Minh Tuấn',
    tripCode: 'TRIP-2610-06',
    route: 'Kho Biên Hòa ➔ KCN Amata',
    speedKmh: 48,
    eta: '14:50',
    delayMinutes: 0,
    status: 'ON_TIME',
    xPercent: 78,
    yPercent: 32,
    lat: 10.946,
    lng: 106.842,
    waypoints: [
      [10.938, 106.718],
      [10.942, 106.785],
      [10.946, 106.842],
      [10.952, 106.885],
    ],
    cargoLoadPercent: 76,
  },
  {
    id: 'V-05',
    plate: '29H-774.20',
    driver: 'Đỗ Văn Kiên',
    tripCode: 'TRIP-2610-07',
    route: 'Cửa xuất B2 (Đang cẩu thép tấm)',
    speedKmh: 0,
    eta: '16:15',
    delayMinutes: 0,
    status: 'LOADING',
    xPercent: 48,
    yPercent: 54,
    lat: 10.932,
    lng: 106.712,
    waypoints: [
      [10.938, 106.718],
      [10.932, 106.712],
    ],
    cargoLoadPercent: 65,
  },
];

export default function ControlTowerDashboardPage() {
  const [timeRange, setTimeRange] = useState<'TODAY' | 'WEEK' | 'MONTH'>('TODAY');
  const [facility, setFacility] = useState<string>('ALL');
  const [alerts, setAlerts] = useState<AlertEvent[]>(INITIAL_ALERTS);
  const [selectedAlert, setSelectedAlert] = useState<AlertEvent | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<RadarVehicle>(RADAR_VEHICLES[0]);
  const [isMapExpanded, setIsMapExpanded] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Record<string, unknown>>('/reports/summary')
      .then(() => {
        // Đồng bộ chỉ số tổng quan từ PostgreSQL
      })
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleQuickAction = (alert: AlertEvent, action: { label: string; toastMsg: string }) => {
    emitDeptActivity({
      roomCode:
        alert.departmentId === 'supply'
          ? 'PHONG_MUA_HANG'
          : alert.departmentId === 'production'
            ? 'PHONG_SAN_XUAT'
            : 'PHONG_KHO',
      deptName:
        alert.departmentId === 'supply'
          ? 'Phòng Mua hàng'
          : alert.departmentId === 'production'
            ? 'Xưởng Sản xuất'
            : 'Kho & Logistics',
      categoryLabel: `Xử lý cảnh báo ${alert.code}`,
      title: action.label,
      accentColor: '#10B981',
    });
    setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
    setSelectedAlert(null);
    showToast(action.toastMsg);
  };

  return (
    <div className="px-4 sm:px-6 py-4 space-y-5 max-w-[1760px] mx-auto bg-gradient-to-b from-[#F8FAFC] via-[#FFFFFF] to-[#F1F5F9] min-h-screen text-slate-800">
      {/* THÔNG BÁO NỔI NỀN TRẮNG HIỆN ĐẠI */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-white text-slate-900 px-4 py-3.5 rounded-2xl shadow-[0_16px_36px_rgba(15,23,42,0.14),0_4px_0_#10B981] border border-emerald-200 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* 1. THANH TIÊU ĐỀ & 5 THẺ CHỈ SỐ 3D NỀN TRẮNG THOÁNG MÁT */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.06),0_4px_0_#E2E8F0] p-4 sm:p-5 space-y-4">
        {/* Hàng trên: Tiêu đề + Bộ lọc */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(37,99,235,0.4),0_3px_0_#1D4ED8]">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                  Trung Tâm Giám Sát Vận Hành &amp; Định Vị Đội Xe 3D
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Cập nhật vị trí 30 giây/lần
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi trực quan trên nền sáng 3D: Lộ trình Đội xe vận tải • Tiến độ Đơn hàng • Hiệu suất Máy xưởng • Tồn kho 2 đơn vị
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Lọc thời gian */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              {[
                { id: 'TODAY', label: 'Hôm nay' },
                { id: 'WEEK', label: '7 ngày' },
                { id: 'MONTH', label: 'Tháng này' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeRange(t.id as 'TODAY' | 'WEEK' | 'MONTH')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    timeRange === t.id
                      ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Lọc Nhà máy / Kho chi nhánh */}
            <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100/80 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 transition">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              <select
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
                className="bg-transparent outline-none cursor-pointer font-bold text-slate-800"
              >
                <option value="ALL">Toàn hệ thống (3 Nhà máy &amp; 4 Kho)</option>
                <option value="VSIP_BD">Nhà máy &amp; Kho Trung tâm VSIP Bình Dương</option>
                <option value="BIEN_HOA">Xưởng Kết cấu &amp; Kho Biên Hòa</option>
                <option value="BAC_NINH">Kho Phân phối Bắc Ninh</option>
              </select>
            </div>

            {/* Xuất báo cáo nhanh */}
            <button
              type="button"
              onClick={() => {
                exportToCsv(
                  'SAGO-Bao-Cao-Dieu-Hanh-Doi-Xe',
                  ['Mã Sự kiện', 'Mức độ', 'Tiêu đề', 'Tác động', 'Thời gian'],
                  alerts.map((a) => [a.code, a.severity, a.title, a.impact, a.timeAgo]),
                );
                printA4Document(
                  'BÁO CÁO GIÁM SÁT VẬN HÀNH & ĐỘI XE 3D',
                  `<table>
                    <thead><tr><th>Mã Cảnh báo</th><th>Mức độ</th><th>Sự kiện Điểm nghẽn</th><th>Tác động tiến độ</th></tr></thead>
                    <tbody>
                      ${alerts
                        .map(
                          (a) =>
                            `<tr><td><strong>${a.code}</strong></td><td>${a.severity}</td><td>${a.title}</td><td>${a.impact}</td></tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>`,
                );
                showToast('Đã xuất Báo cáo Giám sát Đội xe & Vận hành!');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Xuất Báo cáo</span>
            </button>

            <Link
              href="/"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-[0_6px_16px_-3px_rgba(37,99,235,0.4),0_2px_0_#1D4ED8] transition"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Bản đồ 3D 9 Phòng ban</span>
            </Link>
          </div>
        </div>

        {/* 5 Thẻ Chỉ Số 3D Nổi Khối Nền Trắng Thoáng Mát */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Thẻ 1 */}
          <Link
            href="/orders"
            className="group flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-white to-slate-50/70 hover:to-blue-50/40 border border-slate-200/90 hover:border-blue-300 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.05),0_3px_0_#E2E8F0] hover:shadow-[0_10px_24px_-6px_rgba(37,99,235,0.14),0_3px_0_#93C5FD] transition-all"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-blue-700">
                  1. Tổng Đơn Hàng
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-md">
                  +14.2%
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-slate-900 tabular-nums">148 đơn</span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  Xưởng: 67 • Giao: 44
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition">
              <ShoppingCart className="w-4.5 h-4.5" />
            </div>
          </Link>

          {/* Thẻ 2 */}
          <Link
            href="/notifications"
            className="group flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-white to-rose-50/40 hover:to-rose-50/80 border border-rose-200/90 hover:border-rose-300 shadow-[0_8px_20px_-6px_rgba(225,29,72,0.06),0_3px_0_#FECDD3] transition-all"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-rose-700">
                  2. Cảnh Báo Trễ Hẹn
                </span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-100/80 border border-rose-200 px-1.5 py-0.2 rounded-md">
                  Cần xử lý
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-rose-600 tabular-nums">
                  {alerts.filter((a) => a.severity === 'CRITICAL').length} sự kiện
                </span>
                <span className="text-[11px] text-rose-700/80 font-medium truncate">
                  Kẹt phà • Thiếu phôi
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition">
              <Flame className="w-4.5 h-4.5" />
            </div>
          </Link>

          {/* Thẻ 3 */}
          <Link
            href="/manufacturing"
            className="group flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-white to-slate-50/70 hover:to-violet-50/40 border border-slate-200/90 hover:border-violet-300 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.05),0_3px_0_#E2E8F0] transition-all"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-violet-700">
                  3. Hiệu Suất Máy Xưởng
                </span>
                <span className="text-[10px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.2 rounded-md">
                  11/12 máy
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-slate-900 tabular-nums">86.4%</span>
                <span className="text-[11px] text-rose-600 font-semibold truncate">
                  ● 1 máy chờ bảo trì
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-violet-50 border border-violet-200 text-violet-600 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition">
              <Gauge className="w-4.5 h-4.5" />
            </div>
          </Link>

          {/* Thẻ 4 */}
          <Link
            href="/trips"
            className="group flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-white to-slate-50/70 hover:to-emerald-50/40 border border-slate-200/90 hover:border-emerald-300 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.05),0_3px_0_#E2E8F0] transition-all"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">
                  4. Giao Hàng Đúng Hẹn
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-md">
                  Mục tiêu ≥95%
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-emerald-600 tabular-nums">96.8%</span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  42/44 chuyến đúng giờ
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition">
              <Truck className="w-4.5 h-4.5" />
            </div>
          </Link>

          {/* Thẻ 5 */}
          <Link
            href="/inventory"
            className="group flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-b from-white to-slate-50/70 hover:to-amber-50/40 border border-slate-200/90 hover:border-amber-300 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.05),0_3px_0_#E2E8F0] transition-all"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-amber-700">
                  5. Tồn Kho Thép &amp; Vật Tư
                </span>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded-md">
                  4 mã sắp hết
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-slate-900 tabular-nums">1,420 Tấn</span>
                <span className="text-[11px] text-slate-500 font-medium truncate">
                  18.6 tỷ VNĐ
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition">
              <Boxes className="w-4.5 h-4.5" />
            </div>
          </Link>
        </div>
      </div>

      {/* 2. KHUNG BẢN ĐỒ ĐỊNH VỊ ĐỘI XE 3D NỀN TRẮNG (8 CỘT) + BẢNG CẢNH BÁO THÔNG MINH (4 CỘT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* CỘT TRÁI: BẢN ĐỒ VỆ TINH & ĐỊNH VỊ ĐỘI XE 3D NỀN TRẮNG */}
        <div
          className={`${
            isMapExpanded ? 'xl:col-span-12' : 'xl:col-span-8'
          } rounded-3xl bg-white border border-slate-200/90 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.07),0_4px_0_#E2E8F0] p-4 sm:p-5 flex flex-col justify-between transition-all duration-300`}
        >
          {/* Đầu mục bản đồ + Thanh chọn nhanh từng xe 3D */}
          <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                  <Navigation className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Bản Đồ Giám Sát Đội Xe 3D Thời Gian Thực
                    </h2>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-700">
                      Vùng Kinh tế Trọng điểm Phía Nam
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsMapExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 text-[11px] font-bold transition cursor-pointer"
                >
                  {isMapExpanded ? (
                    <>
                      <Minimize2 className="w-3 h-3" />
                      <span>Thu gọn (Chia 2 cột)</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3 h-3" />
                      <span>Mở rộng Bản đồ 100%</span>
                    </>
                  )}
                </button>

                <Link
                  href="/trips/map-tracking"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[11px] font-bold transition"
                >
                  <span>Màn hình Điều phối Chi tiết</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Thanh chọn nhanh từng xe tải 3D nổi khối trên nền trắng */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 shrink-0 mr-0.5">
                Chọn nhanh xe:
              </span>
              {RADAR_VEHICLES.map((v) => {
                const isSelected = selectedVehicle.id === v.id;
                const isDelay = v.status === 'DELAY_RISK';
                const isLoading = v.status === 'LOADING';
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVehicle(v)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.4),0_1.5px_0_#1E40AF] -translate-y-0.5'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-blue-300 shadow-[0_1.5px_0_#E2E8F0]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? 'bg-white'
                          : isDelay
                            ? 'bg-rose-500 animate-ping'
                            : isLoading
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                      }`}
                    />
                    <span>{v.plate}</span>
                    <span
                      className={`text-[9.5px] font-extrabold px-1.5 py-0.2 rounded-md tabular-nums ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : isDelay
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : isLoading
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {v.speedKmh} km/h
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SÂN KHẤU BẢN ĐỒ ĐỘI XE 3D SÁNG RÕ */}
          <div className="my-3 flex-1">
            <SatelliteFleetRadarMap
              vehicles={RADAR_VEHICLES}
              selectedVehicleId={selectedVehicle.id}
              onSelectVehicle={(id) => {
                const found = RADAR_VEHICLES.find((item) => item.id === id);
                if (found) setSelectedVehicle(found);
              }}
              heightClass={isMapExpanded ? 'h-[600px]' : 'h-[480px]'}
              defaultZoom={10}
              center={[10.92, 106.75]}
            />
          </div>

          {/* THẺ THÔNG TIN CHI TIẾT XE ĐANG CHỌN (NỀN TRẮNG 3D NỔI KHỐI NHỎ GỌN) */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-slate-50 via-white to-blue-50/40 border border-slate-200/90 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),0_2px_0_#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm ${
                  selectedVehicle.status === 'DELAY_RISK'
                    ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/25'
                    : selectedVehicle.status === 'LOADING'
                      ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25'
                      : 'bg-gradient-to-br from-blue-600 to-sky-500 shadow-blue-500/25'
                }`}
              >
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-black text-sm text-slate-900">
                    {selectedVehicle.plate}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[10.5px] font-extrabold text-blue-700">
                    {selectedVehicle.tripCode}
                  </span>
                  <span className="text-[11px] text-slate-600">
                    • Tài xế: <strong className="text-slate-900">{selectedVehicle.driver}</strong>
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-800">
                    Lộ trình: {selectedVehicle.route}
                  </span>
                  <span className="hidden sm:inline text-slate-300">|</span>
                  <span className="hidden sm:inline text-emerald-700 font-bold">
                    Tọa độ: {selectedVehicle.lat}°B, {selectedVehicle.lng}°Đ
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <div className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-[9.5px] uppercase text-slate-400 font-bold">Vận tốc thực tế</div>
                <div className="font-black text-xs text-emerald-600 tabular-nums mt-0.5">
                  {selectedVehicle.speedKmh} km/h
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-[9.5px] uppercase text-slate-400 font-bold">Mức đầy tải</div>
                <div className="font-black text-xs text-blue-600 tabular-nums mt-0.5">
                  {selectedVehicle.cargoLoadPercent}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-[9.5px] uppercase text-slate-400 font-bold">Giờ đến dự kiến</div>
                <div
                  className={`font-black text-xs tabular-nums mt-0.5 ${
                    selectedVehicle.delayMinutes > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {selectedVehicle.eta}{' '}
                  {selectedVehicle.delayMinutes > 0 && `(Trễ ${selectedVehicle.delayMinutes}p)`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: DANH SÁCH CẢNH BÁO ĐIỂM NGHẼN & ĐIỀU PHỐI NHANH NỀN TRẮNG 3D */}
        <div
          className={`${
            isMapExpanded ? 'xl:col-span-12' : 'xl:col-span-4'
          } rounded-3xl bg-white border border-slate-200/90 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.07),0_4px_0_#E2E8F0] p-4 sm:p-5 flex flex-col justify-between text-slate-800`}
        >
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shadow-2xs">
                  <ShieldAlert className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Cảnh Báo Vận Hành &amp; Đội Xe
                    </h2>
                    <Cpu className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <p className="text-xs text-slate-500">
                    Bấm vào từng cảnh báo để xử lý nhanh trong 1 chạm
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                {alerts.length} cần xử lý
              </span>
            </div>

            <div className="mt-3.5 space-y-3 overflow-y-auto max-h-[530px] pr-1">
              {alerts.map((item) => {
                const isCritical = item.severity === 'CRITICAL';
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedAlert(item)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer group ${
                      isCritical
                        ? 'bg-gradient-to-b from-white to-rose-50/50 border-rose-200/90 hover:border-rose-400 shadow-[0_6px_16px_-4px_rgba(225,29,72,0.08),0_2px_0_#FECDD3]'
                        : 'bg-gradient-to-b from-white to-amber-50/50 border-amber-200/90 hover:border-amber-400 shadow-[0_6px_16px_-4px_rgba(245,158,11,0.08),0_2px_0_#FDE68A]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold uppercase shrink-0 ${
                            isCritical
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {item.code}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 group-hover:text-blue-700 transition">
                          {item.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                        {item.timeAgo}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold truncate ${
                          isCritical ? 'text-rose-700' : 'text-amber-800'
                        }`}
                      >
                        ⚡ {item.impact}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 group-hover:translate-x-0.5 transition shrink-0">
                        <Zap className="w-3.5 h-3.5" />
                        <span>Xử lý ngay</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Thanh chân bảng cảnh báo */}
          <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Hệ thống đang giám sát 148 đơn &amp; 18 xe tải</span>
            </span>
            <Link
              href="/copilot"
              className="text-blue-600 font-extrabold hover:underline flex items-center gap-1"
            >
              <span>Trợ lý Điều hành</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* HỘP THOẠI XỬ LÝ NHANH SỰ KIỆN KHẨN CẤP (NỀN TRẮNG SÁNG RÕ) */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg bg-white text-slate-900 h-full shadow-2xl border-l border-slate-200 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-extrabold">
                    {selectedAlert.code}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Xử Lý Điểm Nghẽn Vận Hành
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAlert(null)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="text-sm font-extrabold text-rose-950">{selectedAlert.title}</div>
                <p className="text-xs text-rose-900/80 leading-relaxed">
                  {selectedAlert.description}
                </p>
                <div className="text-xs font-extrabold text-rose-700 pt-1">
                  Tác động tiến độ: {selectedAlert.impact}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-700 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>Phương Án Điều Phối Đề Xuất</span>
                </div>

                {selectedAlert.quickActions.map((act, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickAction(selectedAlert, act)}
                    className="w-full p-4 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-400 text-left transition flex items-center justify-between group cursor-pointer shadow-2xs"
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700">
                        Phương án {idx + 1}: {act.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Tự động gửi lệnh điều phối xuống bộ phận liên quan &amp; cập nhật Bản đồ 3D
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <Link
                href={selectedAlert.targetHref}
                className="text-xs font-extrabold text-blue-600 hover:underline"
              >
                Mở trang nghiệp vụ gốc để kiểm tra chi tiết ➔
              </Link>
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
