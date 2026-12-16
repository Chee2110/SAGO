'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '../lib/api';
import {
  TrendingUp,
  Boxes,
  Truck,
  FileText,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  Layers,
  Sparkles,
  CheckSquare,
  MapPin,
  BarChart3,
  PieChart,
  Gauge,
  ChevronRight,
  Navigation2,
  Zap,
} from 'lucide-react';
import type { MapClusterData, LiveVehicle } from '../components/map/ControlTowerMap';
import { DEFAULT_LIVE_VEHICLES } from '../components/map/ControlTowerMap';
import SagoVirtualOffice from '../components/SagoVirtualOffice';
import {
  emitDeptActivity,
  SAMPLE_DEPT_ACTIVITIES,
} from '../lib/deptActivityBus';

// Dynamically import Leaflet GIS Map with SSR disabled for optimal Next.js performance
const ControlTowerMap = dynamic(
  () => import('../components/map/ControlTowerMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[520px] bg-slate-950 rounded-xl border border-slate-800 flex flex-col items-center justify-center text-slate-400 gap-3">
        <div className="w-9 h-9 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-mono text-cyan-300">Đang nạp Bản đồ Vệ tinh GIS &amp; Trạm Radar SAGO...</span>
      </div>
    ),
  }
);

interface RecentOrderItem {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  customer?: {
    name: string;
    customerCode: string;
  } | null;
  createdBy?: {
    fullName: string;
  } | null;
}

interface DashboardStats {
  totalOrders: number;
  totalRevenue: number | string;
  countsByStatus: Record<string, number>;
  recentOrders: RecentOrderItem[];
}

interface InventoryStats {
  totalAvailable?: number;
  totalReserved?: number;
  totalPhysical?: number;
  totalSkus?: number;
  totalLots?: number;
  lowStockCount?: number;
  reservationRate?: string | number;
}

const DEFAULT_ACTIVE_TRUCKS = DEFAULT_LIVE_VEHICLES;

export default function DashboardControlTowerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOverview = searchParams.get('view') === 'overview';
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [inventoryStats, setInventoryStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Selected Live Vehicle Route on Map
  const [selectedVehicle, setSelectedVehicle] = useState<LiveVehicle | null>(null);

  // Selected Cluster on Map
  const [selectedCluster, setSelectedCluster] = useState<MapClusterData>({
    id: 'HN',
    name: 'KCN Bắc Thăng Long & Đông Anh',
    province: 'Hà Nội',
    region: 'NORTH',
    lat: 21.135,
    lng: 105.815,
    ordersCount: 8,
    tonnage: 68.5,
    trucksActive: 3,
    revenueMln: 342,
    otifRate: 98.2,
    topClient: 'Vinasteel Thăng Long',
    status: 'HIGH_DENSITY',
  });

  // Chart range state
  const [timeRange, setTimeRange] = useState<'7D' | '30D' | 'QUARTER'>('7D');
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [ordersData, invData] = await Promise.all([
        apiFetch<DashboardStats>('/orders/dashboard-stats'),
        apiFetch<InventoryStats>('/inventory/stats').catch(() => null),
      ]);
      setStats(ordersData);
      setInventoryStats(invData);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOverview) return;
    let isMounted = true;
    Promise.all([
      apiFetch<DashboardStats>('/orders/dashboard-stats').catch(() => null),
      apiFetch<InventoryStats>('/inventory/stats').catch(() => null),
    ])
      .then(([ordersData, invData]) => {
        if (isMounted) {
          if (ordersData) setStats(ordersData);
          if (invData) setInventoryStats(invData);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load dashboard data:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [router, isOverview]);

  const formatVND = (val: number | string) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);
  };

  const totalOrders = stats?.totalOrders || 24;
  const confirmedCount = stats?.countsByStatus?.CONFIRMED || 8;
  const inTransitCount = stats?.countsByStatus?.IN_TRANSIT || 5;
  const draftCount = stats?.countsByStatus?.DRAFT || 4;
  const pendingCount = stats?.countsByStatus?.PENDING_REVIEW || 3;
  const deliveredCount = stats?.countsByStatus?.DELIVERED || 12;
  const cancelledCount = stats?.countsByStatus?.CANCELLED ?? 1;
  const failedCount = stats?.countsByStatus?.DELIVERY_FAILED ?? 1;
  const issuesCount = cancelledCount + failedCount;
  const totalRevenue = stats?.totalRevenue || 1845600000;

  // 7-day trend dataset
  const trendData = useMemo(() => {
    return [
      { day: 'T2 (15/10)', rev: 142.5, tons: 15.2, orders: 3 },
      { day: 'T3 (16/10)', rev: 198.0, tons: 21.4, orders: 4 },
      { day: 'T4 (17/10)', rev: 275.4, tons: 32.0, orders: 6 },
      { day: 'T5 (18/10)', rev: 210.8, tons: 24.6, orders: 5 },
      { day: 'T6 (19/10)', rev: 350.2, tons: 41.5, orders: 7 },
      { day: 'T7 (20/10)', rev: 412.0, tons: 48.2, orders: 8 },
      { day: 'CN (21/10)', rev: 256.7, tons: 28.9, orders: 5 },
    ];
  }, []);

  // Order status distribution
  const statusPipeline = useMemo(() => {
    return [
      { code: 'DRAFT', name: 'Bản nháp', count: draftCount, color: '#94A3B8' },
      { code: 'PENDING_REVIEW', name: 'Chờ phê duyệt', count: pendingCount, color: '#F59E0B' },
      { code: 'CONFIRMED', name: 'Đã xác nhận', count: confirmedCount, color: '#10B981' },
      { code: 'STOCK_CHECKING', name: 'Đang kiểm kho', count: 3, color: '#6366F1' },
      { code: 'IN_PRODUCTION', name: 'Đang sản xuất', count: 4, color: '#8B5CF6' },
      { code: 'STAGED', name: 'Chờ xuất giao', count: 2, color: '#06B6D4' },
      { code: 'IN_TRANSIT', name: 'Đang giao hàng', count: inTransitCount, color: '#0284C7' },
      { code: 'DELIVERED', name: 'Đã giao hàng', count: deliveredCount, color: '#14B8A6' },
      { code: 'ISSUES', name: 'Giao lỗi / Đã hủy', count: issuesCount, color: '#F43F5E' },
    ];
  }, [draftCount, pendingCount, confirmedCount, inTransitCount, deliveredCount, issuesCount]);

  // Inventory Categories Dual UoM Bar dataset
  const inventoryBars = useMemo(() => {
    return [
      { category: 'Thép tấm SS400', physical: 520, reserved: 140, available: 380, uom1: 'Tấm', tons: 165 },
      { category: 'Thép hộp mạ kẽm', physical: 780, reserved: 210, available: 570, uom1: 'Cây', tons: 84 },
      { category: 'Nhôm Xingfa 55', physical: 640, reserved: 180, available: 460, uom1: 'Cây', tons: 42 },
      { category: 'Bu lông neo 8.8', physical: 1200, reserved: 350, available: 850, uom1: 'Bộ', tons: 18 },
      { category: 'Sơn tĩnh điện Jotun', physical: 340, reserved: 80, available: 260, uom1: 'Thùng', tons: 8.5 },
    ];
  }, []);

  if (!isOverview) {
    return <SagoVirtualOffice onSwitchToControlTower={() => router.push('/?view=overview')} />;
  }

  return (
    <div className="p-5 md:p-6 space-y-5 max-w-[1600px] mx-auto font-sans text-slate-800">
      {/* ================= 1. MINIMALIST CONTROL TOWER HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
              Tổng Quan Số Liệu &amp; Bản Đồ Vận Tải GIS
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Trực tuyến
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Giám sát đơn hàng OMS, tồn kho Dual UoM, bản đồ đội xe TMS và chỉ số OEE toàn nhà máy
          </p>
        </div>

        {/* Shortcuts & Time Range Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>Bản đồ Điều hành</span>
          </button>
          <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600">
            <button
              onClick={() => setTimeRange('7D')}
              className={`px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${
                timeRange === '7D' ? 'bg-slate-900 text-white' : 'hover:text-slate-900'
              }`}
            >
              7 Ngày
            </button>
            <button
              onClick={() => setTimeRange('30D')}
              className={`px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${
                timeRange === '30D' ? 'bg-slate-900 text-white' : 'hover:text-slate-900'
              }`}
            >
              30 Ngày
            </button>
            <button
              onClick={() => setTimeRange('QUARTER')}
              className={`px-2.5 py-1.5 rounded-md transition-all cursor-pointer ${
                timeRange === 'QUARTER' ? 'bg-slate-900 text-white' : 'hover:text-slate-900'
              }`}
            >
              Quý 4/2026
            </button>
          </div>

          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition cursor-pointer"
            title="Cập nhật chỉ số thời gian thực"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : 'text-slate-400'}`} />
            <span>Làm mới</span>
          </button>

          <Link
            href="/orders/create"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Tạo đơn hàng</span>
          </Link>
        </div>
      </div>

      {/* ================= THANH ĐỒNG BỘ TÁC VỤ PHÒNG BAN SANG BẢN ĐỒ 3D (HIỆN 5S -> +1) ================= */}
      <div className="glass-panel rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
          <div className="text-xs">
            <span className="font-extrabold text-slate-900">
              Đồng bộ Tác vụ Thời gian thực sang Bản đồ 3D:
            </span>{' '}
            <span className="text-slate-600">
              Khi phát sinh đơn hàng mới hoặc tác vụ tại các phòng ban, Bản đồ 3D sẽ hiển thị thông báo nổi <strong>5 giây</strong> rồi tự động thu gọn thành <strong>+1</strong>.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => {
              const num = Math.floor(100 + Math.random() * 899);
              emitDeptActivity({
                roomCode: 'PHONG_KINH_DOANH',
                deptName: 'Phòng Kinh doanh',
                categoryLabel: 'Đơn hàng mới',
                title: `Đơn hàng mới #SO-2611-${num} • Coteccons (485 Tr.đ)`,
                accentColor: '#10B981',
              });
              router.push('/');
            }}
            className="glass-pill px-3 py-1.5 rounded-full text-xs font-extrabold text-emerald-700 hover:bg-white transition cursor-pointer"
          >
            🛒 + Đơn hàng mới (Xem trên Bản đồ 3D)
          </button>
          <button
            type="button"
            onClick={() => {
              const sample =
                SAMPLE_DEPT_ACTIVITIES[
                  Math.floor(Math.random() * SAMPLE_DEPT_ACTIVITIES.length)
                ];
              emitDeptActivity(sample);
              router.push('/');
            }}
            className="glass-pill px-3 py-1.5 rounded-full text-xs font-extrabold text-sky-700 hover:bg-white transition cursor-pointer"
          >
            ⚡ + Tác vụ Phòng ban (Xem 5s → +1)
          </button>
        </div>
      </div>

      {/* ================= 2. EXECUTIVE 6-PILLAR KPI CARDS WITH SPARKLINES ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {/* KPI 1: Orders */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Tổng Đơn (OMS)</span>
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold font-mono text-slate-900 num-tabular">{totalOrders}</span>
            <span className="text-[10px] font-bold text-emerald-600 flex items-center">
              <TrendingUp className="w-2.5 h-2.5" /> +14.2%
            </span>
          </div>
          <div className="mt-1.5 h-6 w-full">
            <svg className="w-full h-full" viewBox="0 0 100 24" preserveAspectRatio="none">
              <polyline
                fill="none"
                stroke="#6366F1"
                strokeWidth="2"
                points="0,18 16,14 32,16 48,10 64,12 80,6 100,2"
              />
              <circle cx="100" cy="2" r="2.5" fill="#6366F1" />
            </svg>
          </div>
        </div>

        {/* KPI 2: Revenue */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Doanh Thu Dự Án</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-base font-bold font-mono text-slate-900 num-tabular truncate">
              {formatVND(totalRevenue)}
            </span>
          </div>
          <div className="mt-1.5 h-6 w-full">
            <svg className="w-full h-full" viewBox="0 0 100 24" preserveAspectRatio="none">
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2"
                points="0,20 16,16 32,18 48,11 64,8 80,12 100,4"
              />
              <circle cx="100" cy="4" r="2.5" fill="#10B981" />
            </svg>
          </div>
        </div>

        {/* KPI 3: Outbound Tonnage */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Sản Lượng Xuất Xe</span>
            <Truck className="w-3.5 h-3.5 text-sky-600" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold font-mono text-sky-800 num-tabular">378.4</span>
            <span className="text-[10px] text-slate-500 font-semibold">Tấn hàng</span>
          </div>
          <div className="mt-1.5 h-6 w-full">
            <svg className="w-full h-full" viewBox="0 0 100 24" preserveAspectRatio="none">
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth="2"
                points="0,17 18,15 36,19 54,9 72,11 85,7 100,3"
              />
              <circle cx="100" cy="3" r="2.5" fill="#0284C7" />
            </svg>
          </div>
        </div>

        {/* KPI 4: Fleet Active */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <span className="status-dot-live text-sky-500"></span> Xe Lăn Bánh (TMS)
            </span>
            <Navigation2 className="w-3.5 h-3.5 text-sky-600" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold font-mono text-sky-800 num-tabular">{inTransitCount} xe</span>
            <span className="text-[10px] text-slate-400">/ 18 chuyến</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
            <span>Tải trọng lấp đầy: 91.8%</span>
          </div>
        </div>

        {/* KPI 5: Inventory Available vs Reserved */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Tồn Kho Khả Dụng</span>
            <Boxes className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold font-mono text-slate-900 num-tabular">
              {inventoryStats?.totalAvailable || 2540}
            </span>
            <span className="text-[10px] text-amber-600 font-bold font-mono">
              Khóa: {inventoryStats?.totalReserved || 720}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
            <span>Tỷ lệ khóa: {inventoryStats?.reservationRate || '28.4%'}</span>
            <span className="text-rose-600 font-bold">Cảnh báo: {inventoryStats?.lowStockCount || 2} SKU</span>
          </div>
        </div>

        {/* KPI 6: OTIF Gold Standard */}
        <div className="bg-gradient-to-b from-white to-emerald-50/40 border border-emerald-200/90 text-slate-900 p-2.5 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" /> Giao Đúng Hẹn
            </span>
            <Sparkles className="w-3 h-3 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold font-mono text-emerald-600 num-tabular">97.4%</span>
            <span className="text-[10px] text-slate-500">Mục tiêu &gt; 96%</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Thời gian xử lý: 31.5h / 48h</span>
          </div>
        </div>
      </div>

      {/* ================= 3. HERO SECTION: INTERACTIVE REAL GIS LEAFLET RADAR MAP (NỔI KHỐI TRÊN NỀN TRẮNG) ================= */}
      <div className="floating-map-stage bg-white border border-slate-200/90 rounded-2xl p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-200">
              <MapPin className="w-4 h-4 text-sky-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Bản Đồ Vệ Tinh &amp; Định Vị Đội Xe Toàn Cầu / Toàn Quốc
                </h2>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Quy mô Thế giới &amp; Toàn quốc · Nền trắng sáng 3D
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Thu phóng tự do từ quy mô Cả Thế Giới (Z=2), Toàn Quốc (Z=6) tới từng Khu công nghiệp (Z=18); nhấp vào xe để xem lộ trình
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span> Mật độ cao
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span> Tối ưu
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400"></span> Xe đang chạy
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Kho tổng
            </span>
          </div>
        </div>

        {/* Map Layout: 8 Cols Interactive Map + 4 Cols Selected Cluster & Fleet Status */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-3 items-stretch">
          {/* Main Leaflet Map (8 cols) */}
          <div className="lg:col-span-8 flex flex-col h-full min-h-[520px]">
            <ControlTowerMap
              onSelectCluster={(cluster) => setSelectedCluster(cluster)}
              selectedClusterId={selectedCluster.id}
              selectedVehiclePlate={selectedVehicle?.plate}
              onSelectVehicle={(veh) => setSelectedVehicle(veh)}
            />
          </div>

          {/* Right Panel: Selected Cluster Detail & Live Fleet Feed (4 cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-3 h-full">
            {/* Active Selected Cluster Card (Nền Trắng 3D Hiện Đại) */}
            <div className="bg-white text-slate-900 rounded-2xl p-3.5 border border-slate-200 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.06),0_3px_0_#E2E8F0] relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping"></span>
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                    {selectedCluster.name}
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedCluster.province}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold block">Đơn Đang Giao</span>
                  <span className="text-base font-extrabold font-mono text-blue-700">
                    {selectedCluster.ordersCount} Đơn Hàng
                  </span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold block">Sản Lượng Vận Tải</span>
                  <span className="text-base font-extrabold font-mono text-emerald-600">
                    {selectedCluster.tonnage} Tấn
                  </span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold block">Xe Tải Phục Vụ</span>
                  <span className="text-base font-extrabold font-mono text-slate-900">
                    {selectedCluster.trucksActive} Xe tải
                  </span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-500 font-semibold block">Doanh Số Dự Án</span>
                  <span className="text-base font-extrabold font-mono text-slate-900">
                    {selectedCluster.revenueMln} Tr.đ
                  </span>
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Khách chính: <strong className="text-slate-900 font-bold">{selectedCluster.topClient}</strong>
                </span>
                <span className="font-mono text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  Đúng hẹn: {selectedCluster.otifRate}%
                </span>
              </div>
            </div>

            {/* Live Fleet Feed (Active Trucks) */}
            <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-sky-600" />
                    <h4 className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                      Đội Xe Đang Lăn Bánh Trên Đường
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    {DEFAULT_ACTIVE_TRUCKS.length} Trực Tuyến
                  </span>
                </div>

                <div className="space-y-2 mt-2">
                  {DEFAULT_ACTIVE_TRUCKS.map((trk, i) => {
                    const isSelected = selectedVehicle?.plate === trk.plate;
                    return (
                      <div
                        key={i}
                        onClick={() => setSelectedVehicle(isSelected ? null : trk)}
                        className={`p-2 rounded-lg border transition-all text-xs cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 border-cyan-500 shadow-md ring-2 ring-cyan-400/40'
                            : 'bg-slate-50 hover:bg-sky-50/50 border-slate-200/70 hover:border-sky-300'
                        }`}
                        title="Nhấp để hiển thị lộ trình chi tiết của xe trên bản đồ"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono font-bold text-sky-800 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            {trk.plate}
                            {isSelected && (
                              <span className="text-[9px] font-sans font-bold bg-cyan-600 text-white px-1.5 py-0.2 rounded-full">
                                Đang xem chặng
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                            {trk.speed} km/h · {trk.tonnage}T
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate">
                          <strong>{trk.driver}</strong>: {trk.route}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center justify-between mt-1">
                          <span className="truncate">Đến: {trk.destination}</span>
                          <span className="text-emerald-700 font-semibold font-mono shrink-0">{trk.eta}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">GPS nền: Tiết kiệm pin</span>
                <Link href="/trips" className="text-indigo-600 font-bold hover:underline flex items-center gap-0.5">
                  Quản lý Fleet TMS <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 4. ROW 4: TWO MAJOR STATISTICAL CHARTS (7-DAY TREND & DUAL UOM INVENTORY) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* CHART A (7 Cols): 7-Day Revenue & Tonnage Wave Area Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-200">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Xu Hướng Doanh Thu &amp; Khối Lượng Xuất Kho (7 Ngày Gần Nhất)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Biểu đồ phối hợp hai trục: Doanh thu (Triệu VNĐ - Đường tím) và Sản lượng xuất kho (Tấn - Đường xanh)
                </p>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <span className="w-3 h-1.5 rounded-full bg-indigo-600"></span> Doanh thu (Tr.đ)
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <span className="w-3 h-1.5 rounded-full bg-sky-500"></span> Sản lượng (Tấn)
              </span>
            </div>
          </div>

          {/* SVG Area & Line Chart */}
          <div className="mt-3 h-[240px] w-full relative">
            <svg viewBox="0 0 650 200" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="tonsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid lines */}
              {[0, 50, 100, 150, 180].map((y, i) => (
                <line
                  key={i}
                  x1="30"
                  y1={y}
                  x2="630"
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              ))}

              {/* Area 1: Revenue Fill */}
              <polygon
                fill="url(#revGrad)"
                points="50,150 130,125 210,90 290,118 370,55 450,30 530,95 530,180 50,180"
              />

              {/* Line 1: Revenue Bezier/Polyline */}
              <polyline
                fill="none"
                stroke="#6366F1"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="50,150 130,125 210,90 290,118 370,55 450,30 530,95"
              />

              {/* Line 2: Tonnage */}
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth="2"
                strokeDasharray="4 2"
                points="50,160 130,140 210,105 290,130 370,75 450,55 530,115"
              />

              {/* Points & Interactive Tooltips */}
              {trendData.map((d, idx) => {
                const x = 50 + idx * 80;
                const revY = [150, 125, 90, 118, 55, 30, 95][idx];
                const tonsY = [160, 140, 105, 130, 75, 55, 115][idx];
                const isHovered = hoveredTrendIdx === idx;

                return (
                  <g key={idx} onMouseEnter={() => setHoveredTrendIdx(idx)} onMouseLeave={() => setHoveredTrendIdx(null)}>
                    {/* Hover vertical guide line */}
                    {isHovered && (
                      <line x1={x} y1="10" x2={x} y2="180" stroke="#94A3B8" strokeWidth="1" strokeDasharray="2 2" />
                    )}

                    {/* Point Circle */}
                    <circle
                      cx={x}
                      cy={revY}
                      r={isHovered ? 5.5 : 3.5}
                      fill="#6366F1"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      className="cursor-pointer transition-all"
                    />
                    <circle cx={x} cy={tonsY} r="3" fill="#0284C7" />

                    {/* Day label */}
                    <text
                      x={x}
                      y="195"
                      fill={isHovered ? '#4F46E5' : '#64748B'}
                      fontSize="11"
                      fontWeight={isHovered ? '700' : '600'}
                      textAnchor="middle"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {d.day.split(' ')[0]}
                    </text>

                    {/* Tooltip on Hover */}
                    {isHovered && (
                      <g className="transition-all duration-200">
                        <rect
                          x={x - 62}
                          y={revY - 48}
                          width="124"
                          height="42"
                          rx="8"
                          fill="#0F172A"
                          stroke="#334155"
                          strokeWidth="1"
                          opacity="0.96"
                        />
                        <text x={x} y={revY - 32} fill="#FFFFFF" fontSize="10.5" fontWeight="bold" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif">
                          {d.rev} Tr.đ · {d.tons} Tấn
                        </text>
                        <text x={x} y={revY - 16} fill="#38BDF8" fontSize="9.5" fontWeight="500" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif">
                          {d.orders} đơn hoàn tất
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Đỉnh sản lượng tuần: Thứ 7 (48.2 tấn · 412 triệu đ)</span>
            <span className="text-emerald-600 font-bold font-mono">Tăng trưởng tuần: +18.5%</span>
          </div>
        </div>

        {/* CHART B (5 Cols): Dual UoM Inventory Balance Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                  <Boxes className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Cân Đối Tồn Kho Dual UoM Theo Nhóm Vật Tư
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Phân tách: Tồn vật lý vs Tồn khóa giữ (Reserved) vs Khả dụng (Available)
                  </p>
                </div>
              </div>

              <Link href="/inventory" className="text-xs font-bold text-indigo-600 hover:underline">
                Xem Kho &gt;
              </Link>
            </div>

            {/* Grouped Bars */}
            <div className="space-y-3 mt-3">
              {inventoryBars.map((bar, i) => {
                const max = 1200;
                const resW = (bar.reserved / max) * 100;
                const availW = (bar.available / max) * 100;

                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{bar.category}</span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="text-slate-500">Tồn: {bar.physical} {bar.uom1}</span>
                        <span className="text-amber-600 font-semibold">Khóa: {bar.reserved}</span>
                        <span className="text-emerald-600 font-bold">Khả dụng: {bar.available}</span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${availW}%` }}
                        title={`Khả dụng: ${bar.available} ${bar.uom1}`}
                      ></div>
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${resW}%` }}
                        title={`Khóa giữ: ${bar.reserved} ${bar.uom1}`}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500"></span> Khả dụng
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-amber-500"></span> Khóa đơn hàng
              </span>
            </div>
            <span className="font-mono text-slate-600 font-semibold">Quy đổi: Dual UoM Tấn/Kg tự động</span>
          </div>
        </div>
      </div>

      {/* ================= 5. ROW 5: ORDER LIFECYCLE DONUT PIPELINE & FACTORY OEE GAUGES ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* DONUT CHART (5 Cols): 11 Status Lifecycle Pipeline */}
        <div className="lg:col-span-5 bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-200">
                  <PieChart className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Cơ Cấu Vòng Đời 11 Trạng Thái Đơn Hàng (OMS Pipeline)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Phân bổ đơn theo tiến trình khép kín: Nháp ➔ Duyệt ➔ Sản xuất ➔ Xuất xe ➔ POD
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center mt-3">
              {/* Donut SVG (5 cols) */}
              <div className="sm:col-span-5 flex items-center justify-center">
                <div className="relative w-36 h-36">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="14"
                      strokeDasharray="238.7"
                      strokeDashoffset="119.3"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="14"
                      strokeDasharray="238.7"
                      strokeDashoffset="180"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="14"
                      strokeDasharray="238.7"
                      strokeDashoffset="210"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#F43F5E"
                      strokeWidth="14"
                      strokeDasharray="238.7"
                      strokeDashoffset="228"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold font-mono text-slate-900 leading-none">{totalOrders}</span>
                    <span className="text-[10px] text-slate-400 font-semibold mt-0.5">Tổng Đơn</span>
                    <span className="text-[9px] text-emerald-600 font-bold">96% Hợp Lệ</span>
                  </div>
                </div>
              </div>

              {/* Legend List (7 cols) */}
              <div className="sm:col-span-7 grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                {statusPipeline.map((st, i) => (
                  <div key={i} className="flex items-center justify-between p-1 rounded hover:bg-slate-50">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.color }}></span>
                      <span className="text-slate-600 text-[11px] truncate">{st.name}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 text-[11px] ml-1">{st.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Chỉ số Fill-Rate: <strong>98.2%</strong> đơn đủ tồn giao ngay</span>
            <Link href="/orders" className="text-indigo-600 font-bold hover:underline">
              Quản lý OMS &gt;
            </Link>
          </div>
        </div>

        {/* FACTORY OEE & SLA RADIAL GAUGES (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                  <Gauge className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Bộ Tứ Chỉ Số Vận Hành Hiệu Quả (SLA &amp; OEE Shopfloor Benchmarks)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Đo lường thời gian thực theo tiêu chuẩn công nghiệp thế hệ mới (Palantir/Linear Style)
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Radial Arc Gauges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              {/* Gauge 1: OTIF */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">OTIF Giao Hàng</span>
                <div className="relative w-20 h-20 my-1">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3.5"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="3.5"
                      strokeDasharray="97.4, 100"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-sm text-emerald-600">
                    97.4%
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold">Chuẩn &gt; 96%</span>
              </div>

              {/* Gauge 2: OEE Shopfloor */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">OEE Máy Móc CNC</span>
                <div className="relative w-20 h-20 my-1">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3.5"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="3.5"
                      strokeDasharray="86.5, 100"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-sm text-indigo-600">
                    86.5%
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold">Khả dụng: 92%</span>
              </div>

              {/* Gauge 3: Fleet Load Factor */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Lấp Đầy Xe TMS</span>
                <div className="relative w-20 h-20 my-1">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3.5"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="3.5"
                      strokeDasharray="91.8, 100"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-sm text-sky-600">
                    91.8%
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold">Tối ưu tải trọng</span>
              </div>

              {/* Gauge 4: Lead Time Compliance */}
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tuân Thủ SLA 48h</span>
                <div className="relative w-20 h-20 my-1">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3.5"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="3.5"
                      strokeDasharray="94.2, 100"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-sm text-amber-600">
                    94.2%
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold">TB: 31.5 giờ</span>
              </div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Cắt giảm chi phí nhiên liệu nhờ thuật toán OR-Tools VRP: <strong>-18.2%</strong></span>
            <Link href="/reports" className="text-indigo-600 font-bold hover:underline">
              Báo cáo BI Chi Tiết &gt;
            </Link>
          </div>
        </div>
      </div>

      {/* ================= 6. ROW 6: HIGH-DENSITY REAL-TIME OMS TABLE & ACTION HUB ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Real-time Orders Table (8 cols - NỔI KHỐI TRÊN NỀN TRẮNG) */}
        <div className="floating-table-card lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Bảng Dữ Liệu Đơn Hàng Mới Nhất &amp; Tiến Độ Vòng Đời (Realtime Orders)
                </h2>
              </div>
              <Link href="/orders" className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                Xem toàn bộ đơn ({totalOrders}) &gt;
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs table-compact">
                <thead className="bg-slate-50/90 text-slate-500 font-bold border-b border-slate-200/80">
                  <tr>
                    <th className="py-1.5 px-2">MÃ ĐƠN HÀNG</th>
                    <th className="py-1.5 px-2">KHÁCH HÀNG</th>
                    <th className="py-1.5 px-2">TỔNG GIÁ TRỊ</th>
                    <th className="py-1.5 px-2 text-center">TRẠNG THÁI</th>
                    <th className="py-1.5 px-2">THỜI GIAN</th>
                    <th className="py-1.5 px-2 text-right">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats?.recentOrders && stats.recentOrders.length > 0 ? (
                    stats.recentOrders.slice(0, 6).map((order) => {
                      const isProblem = order.status === 'CANCELLED' || order.status === 'DELIVERY_FAILED';
                      return (
                        <tr
                          key={order.id}
                          className={`row-hover-compact transition-colors ${
                            order.status === 'CANCELLED'
                              ? 'row-status-cancelled'
                              : order.status === 'DELIVERY_FAILED'
                              ? 'row-status-failed'
                              : ''
                          }`}
                        >
                          <td className="py-1.5 px-2 font-mono font-bold text-indigo-700">
                            <Link href={`/orders/${order.id}`} className="hover:underline flex items-center gap-1">
                              {order.orderNumber}
                              {isProblem && <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />}
                            </Link>
                          </td>
                          <td className="py-1.5 px-2">
                            <div className="font-semibold text-slate-800 truncate max-w-[190px]">
                              {order.customer?.name || 'Khách Hàng Mới'}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {order.customer?.customerCode || 'KH-NEW'}
                            </div>
                          </td>
                          <td className="py-1.5 px-2 font-mono font-bold text-slate-900 num-tabular">
                            {formatVND(order.totalAmount)}
                          </td>
                          <td className="py-1.5 px-2 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap ${
                                order.status === 'CONFIRMED' || order.status === 'DELIVERED' || order.status === 'COMPLETED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : order.status === 'IN_TRANSIT' || order.status === 'STAGED' || order.status === 'STAGED_FOR_DELIVERY'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : order.status === 'CANCELLED' || order.status === 'DELIVERY_FAILED'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : order.status === 'PENDING_REVIEW' || order.status === 'IN_PRODUCTION'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {order.status === 'DRAFT'
                                ? 'Bản nháp'
                                : order.status === 'PENDING_REVIEW'
                                ? 'Chờ phê duyệt'
                                : order.status === 'CONFIRMED'
                                ? 'Đã xác nhận'
                                : order.status === 'STOCK_CHECKING'
                                ? 'Đang kiểm kho'
                                : order.status === 'RESERVED'
                                ? 'Đã khóa giữ kho'
                                : order.status === 'IN_PRODUCTION'
                                ? 'Đang sản xuất'
                                : order.status === 'PRODUCED'
                                ? 'Đã xong xưởng'
                                : order.status === 'STAGED' || order.status === 'STAGED_FOR_DELIVERY'
                                ? 'Chờ xuất giao'
                                : order.status === 'IN_TRANSIT'
                                ? 'Đang giao hàng'
                                : order.status === 'DELIVERED'
                                ? 'Đã giao hàng'
                                : order.status === 'DELIVERY_FAILED'
                                ? 'Giao thất bại'
                                : order.status === 'COMPLETED'
                                ? 'Hoàn tất đơn'
                                : order.status === 'CANCELLED'
                                ? 'Đã hủy đơn'
                                : 'Đang xử lý'}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-[11px] text-slate-500 font-mono">
                            {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                          </td>
                          <td className="py-1.5 px-2 text-right">
                            <Link
                              href={`/orders/${order.id}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-[11px] font-medium transition"
                            >
                              <Eye className="w-3 h-3" /> Chi tiết
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-400 text-xs">
                        Đang đồng bộ dữ liệu đơn hàng thời gian thực...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Đồng bộ 100% mã Enum với tài liệu Kiến trúc v2.2</span>
            <span className="font-mono text-emerald-600 font-semibold">Tốc độ truy vấn API: &lt; 45ms</span>
          </div>
        </div>

        {/* Quick Operations & Alerts (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-xl p-3 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" /> Thao Tác Nhanh &amp; Phím Tắt Vận Hành
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/orders/create"
                className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200/80 hover:bg-indigo-100/70 transition group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <ArrowRight className="w-3 h-3 text-indigo-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold text-indigo-900 block">AI PO Reader</span>
                  <span className="text-[10px] text-indigo-700">Đọc file PDF bóc đơn</span>
                </div>
              </Link>

              <Link
                href="/inventory"
                className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80 hover:bg-emerald-100/70 transition group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <Boxes className="w-4 h-4 text-emerald-600" />
                  <ArrowRight className="w-3 h-3 text-emerald-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold text-emerald-900 block">Cân Đối Tồn Kho</span>
                  <span className="text-[10px] text-emerald-700">WMS Dual UoM Tấm/Kg</span>
                </div>
              </Link>

              <Link
                href="/orders/split-merge"
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <Layers className="w-4 h-4 text-slate-600" />
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold text-slate-900 block">Tách &amp; Gộp Đơn</span>
                  <span className="text-[10px] text-slate-500">Tối ưu xe tải chuyến</span>
                </div>
              </Link>

              <Link
                href="/inventory/outbound"
                className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200/80 hover:bg-sky-100/70 transition group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <CheckSquare className="w-4 h-4 text-sky-600" />
                  <ArrowRight className="w-3 h-3 text-sky-400 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="mt-2">
                  <span className="text-xs font-bold text-sky-900 block">Pick-list Xuất Kho</span>
                  <span className="text-[10px] text-sky-700">Nhặt hàng theo ô kệ</span>
                </div>
              </Link>
            </div>

            {/* Active Alert Banner */}
            <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Cảnh báo điều độ tự động (Dispatch AI)</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Tuyến Hưng Yên ➔ Hải Phòng có 3 đơn hàng cùng lộ trình (tổng 28.5 tấn). Khuyến nghị gom vào xe container 30T để tiết kiệm <strong>2.800.000 đ</strong> chi phí cước.
              </p>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Hệ sinh thái SAGO Enterprise</span>
            <span className="text-indigo-600 font-bold">Sprint 2 Completed</span>
          </div>
        </div>
      </div>
    </div>
  );
}
