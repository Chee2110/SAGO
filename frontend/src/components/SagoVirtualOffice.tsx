'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  Search,
  Megaphone,
  Monitor,
  Cog,
  Calculator,
  Warehouse,
  Building2,
  ArrowUpRight,
  X,
  TrendingUp,
  Radio,
  PanelRightClose,
  PanelRightOpen,
  Crown,
  Presentation,
  Compass,
  PackageCheck,
  Route,
  Layers,
  FileText,
  Truck,
  Filter,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  CORE_STATION_IMAGES,
  DEPARTMENT_3D_CATALOG,
  type Department3DItem,
} from '../data/department3dCatalog';

const SagoCampus3DScene = dynamic(() => import('./SagoCampus3DScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[680px] bg-gradient-to-b from-white via-[#F4F8FD] to-[#EBF2FA] flex flex-col items-center justify-center gap-3 select-none">
      <div className="w-10 h-10 rounded-full border-3 border-sky-500/30 border-t-sky-500 animate-spin" />
      <span className="text-xs font-semibold tracking-wider text-slate-600">
        Đang tải Sơ Đồ 9 Phòng Ban 3D Thời Gian Thực...
      </span>
    </div>
  ),
});

export type RoomArchetype =
  | 'director'
  | 'meeting'
  | 'planning'
  | 'sales'
  | 'marketing'
  | 'it'
  | 'engineering'
  | 'accounting'
  | 'admin'
  | 'production'
  | 'warehouse'
  | 'goods';

export type SlaStatus = 'green' | 'yellow' | 'red';

export interface OperationalMetric {
  label: string;
  value: number | string;
  unit?: string;
  tone: SlaStatus | 'neutral';
}

export interface OperationalQueueItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: string;
  statusText: string;
  sla: SlaStatus;
  progressPct?: number;
  owner: string;
  updatedAt: string;
  orderCode?: string;
}

export interface OrderStageStep {
  deptId: string;
  deptName: string;
  state: 'completed' | 'current' | 'upcoming';
  shortStatus: string;
  timestamp?: string;
  owner?: string;
  note: string;
}

export interface TrackedOrder {
  id: string;
  code: string;
  customerName: string;
  productSummary: string;
  orderValue: string;
  deadline: string;
  slaStatus: SlaStatus;
  slaLabel: string;
  currentDeptId: string;
  currentDeptName: string;
  progressPct: number;
  stages: OrderStageStep[];
}

export interface DepartmentHotspot {
  id: string;
  name: string;
  archetype: RoomArchetype;
  floor: 1 | 2 | 3 | 4;
  wing: 'left' | 'right';
  accentHex: string;
  badgeColor: string;
  icon: React.ComponentType<{ className?: string }>;
  specialtyDesc: string;
  bubbleText?: string;
  manager: string;
  staffCount: number;
  onlineCount: number;
  kpiLabel: string;
  kpiValue: string;
  currentTasks: string[];
  linkHref: string;
  linkLabel: string;
  // Các trường dữ liệu phục vụ quản lý vận hành trực quan
  slaStatus: SlaStatus;
  slaLabel: string;
  operationalMetrics: OperationalMetric[];
  queueTitle: string;
  queueCategories: string[];
  queueItems: OperationalQueueItem[];
}

export const ARCHETYPE_OPTIONS: Array<{
  value: RoomArchetype;
  label: string;
  specialty: string;
  accentHex: string;
  badgeColor: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'sales',
    label: 'Khu vực Kinh doanh — Quản lý Đơn hàng & SLA',
    specialty: 'Theo dõi đơn hàng đang chạy, cảnh báo đơn có nguy cơ xử lý muộn (Xanh - Vàng - Đỏ)',
    accentHex: '#10B981',
    badgeColor: 'from-emerald-600 to-teal-700',
    icon: TrendingUp,
  },
  {
    value: 'engineering',
    label: 'Phòng Kỹ thuật — Bản vẽ & Định mức BOM',
    specialty: 'Quản lý số lượng bản vẽ chờ duyệt, bản vẽ đang xử lý và bản vẽ quá hạn',
    accentHex: '#1E40AF',
    badgeColor: 'from-blue-700 to-indigo-900',
    icon: Compass,
  },
  {
    value: 'planning',
    label: 'Phòng Kế hoạch — Điều độ & Cấp phát Vật tư',
    specialty: 'Điều độ lệnh sản xuất, kiểm soát định mức vật tư và cảnh báo thiếu hụt nguyên liệu',
    accentHex: '#6366F1',
    badgeColor: 'from-indigo-600 to-violet-700',
    icon: Presentation,
  },
  {
    value: 'production',
    label: 'Khu vực Sản xuất — Lệnh Sản xuất (MES)',
    specialty: 'Theo dõi số lệnh sản xuất đang chạy trên chuyền, tiến độ % và cảnh báo lệnh bị trễ',
    accentHex: '#EA580C',
    badgeColor: 'from-orange-600 to-amber-700',
    icon: Cog,
  },
  {
    value: 'goods',
    label: 'Phòng QC (Quality Control) — Kiểm định chất lượng',
    specialty: 'Báo số lô đang chờ kiểm tra, số lô đạt chuẩn (Pass) và số lô không đạt (Fail)',
    accentHex: '#0D9488',
    badgeColor: 'from-teal-600 to-emerald-700',
    icon: PackageCheck,
  },
  {
    value: 'warehouse',
    label: 'Bộ phận Giao hàng & Kho xuất — Điều vận TMS',
    specialty: 'Hiển thị số đơn chờ giao, số đơn đang giao (chưa hoàn tất) và số đơn đã hoàn thành',
    accentHex: '#D97706',
    badgeColor: 'from-amber-600 to-orange-700',
    icon: Warehouse,
  },
  {
    value: 'director',
    label: 'Ban Giám đốc — Phê duyệt & Xử lý Điểm nghẽn',
    specialty: 'Giám sát SLA toàn chuỗi, phê duyệt khẩn các đơn hàng VIP có nguy cơ trễ hạn',
    accentHex: '#B45309',
    badgeColor: 'from-amber-700 to-yellow-600',
    icon: Crown,
  },
  {
    value: 'accounting',
    label: 'Phòng Kế toán — Đối soát Công nợ & Hóa đơn',
    specialty: 'Xác nhận thanh toán, giải phóng đơn hàng chờ duyệt công nợ và xuất hóa đơn GTGT',
    accentHex: '#2563EB',
    badgeColor: 'from-blue-600 to-sky-700',
    icon: Calculator,
  },
  {
    value: 'meeting',
    label: 'Phòng Họp Điều Độ',
    specialty: 'Họp giao ban điều độ sản xuất liên phòng ban',
    accentHex: '#0284C7',
    badgeColor: 'from-slate-600 to-sky-600',
    icon: Presentation,
  },
  {
    value: 'marketing',
    label: 'Phòng Marketing B2B',
    specialty: 'Phát triển khách hàng doanh nghiệp và dự án mới',
    accentHex: '#F97316',
    badgeColor: 'from-orange-500 to-purple-600',
    icon: Megaphone,
  },
  {
    value: 'it',
    label: 'Phòng IT & Hạ tầng ERP',
    specialty: 'Vận hành hệ thống dữ liệu ERP/MES và AI bóc tách bản vẽ',
    accentHex: '#06B6D4',
    badgeColor: 'from-cyan-500 to-sky-600',
    icon: Monitor,
  },
  {
    value: 'admin',
    label: 'Phòng Hành chính Nhân sự',
    specialty: 'Điều phối nhân lực ca kíp nhà máy và hành chính',
    accentHex: '#38BDF8',
    badgeColor: 'from-sky-400 to-amber-500',
    icon: Building2,
  },
];

// ============================================================================
// DANH SÁCH ĐƠN HÀNG ĐANG CHẠY ĐỂ TRUY VẾT ĐƯỜNG ĐI QUA CÁC PHÒNG BAN
// ============================================================================
export const LIVE_ORDERS: TrackedOrder[] = [
  {
    id: 'ord-409',
    code: '#SO-2026-409',
    customerName: 'Tập đoàn Thép Vinasteel',
    productSummary: 'Kết cấu khung dầm thép nhà xưởng 42 tấn',
    orderValue: '3.85 tỷ',
    deadline: '04/11/2026 (Trễ 6 giờ)',
    slaStatus: 'red',
    slaLabel: 'Đang trễ tại Sản xuất (6h)',
    currentDeptId: 'production',
    currentDeptName: 'Khu vực Sản xuất',
    progressPct: 68,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã chốt đơn (28/10)',
        timestamp: '28/10 09:30',
        owner: 'Đặng Minh Quân',
        note: 'Đã ký hợp đồng B2B và xác nhận tạm ứng 30%.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã duyệt BV #BV-409',
        timestamp: '29/10 16:15',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Hoàn tất bản vẽ gia công CNC và bóc tách định mức BOM 42 tấn.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã cấp đủ vật tư',
        timestamp: '30/10 11:00',
        owner: 'Lê Hoàng Nam',
        note: 'Đã phát hành Lệnh SX #LSX-089 và xuất kho đủ thép tấm SS400.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'current',
        shortStatus: '🔴 Lệnh #LSX-089 trễ 6h',
        timestamp: 'Đang chạy (72%)',
        owner: 'Hoàng Văn E',
        note: 'Đang kẹt tại tổ Hàn kết cấu số 2 do chờ bảo trì biến tần. Đã huy động ca đêm bù tiến độ.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'upcoming',
        shortStatus: 'Chờ kiểm siêu âm mối hàn',
        note: 'Dự kiến tiếp nhận lô bán thành phẩm lúc 18:00 hôm nay.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Chờ xuất kho (2 xe đầu kéo)',
        note: 'Đã đặt lịch xe 29H-884.12 chờ bốc hàng.',
      },
    ],
  },
  {
    id: 'ord-412',
    code: '#SO-2026-412',
    customerName: 'Tổ hợp Hòa Phát Tower',
    productSummary: 'Hệ mặt dựng nhôm kính & Lam chắn nắng',
    orderValue: '2.10 tỷ',
    deadline: '04/11/2026 (Cảnh báo QC)',
    slaStatus: 'red',
    slaLabel: 'Lô #QC-204 Không đạt',
    currentDeptId: 'goods',
    currentDeptName: 'Phòng QC (Kiểm định)',
    progressPct: 82,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã chốt đơn (25/10)',
        timestamp: '25/10 14:00',
        owner: 'Trần Thị B',
        note: 'Đơn hàng ưu tiên giao theo tiến độ lắp dựng tầng 12.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã duyệt BV #BV-412',
        timestamp: '26/10 17:20',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Bản vẽ shop-drawing đã được Tư vấn giám sát phê duyệt.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã cấp vật tư nhôm & kính',
        timestamp: '27/10 10:30',
        owner: 'Lê Hoàng Nam',
        note: 'Cấp phát đủ phôi nhôm hệ 6063-T5 và phụ kiện đồng bộ.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'completed',
        shortStatus: 'Hoàn tất Lệnh #LSX-092',
        timestamp: '02/11 19:00',
        owner: 'Hoàng Văn E',
        note: 'Đã hoàn thành cắt phay CNC và sơn tĩnh điện 120 khung mặt dựng.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'current',
        shortStatus: '🔴 1 Lô Không đạt (#QC-204)',
        timestamp: 'Đang giữ xử lý lỗi',
        owner: 'Lê Minh Đức',
        note: 'Phát hiện 8 khung thuộc Lô #QC-204 xước bề mặt sơn & lệch dung sai 1.8mm. Đã lập phiếu NCR yêu cầu xưởng sơn lại.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Tạm hoãn chờ đạt kiểm định',
        note: 'Sẵn sàng xuất trước 112 khung đạt chuẩn nếu khách đồng ý giao làm 2 đợt.',
      },
    ],
  },
  {
    id: 'ord-415',
    code: '#SO-2026-415',
    customerName: 'Logistics Bắc Ninh Hub',
    productSummary: 'Hệ thống kệ tải trọng nặng Selective Racking',
    orderValue: '1.65 tỷ',
    deadline: '06/11/2026 (Nguy cơ muộn)',
    slaStatus: 'yellow',
    slaLabel: 'Nguy cơ trễ duyệt Bản vẽ',
    currentDeptId: 'engineering',
    currentDeptName: 'Phòng Kỹ thuật',
    progressPct: 28,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã bàn giao hồ sơ (01/11)',
        timestamp: '01/11 08:45',
        owner: 'Đặng Minh Quân',
        note: 'Khách yêu cầu điều chỉnh chiều cao tầng kệ từ 4.2m lên 4.5m.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'current',
        shortStatus: '🟡 Chờ duyệt BV #BV-415',
        timestamp: 'Còn 4h tới hạn SLA',
        owner: 'KS. Nguyễn Văn Tùng',
        note: 'Đang tính toán lại tải trọng chân trụ Omega và chờ Trưởng phòng Kỹ thuật ký duyệt bản vẽ.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'upcoming',
        shortStatus: 'Chờ BOM từ Kỹ thuật',
        note: 'Đã giữ chỗ 25 tấn thép cuộn cán nguội trong kho.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'upcoming',
        shortStatus: 'Chưa mở lệnh SX',
        note: 'Dự kiến chạy trên chuyền cán định hình số 1.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'upcoming',
        shortStatus: 'Chờ kiểm tải trọng',
        note: 'Kiểm tra độ võng beam kệ theo tiêu chuẩn FEM.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Chờ lịch xuất kho',
        note: 'Giao tại KCN Yên Phong, Bắc Ninh.',
      },
    ],
  },
  {
    id: 'ord-418',
    code: '#SO-2026-418',
    customerName: 'Khu công nghiệp VSIP Hải Phòng',
    productSummary: '150 bộ Cửa thép chống cháy EI90 & Phụ kiện',
    orderValue: '1.28 tỷ',
    deadline: '05/11/2026 (Nguy cơ muộn)',
    slaStatus: 'yellow',
    slaLabel: 'Nguy cơ trễ chuyền Sơn (3h)',
    currentDeptId: 'production',
    currentDeptName: 'Khu vực Sản xuất',
    progressPct: 60,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã chốt đơn (29/10)',
        timestamp: '29/10 10:15',
        owner: 'Trần Thị B',
        note: 'Hợp đồng cung cấp cửa chống cháy đạt kiểm định PCCC.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã duyệt BV #BV-418',
        timestamp: '30/10 14:00',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Đã phát hành bản vẽ đột dập CNC cho 150 bộ cửa.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã cấp vật tư chống cháy',
        timestamp: '31/10 09:00',
        owner: 'Lê Hoàng Nam',
        note: 'Đã cấp đủ tấm Magie Oxit chống cháy và thép mạ điện.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'current',
        shortStatus: '🟡 Lệnh #LSX-095 (Đạt 60%)',
        timestamp: 'Nguy cơ muộn 3h',
        owner: 'Hoàng Văn E',
        note: 'Đã gấp chấn xong 150 cánh, đang xếp hàng vào buồng sơn tĩnh điện.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'upcoming',
        shortStatus: 'Chờ đo độ dày màng sơn',
        note: 'Kiểm tra độ kín khít gioăng trương nở chống khói.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Chờ đóng pallet xuất',
        note: 'Dự kiến giao 3 chuyến xe tải 8 tấn.',
      },
    ],
  },
  {
    id: 'ord-420',
    code: '#SO-2026-420',
    customerName: 'Tổng thầu Coteccons',
    productSummary: 'Hệ thống ống gió chống cháy & Tủ điện MSB',
    orderValue: '980 triệu',
    deadline: '07/11/2026 (Nguy cơ thiếu VT)',
    slaStatus: 'yellow',
    slaLabel: 'Chờ nhập bổ sung tôn Z275',
    currentDeptId: 'planning',
    currentDeptName: 'Phòng Kế hoạch',
    progressPct: 42,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã chốt đơn (31/10)',
        timestamp: '31/10 15:20',
        owner: 'Đặng Minh Quân',
        note: 'Đơn hàng gấp phục vụ nghiệm thu PCCC tầng hầm B2.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã duyệt BV #BV-420',
        timestamp: '01/11 16:40',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Hoàn thành bóc tách khối lượng 1,200m2 ống gió.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'current',
        shortStatus: '🟡 Đang chờ 4 tấn tôn Z275',
        timestamp: 'Xe NCC đang về kho',
        owner: 'Lê Hoàng Nam',
        note: 'Kho hiện có 8/12 tấn tôn mạ kẽm Z275. Đã giục nhà cung cấp giao 4 tấn còn lại trước 15:00.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'upcoming',
        shortStatus: 'Chờ nhận phôi chạy chuyền tự động',
        note: 'Máy chạy ống gió tự động Auto-Line 5 đã sẵn sàng.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'upcoming',
        shortStatus: 'Chờ thử kín ống gió',
        note: 'Kiểm tra độ kín áp suất theo tiêu chuẩn SMACNA.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Chờ xuất kho',
        note: 'Giao trực tiếp xuống công trường Quận 1.',
      },
    ],
  },
  {
    id: 'ord-402',
    code: '#SO-2026-402',
    customerName: 'Ban QLDA Nhà ga T3',
    productSummary: 'Dàn không gian mái vòm thép ống tổ hợp',
    orderValue: '4.50 tỷ',
    deadline: '03/11/2026 (Đúng tiến độ)',
    slaStatus: 'green',
    slaLabel: 'Đang giao hàng (85% quãng đường)',
    currentDeptId: 'warehouse',
    currentDeptName: 'Bộ phận Giao hàng',
    progressPct: 95,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (20/10)',
        timestamp: '20/10 09:00',
        owner: 'Trần Thị B',
        note: 'Hợp đồng trọng điểm Quý 4.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (22/10)',
        timestamp: '22/10 17:00',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Bản vẽ 3D Tekla chuẩn xác 100%.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (23/10)',
        timestamp: '23/10 14:00',
        owner: 'Lê Hoàng Nam',
        note: 'Cấp phát đầy đủ vật tư đúng lịch.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (31/10)',
        timestamp: '31/10 20:00',
        owner: 'Hoàng Văn E',
        note: 'Gia công vượt tiến độ 4 giờ trên dây chuyền CNC.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'completed',
        shortStatus: '100% Đạt kiểm định (02/11)',
        timestamp: '02/11 11:30',
        owner: 'Lê Minh Đức',
        note: 'Đã dán tem QA Pass toàn bộ 18 kiện dầm mái.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'current',
        shortStatus: '🟢 Đang giao trên đường (Xe 51D-639.20)',
        timestamp: 'Dự kiến hạ tải 15:30',
        owner: 'Đặng Quốc Khánh',
        note: 'Đoàn 2 xe rơ-moóc đang di chuyển cách công trường 12km, chưa hoàn tất ký biên bản e-POD.',
      },
    ],
  },
  {
    id: 'ord-405',
    code: '#SO-2026-405',
    customerName: 'Khu Công Nghệ Cao Hòa Lạc',
    productSummary: 'Module phòng sạch & Panel cách nhiệt PU',
    orderValue: '2.90 tỷ',
    deadline: '05/11/2026 (Đúng tiến độ)',
    slaStatus: 'green',
    slaLabel: 'Đang kiểm định lô cuối tại QC',
    currentDeptId: 'goods',
    currentDeptName: 'Phòng QC (Kiểm định)',
    progressPct: 86,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (24/10)',
        timestamp: '24/10 11:00',
        owner: 'Đặng Minh Quân',
        note: 'Đã xác nhận đầy đủ thông số phòng sạch Class 1000.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (26/10)',
        timestamp: '26/10 15:30',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Đã duyệt bản vẽ module lắp ghép.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (27/10)',
        timestamp: '27/10 09:30',
        owner: 'Lê Hoàng Nam',
        note: 'Cấp đủ hóa chất PU và tôn kháng khuẩn.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'completed',
        shortStatus: 'Đã hoàn thành (02/11)',
        timestamp: '02/11 21:00',
        owner: 'Hoàng Văn E',
        note: 'Hoàn tất 100% Lệnh #LSX-090 đúng hạn.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'current',
        shortStatus: '🟢 Đang kiểm lô cuối #QC-209',
        timestamp: 'Đạt 4/5 lô',
        owner: 'Lê Minh Đức',
        note: '4 lô đầu đã đạt chuẩn cách nhiệt. Đang kiểm tra độ phẳng bề mặt lô cuối cùng #QC-209.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'upcoming',
        shortStatus: 'Chờ giao sáng mai (04/11)',
        note: 'Đã bố trí sẵn đội xe tải thùng kín.',
      },
    ],
  },
  {
    id: 'ord-398',
    code: '#SO-2026-398',
    customerName: 'Nhà máy Điện tử Samsung SEVT',
    productSummary: 'Sàn thao tác thép Grating mạ kẽm nhúng nóng',
    orderValue: '3.10 tỷ',
    deadline: '02/11/2026 (Đã hoàn tất)',
    slaStatus: 'green',
    slaLabel: 'Đã giao hàng hoàn thành 100%',
    currentDeptId: 'warehouse',
    currentDeptName: 'Bộ phận Giao hàng',
    progressPct: 100,
    stages: [
      {
        deptId: 'sales',
        deptName: 'Kinh doanh',
        state: 'completed',
        shortStatus: 'Đã hoàn thành',
        timestamp: '18/10',
        owner: 'Trần Thị B',
        note: 'Hoàn tất hợp đồng.',
      },
      {
        deptId: 'engineering',
        deptName: 'Kỹ thuật',
        state: 'completed',
        shortStatus: 'Đã hoàn thành',
        timestamp: '20/10',
        owner: 'KS. Trần Quốc Bảo',
        note: 'Hoàn tất bản vẽ.',
      },
      {
        deptId: 'planning',
        deptName: 'Kế hoạch',
        state: 'completed',
        shortStatus: 'Đã hoàn thành',
        timestamp: '21/10',
        owner: 'Lê Hoàng Nam',
        note: 'Hoàn tất cấp vật tư.',
      },
      {
        deptId: 'production',
        deptName: 'Sản xuất',
        state: 'completed',
        shortStatus: 'Đã hoàn thành',
        timestamp: '29/10',
        owner: 'Hoàng Văn E',
        note: 'Hoàn tất sản xuất & mạ kẽm.',
      },
      {
        deptId: 'goods',
        deptName: 'Phòng QC',
        state: 'completed',
        shortStatus: '100% Đạt kiểm định',
        timestamp: '31/10',
        owner: 'Lê Minh Đức',
        note: 'Đạt độ dày lớp mạ kẽm > 75 micron.',
      },
      {
        deptId: 'warehouse',
        deptName: 'Giao hàng',
        state: 'completed',
        shortStatus: '🟢 Đã giao hoàn tất',
        timestamp: '02/11 16:20',
        owner: 'Đặng Quốc Khánh',
        note: 'Đã bàn giao đủ 320 tấm sàn Grating và ký nhận biên bản điện tử.',
      },
    ],
  },
];

// ============================================================================
// DỮ LIỆU VẬN HÀNH TỪNG PHÒNG BAN (ĐÚNG THEO GỢI Ý CỦA CÔ GIÁO)
// ============================================================================
export const DEPARTMENTS: DepartmentHotspot[] = [
  // ==================== 1. KHU VỰC KINH DOANH ====================
  {
    id: 'sales',
    name: 'Khu vực Kinh doanh',
    archetype: 'sales',
    floor: 3,
    wing: 'left',
    accentHex: '#10B981',
    badgeColor: 'from-emerald-600 to-teal-700',
    icon: TrendingUp,
    specialtyDesc:
      'Quản lý danh sách đơn hàng đang chạy và cảnh báo sớm các đơn hàng có nguy cơ xử lý muộn theo vạch màu Xanh - Vàng - Đỏ.',
    bubbleText: '18 đơn đang chạy · 4 nguy cơ muộn · 2 đang trễ',
    manager: 'Trần Thị B & Đặng Minh Quân',
    staffCount: 45,
    onlineCount: 42,
    kpiLabel: 'Tình trạng SLA Đơn hàng',
    kpiValue: '18 Đang chạy · 4 Nguy cơ (Vàng) · 2 Trễ (Đỏ)',
    currentTasks: [
      'Theo dõi sát 2 đơn hàng đang bị cảnh báo Đỏ (#SO-2026-409 tại Sản xuất & #SO-2026-412 tại QC)',
      'Đôn đốc Phòng Kỹ thuật duyệt gấp bản vẽ #BV-415 cho đơn Logistics Bắc Ninh (còn 4h)',
      'Thông báo lịch giao hàng chiều nay cho Ban QLDA Nhà ga T3 (#SO-2026-402)',
    ],
    linkHref: '/orders',
    linkLabel: 'Mở Quản lý Đơn hàng (OMS)',
    slaStatus: 'yellow',
    slaLabel: '4 Nguy cơ · 2 Trễ',
    operationalMetrics: [
      { label: 'Đơn đang chạy', value: 18, unit: 'đơn', tone: 'green' },
      { label: 'Nguy cơ xử lý muộn', value: 4, unit: 'đơn', tone: 'yellow' },
      { label: 'Đang bị trễ hạn', value: 2, unit: 'đơn', tone: 'red' },
    ],
    queueTitle: 'Danh sách Đơn hàng đang chạy (Báo theo Line Xanh - Vàng - Đỏ)',
    queueCategories: ['Tất cả', 'Đang trễ (Đỏ)', 'Nguy cơ muộn (Vàng)', 'Đúng hạn (Xanh)'],
    queueItems: [
      {
        id: 'sq-1',
        code: '#SO-2026-409',
        title: 'Kết cấu thép Nhà xưởng Vinasteel (3.85 tỷ)',
        subtitle: 'Đang ở: Khu vực Sản xuất (Lệnh #LSX-089 đạt 72%) · Hạn: 04/11',
        category: 'Đang trễ (Đỏ)',
        statusText: 'Đang trễ 6 giờ',
        sla: 'red',
        progressPct: 68,
        owner: 'Đặng Minh Quân',
        updatedAt: '5 phút trước',
        orderCode: '#SO-2026-409',
      },
      {
        id: 'sq-2',
        code: '#SO-2026-412',
        title: 'Hệ mặt dựng nhôm kính Hòa Phát Tower (2.10 tỷ)',
        subtitle: 'Đang ở: Phòng QC (Vướng 1 lô #QC-204 không đạt) · Hạn: 04/11',
        category: 'Đang trễ (Đỏ)',
        statusText: 'Cảnh báo lỗi QC',
        sla: 'red',
        progressPct: 82,
        owner: 'Trần Thị B',
        updatedAt: '12 phút trước',
        orderCode: '#SO-2026-412',
      },
      {
        id: 'sq-3',
        code: '#SO-2026-415',
        title: 'Hệ thống kệ tải trọng nặng Bắc Ninh Hub (1.65 tỷ)',
        subtitle: 'Đang ở: Phòng Kỹ thuật (Chờ duyệt bản vẽ #BV-415) · Hạn: 06/11',
        category: 'Nguy cơ muộn (Vàng)',
        statusText: 'Nguy cơ muộn (4h)',
        sla: 'yellow',
        progressPct: 28,
        owner: 'Đặng Minh Quân',
        updatedAt: '18 phút trước',
        orderCode: '#SO-2026-415',
      },
      {
        id: 'sq-4',
        code: '#SO-2026-418',
        title: '150 bộ Cửa chống cháy EI90 VSIP (1.28 tỷ)',
        subtitle: 'Đang ở: Khu vực Sản xuất (Chờ buồng sơn tĩnh điện) · Hạn: 05/11',
        category: 'Nguy cơ muộn (Vàng)',
        statusText: 'Nguy cơ trễ 3 giờ',
        sla: 'yellow',
        progressPct: 60,
        owner: 'Trần Thị B',
        updatedAt: '25 phút trước',
        orderCode: '#SO-2026-418',
      },
      {
        id: 'sq-5',
        code: '#SO-2026-420',
        title: 'Hệ thống ống gió & Tủ điện Coteccons (980 triệu)',
        subtitle: 'Đang ở: Phòng Kế hoạch (Chờ nhập bổ sung 4 tấn tôn) · Hạn: 07/11',
        category: 'Nguy cơ muộn (Vàng)',
        statusText: 'Chờ đủ vật tư',
        sla: 'yellow',
        progressPct: 42,
        owner: 'Đặng Minh Quân',
        updatedAt: '30 phút trước',
        orderCode: '#SO-2026-420',
      },
      {
        id: 'sq-6',
        code: '#SO-2026-402',
        title: 'Dàn không gian mái vòm Nhà ga T3 (4.50 tỷ)',
        subtitle: 'Đang ở: Bộ phận Giao hàng (Đang vận chuyển trên đường) · Hạn: 03/11',
        category: 'Đúng hạn (Xanh)',
        statusText: 'Đúng tiến độ (95%)',
        sla: 'green',
        progressPct: 95,
        owner: 'Trần Thị B',
        updatedAt: '10 phút trước',
        orderCode: '#SO-2026-402',
      },
      {
        id: 'sq-7',
        code: '#SO-2026-405',
        title: 'Module phòng sạch Khu CNC Hòa Lạc (2.90 tỷ)',
        subtitle: 'Đang ở: Phòng QC (Đang kiểm lô cuối #QC-209) · Hạn: 05/11',
        category: 'Đúng hạn (Xanh)',
        statusText: 'Đúng tiến độ (86%)',
        sla: 'green',
        progressPct: 86,
        owner: 'Đặng Minh Quân',
        updatedAt: '20 phút trước',
        orderCode: '#SO-2026-405',
      },
    ],
  },

  // ==================== 2. PHÒNG KỸ THUẬT ====================
  {
    id: 'engineering',
    name: 'Phòng Kỹ thuật',
    archetype: 'engineering',
    floor: 2,
    wing: 'left',
    accentHex: '#1E40AF',
    badgeColor: 'from-blue-700 to-indigo-900',
    icon: Compass,
    specialtyDesc:
      'Hiển thị trực tiếp số lượng bản vẽ đang chờ duyệt, số lượng bản vẽ đang xử lý bóc tách BOM và các bản vẽ có nguy cơ trễ hạn.',
    bubbleText: '5 bản vẽ chờ duyệt · 8 bản vẽ đang xử lý',
    manager: 'KS. Trần Quốc Bảo',
    staffCount: 32,
    onlineCount: 31,
    kpiLabel: 'Hàng đợi Bản vẽ & BOM',
    kpiValue: '5 Chờ duyệt · 8 Đang xử lý · 1 Quá hạn',
    currentTasks: [
      'Duyệt gấp Bản vẽ kết cấu kệ tải trọng nặng #BV-415 (Đơn #SO-2026-415 sắp chạm mốc trễ)',
      'Chỉnh sửa lại dung sai lỗ bulông trên bản vẽ #BV-419 theo phản hồi từ xưởng CNC',
      'Đang bóc tách định mức vật tư BOM cho 8 bản vẽ đơn hàng mới trong tuần',
    ],
    linkHref: '/drawings',
    linkLabel: 'Mở Quản lý Bản vẽ & BOM',
    slaStatus: 'yellow',
    slaLabel: '5 Bản vẽ chờ duyệt',
    operationalMetrics: [
      { label: 'Bản vẽ chờ duyệt', value: 5, unit: 'bản vẽ', tone: 'yellow' },
      { label: 'Bản vẽ đang xử lý', value: 8, unit: 'bản vẽ', tone: 'green' },
      { label: 'Quá hạn / Trả lại sửa', value: 1, unit: 'bản vẽ', tone: 'red' },
    ],
    queueTitle: 'Danh sách Bản vẽ Chờ duyệt & Đang xử lý tại Phòng Kỹ thuật',
    queueCategories: ['Tất cả', 'Chờ duyệt', 'Đang xử lý', 'Cần sửa gấp'],
    queueItems: [
      {
        id: 'eq-1',
        code: '#BV-2026-419',
        title: 'Bản vẽ chi tiết mặt bích dầm cầu trục 30T',
        subtitle: 'Cần điều chỉnh lại dung sai lỗ đột CNC (Trễ 3 giờ so với lịch phát hành)',
        category: 'Cần sửa gấp',
        statusText: 'Quá hạn 3h (Cần sửa)',
        sla: 'red',
        progressPct: 80,
        owner: 'KS. Trần Quốc Bảo',
        updatedAt: '8 phút trước',
      },
      {
        id: 'eq-2',
        code: '#BV-2026-415',
        title: 'Bản vẽ kệ Selective Racking — Đơn #SO-2026-415',
        subtitle: 'Đã vẽ xong 100%, đang chờ Trưởng phòng ký duyệt xuất BOM xuống Kế hoạch',
        category: 'Chờ duyệt',
        statusText: 'Chờ duyệt (Còn 4h)',
        sla: 'yellow',
        progressPct: 95,
        owner: 'KS. Nguyễn Văn Tùng',
        updatedAt: '15 phút trước',
        orderCode: '#SO-2026-415',
      },
      {
        id: 'eq-3',
        code: '#BV-2026-422',
        title: 'Bản vẽ kết cấu mái che sảnh Khu đô thị EcoPark',
        subtitle: 'Chờ phê duyệt định mức vật tư thép ống mạ kẽm & phụ kiện liên kết',
        category: 'Chờ duyệt',
        statusText: 'Chờ duyệt BOM',
        sla: 'yellow',
        progressPct: 90,
        owner: 'KS. Lê Quang Hải',
        updatedAt: '25 phút trước',
      },
      {
        id: 'eq-4',
        code: '#BV-2026-424',
        title: 'Bản vẽ Shop-Drawing Vách kính mặt dựng Tòa nhà FPT',
        subtitle: 'Chờ đối chiếu kích thước thực tế tại công trường trước khi chốt duyệt',
        category: 'Chờ duyệt',
        statusText: 'Chờ duyệt kỹ thuật',
        sla: 'yellow',
        progressPct: 88,
        owner: 'KS. Phạm Minh Tuấn',
        updatedAt: '40 phút trước',
      },
      {
        id: 'eq-5',
        code: '#BV-2026-425',
        title: 'Bản vẽ Тủ điện phân phối trung thế & Thang máng cáp',
        subtitle: 'Đang bóc tách danh mục linh kiện & sơ đồ trải tôn cắt Laser (Đạt 65%)',
        category: 'Đang xử lý',
        statusText: 'Đang xử lý (65%)',
        sla: 'green',
        progressPct: 65,
        owner: 'KS. Hoàng Anh Đức',
        updatedAt: '35 phút trước',
      },
      {
        id: 'eq-6',
        code: '#BV-2026-428',
        title: 'Bản vẽ Cầu thang thoát hiểm ngoài trời Nhà máy Canon',
        subtitle: 'Đang dựng mô hình 3D Tekla Structures và xuất file NC cho máy CNC (Đạt 50%)',
        category: 'Đang xử lý',
        statusText: 'Đang xử lý (50%)',
        sla: 'green',
        progressPct: 50,
        owner: 'KS. Nguyễn Văn Tùng',
        updatedAt: '50 phút trước',
      },
    ],
  },

  // ==================== 3. PHÒNG KẾ HOẠCH & VẬT TƯ ====================
  {
    id: 'planning',
    name: 'Phòng Kế hoạch',
    archetype: 'planning',
    floor: 3,
    wing: 'left',
    accentHex: '#6366F1',
    badgeColor: 'from-indigo-600 to-violet-700',
    icon: Presentation,
    specialtyDesc:
      'Điều độ lịch sản xuất, kiểm tra tồn kho nguyên vật liệu theo BOM và phát hành lệnh cấp phát vật tư xuống xưởng.',
    bubbleText: '4 lệnh chờ cấp VT · 2 đơn chờ nhập bổ sung NVL',
    manager: 'Lê Hoàng Nam',
    staffCount: 18,
    onlineCount: 17,
    kpiLabel: 'Điều độ & Vật tư sản xuất',
    kpiValue: '4 Chờ cấp VT · 12 Đủ NVL · 2 Thiếu NVL',
    currentTasks: [
      'Đôn đốc xe giao 4 tấn tôn mạ kẽm Z275 cho đơn hàng Coteccons (#SO-2026-420)',
      'Phát hành phiếu xuất kho vật tư cho 4 lệnh sản xuất ca chiều',
      'Cân đối tải trọng máy cắt Laser và điều lịch chạy bù cho đơn #SO-2026-409',
    ],
    linkHref: '/manufacturing',
    linkLabel: 'Mở Kế hoạch & Điều độ',
    slaStatus: 'yellow',
    slaLabel: '2 Đơn thiếu vật tư',
    operationalMetrics: [
      { label: 'Chờ cấp vật tư', value: 4, unit: 'lệnh', tone: 'yellow' },
      { label: 'Đã đủ định mức NVL', value: 12, unit: 'lệnh', tone: 'green' },
      { label: 'Thiếu vật tư / Chờ nhập', value: 2, unit: 'đơn', tone: 'red' },
    ],
    queueTitle: 'Danh sách Điều độ Lệnh & Tình trạng Cấp phát Nguyên vật liệu',
    queueCategories: ['Tất cả', 'Thiếu vật tư', 'Chờ cấp phát', 'Đã cấp đủ'],
    queueItems: [
      {
        id: 'pq-1',
        code: '#KH-2026-420',
        title: 'Cấp vật tư tôn Z275 — Đơn Coteccons (#SO-2026-420)',
        subtitle: 'Hiện có 8/12 tấn trong kho · Đang chờ xe NCC giao thêm 4 tấn lúc 15:00',
        category: 'Thiếu vật tư',
        statusText: 'Thiếu 4 tấn tôn',
        sla: 'yellow',
        progressPct: 67,
        owner: 'Lê Hoàng Nam',
        updatedAt: '10 phút trước',
        orderCode: '#SO-2026-420',
      },
      {
        id: 'pq-2',
        code: '#KH-2026-423',
        title: 'Vật tư Sơn chống cháy KCC — Đơn Nhà máy Dược',
        subtitle: 'Thiếu 18 thùng sơn lót Epoxy do chậm thông quan lô nhập khẩu',
        category: 'Thiếu vật tư',
        statusText: 'Chậm nhập NVL',
        sla: 'red',
        progressPct: 40,
        owner: 'Nguyễn Thị Lan',
        updatedAt: '22 phút trước',
      },
      {
        id: 'pq-3',
        code: '#KH-2026-418',
        title: 'Phát hành lệnh & Cấp vật tư Cửa chống cháy (#SO-2026-418)',
        subtitle: 'Đã xuất đủ 100% thép tấm và lõi chống cháy sang Khu vực Sản xuất',
        category: 'Đã cấp đủ',
        statusText: 'Đã cấp đủ 100%',
        sla: 'green',
        progressPct: 100,
        owner: 'Lê Hoàng Nam',
        updatedAt: '1 giờ trước',
        orderCode: '#SO-2026-418',
      },
    ],
  },

  // ==================== 4. KHU VỰC SẢN XUẤT ====================
  {
    id: 'production',
    name: 'Khu vực Sản xuất',
    archetype: 'production',
    floor: 1,
    wing: 'left',
    accentHex: '#EA580C',
    badgeColor: 'from-orange-600 to-amber-700',
    icon: Cog,
    specialtyDesc:
      'Theo dõi trực tiếp đang chạy bao nhiêu lệnh sản xuất (Work Orders), tiến độ hoàn thành từng chuyền và cảnh báo ngay lệnh nào đang bị trễ.',
    bubbleText: '9 lệnh đang chạy · 2 sắp trễ · 1 lệnh đang trễ',
    manager: 'Hoàng Văn E',
    staffCount: 86,
    onlineCount: 84,
    kpiLabel: 'Tiến độ Lệnh Sản xuất (MES)',
    kpiValue: '9 Lệnh đang chạy · 2 Nguy cơ · 1 Đang trễ',
    currentTasks: [
      'Tập trung xử lý Lệnh #LSX-089 (Đơn #SO-2026-409) đang bị trễ 6 giờ tại tổ Hàn kết cấu',
      'Tăng tốc buồng sơn tĩnh điện cho Lệnh #LSX-095 (Đơn #SO-2026-418) tránh trễ hạn ngày mai',
      'Gia công lại 8 khung nhôm thuộc Lô #QC-204 do Phòng QC trả về',
    ],
    linkHref: '/manufacturing',
    linkLabel: 'Mở Điều hành Sản xuất MES',
    slaStatus: 'red',
    slaLabel: '1 Lệnh trễ · 2 Nguy cơ',
    operationalMetrics: [
      { label: 'Lệnh đang chạy', value: 9, unit: 'lệnh', tone: 'green' },
      { label: 'Nguy cơ trễ chuyền', value: 2, unit: 'lệnh', tone: 'yellow' },
      { label: 'Lệnh đang bị trễ', value: 1, unit: 'lệnh', tone: 'red' },
    ],
    queueTitle: 'Danh sách Lệnh Sản Xuất (Work Orders) đang chạy dưới Xưởng',
    queueCategories: ['Tất cả', 'Đang bị trễ (Đỏ)', 'Nguy cơ trễ (Vàng)', 'Đúng tiến độ (Xanh)'],
    queueItems: [
      {
        id: 'pr-1',
        code: '#LSX-2026-089',
        title: 'Gia công Kết cấu thép Vinasteel (Đơn #SO-2026-409)',
        subtitle: 'Tổ Hàn Robot số 2 · Đã xong 30/42 tấn · Chậm 6 giờ do dừng bảo trì máy hàn',
        category: 'Đang bị trễ (Đỏ)',
        statusText: 'Trễ 6 giờ (Đạt 72%)',
        sla: 'red',
        progressPct: 72,
        owner: 'Quản đốc Hoàng Văn E',
        updatedAt: 'Vừa cập nhật',
        orderCode: '#SO-2026-409',
      },
      {
        id: 'pr-2',
        code: '#LSX-2026-095',
        title: 'Đột dập & Sơn 150 bộ Cửa chống cháy (#SO-2026-418)',
        subtitle: 'Chuyền Sơn tĩnh điện · Đã xong 90/150 bộ · Nguy cơ trễ 3 giờ nếu không tăng ca',
        category: 'Nguy cơ trễ (Vàng)',
        statusText: 'Nguy cơ trễ (60%)',
        sla: 'yellow',
        progressPct: 60,
        owner: 'Tổ trưởng Nguyễn Văn Hùng',
        updatedAt: '12 phút trước',
        orderCode: '#SO-2026-418',
      },
      {
        id: 'pr-3',
        code: '#LSX-2026-092R',
        title: 'Làm lại (Rework) 8 khung nhôm lỗi từ Phòng QC (#SO-2026-412)',
        subtitle: 'Tổ Cắt phay CNC & Sơn · Xử lý ưu tiên để kịp ghép lô xuất kho chiều nay',
        category: 'Nguy cơ trễ (Vàng)',
        statusText: 'Đang sửa lỗi QC (50%)',
        sla: 'yellow',
        progressPct: 50,
        owner: 'Tổ trưởng Lê Văn Tám',
        updatedAt: '18 phút trước',
        orderCode: '#SO-2026-412',
      },
      {
        id: 'pr-4',
        code: '#LSX-2026-096',
        title: 'Cắt Laser & Chấn Vỏ tủ điện công nghiệp (40 tủ)',
        subtitle: 'Tổ Máy Laser Fiber #1 · Đạt 34/40 tủ · Vượt tiến độ kế hoạch 2 giờ',
        category: 'Đúng tiến độ (Xanh)',
        statusText: 'Đúng tiến độ (85%)',
        sla: 'green',
        progressPct: 85,
        owner: 'Tổ trưởng Phạm Quốc Khánh',
        updatedAt: '25 phút trước',
      },
      {
        id: 'pr-5',
        code: '#LSX-2026-097',
        title: 'Gia công ống gió chống cháy EI60 (Lô 1)',
        subtitle: 'Dây chuyền Auto-Line 5 · Đang chạy ổn định OEE 94.5%',
        category: 'Đúng tiến độ (Xanh)',
        statusText: 'Đúng tiến độ (78%)',
        sla: 'green',
        progressPct: 78,
        owner: 'Quản đốc Hoàng Văn E',
        updatedAt: '30 phút trước',
      },
    ],
  },

  // ==================== 5. PHÒNG QC (QUALITY CONTROL) ====================
  {
    id: 'goods',
    name: 'Phòng QC (Kiểm soát chất lượng)',
    archetype: 'goods',
    floor: 1,
    wing: 'right',
    accentHex: '#0D9488',
    badgeColor: 'from-teal-600 to-emerald-700',
    icon: PackageCheck,
    specialtyDesc:
      'Báo cáo trực tiếp số lô hàng đang chờ kiểm tra, số lô đạt tiêu chuẩn (Pass) và cảnh báo đỏ các lô không đạt (Fail) cần xử lý.',
    bubbleText: '6 lô chờ kiểm tra · 2 lô không đạt (Fail)',
    manager: 'KS. Lê Minh Đức (Trưởng QC)',
    staffCount: 24,
    onlineCount: 24,
    kpiLabel: 'Kiểm soát chất lượng (QC)',
    kpiValue: '6 Chờ kiểm · 19 Lô Đạt · 2 Lô Không đạt',
    currentTasks: [
      'Lập biên bản không phù hợp (NCR) cho Lô #QC-204 (Đơn #SO-2026-412) do lệch dung sai 1.8mm',
      'Kiểm tra độ phẳng và cách nhiệt lô cuối #QC-209 của đơn Module phòng sạch (#SO-2026-405)',
      'Giải phóng 6 lô bán thành phẩm đang xếp hàng chờ đo kiểm tại khu vực IQC/OQC',
    ],
    linkHref: '/quality',
    linkLabel: 'Mở Quản lý Chất lượng (QC)',
    slaStatus: 'red',
    slaLabel: '2 Lô không đạt (Fail)',
    operationalMetrics: [
      { label: 'Số lô chờ kiểm tra', value: 6, unit: 'lô', tone: 'yellow' },
      { label: 'Số lô đạt (QC Pass)', value: 19, unit: 'lô', tone: 'green' },
      { label: 'Số lô không đạt (Fail)', value: 2, unit: 'lô', tone: 'red' },
    ],
    queueTitle: 'Danh sách Lô hàng Chờ kiểm tra & Lô Không đạt tại Phòng QC',
    queueCategories: ['Tất cả', 'Không đạt (Đỏ)', 'Chờ kiểm tra (Vàng)', 'Đã đạt (Xanh)'],
    queueItems: [
      {
        id: 'qc-1',
        code: 'Lô #QC-2026-204',
        title: 'Khung nhôm mặt dựng Hòa Phát Tower (Đơn #SO-2026-412)',
        subtitle: 'Lỗi: 8/40 thanh xước sơn tĩnh điện & lệch dung sai lắp ghép 1.8mm -> Đã trả về Xưởng',
        category: 'Không đạt (Đỏ)',
        statusText: 'Không đạt kiểm định',
        sla: 'red',
        progressPct: 100,
        owner: 'QC Lê Minh Đức',
        updatedAt: '10 phút trước',
        orderCode: '#SO-2026-412',
      },
      {
        id: 'qc-2',
        code: 'Lô #QC-2026-207',
        title: 'Bản mã chân cột thép mạ kẽm (Lô phụ kiện #PK-88)',
        subtitle: 'Lỗi: Độ dày lớp mạ kẽm chỉ đạt 52 micron (Yêu cầu >= 70 micron) -> Yêu cầu mạ lại',
        category: 'Không đạt (Đỏ)',
        statusText: 'Không đạt kiểm định',
        sla: 'red',
        progressPct: 100,
        owner: 'QC Vũ Trọng Nghĩa',
        updatedAt: '28 phút trước',
      },
      {
        id: 'qc-3',
        code: 'Lô #QC-2026-209',
        title: 'Panel cách nhiệt phòng sạch Hòa Lạc (Đơn #SO-2026-405)',
        subtitle: 'Đang đo độ bám dính PU và kiểm tra kích thước 30 tấm cuối cùng trước khi nhập kho',
        category: 'Chờ kiểm tra (Vàng)',
        statusText: 'Đang kiểm định (80%)',
        sla: 'yellow',
        progressPct: 80,
        owner: 'QC Lê Minh Đức',
        updatedAt: '15 phút trước',
        orderCode: '#SO-2026-405',
      },
      {
        id: 'qc-4',
        code: 'Lô #QC-2026-210',
        title: 'Vỏ tủ điện sơn tĩnh điện RAL 7035 (40 bộ)',
        subtitle: 'Vừa từ xưởng sơn chuyển sang · Đang chờ đo độ dày màng sơn & thử va đập',
        category: 'Chờ kiểm tra (Vàng)',
        statusText: 'Chờ kiểm tra',
        sla: 'yellow',
        progressPct: 20,
        owner: 'QC Nguyễn Hoàng Yến',
        updatedAt: '32 phút trước',
      },
      {
        id: 'qc-5',
        code: 'Lô #QC-2026-201',
        title: 'Dầm mái vòm thép ống Nhà ga T3 (Đơn #SO-2026-402)',
        subtitle: 'Đã siêu âm 100% mối hàn đạt chuẩn AWS D1.1 · Đã dán tem đạt kiểm định chuyển Giao hàng',
        category: 'Đã đạt (Xanh)',
        statusText: 'Đạt chuẩn xuất xưởng',
        sla: 'green',
        progressPct: 100,
        owner: 'QC Lê Minh Đức',
        updatedAt: '2 giờ trước',
        orderCode: '#SO-2026-402',
      },
    ],
  },

  // ==================== 6. BỘ PHẬN GIAO HÀNG & KHO XUẤT ====================
  {
    id: 'warehouse',
    name: 'Bộ phận Giao hàng & Kho',
    archetype: 'warehouse',
    floor: 1,
    wing: 'right',
    accentHex: '#D97706',
    badgeColor: 'from-amber-600 to-orange-700',
    icon: Warehouse,
    specialtyDesc:
      'Hiển thị rõ số đơn đang chờ giao, số đơn đang giao trên đường (chưa hoàn tất) và số đơn đã giao hoàn thành.',
    bubbleText: '5 đơn chờ giao · 4 đang giao · 24 đã hoàn thành',
    manager: 'Đặng Quốc Khánh',
    staffCount: 30,
    onlineCount: 29,
    kpiLabel: 'Điều vận Giao hàng & Xuất kho',
    kpiValue: '5 Chờ giao · 4 Đang giao · 24 Đã hoàn thành',
    currentTasks: [
      'Giám sát hành trình GPS 4 đơn hàng đang giao trên đường (trong đó có #SO-2026-402 tới Nhà ga T3)',
      'Chuẩn bị bốc xếp 5 đơn hàng chờ giao ngay khi có lệnh xuất kho chiều nay',
      'Lưu trữ biên bản giao nhận điện tử e-POD cho 24 đơn hàng đã hoàn thành',
    ],
    linkHref: '/inventory',
    linkLabel: 'Mở Quản lý Kho & Giao hàng',
    slaStatus: 'green',
    slaLabel: '4 Đang giao · 24 Xong',
    operationalMetrics: [
      { label: 'Số đơn chờ giao', value: 5, unit: 'đơn', tone: 'yellow' },
      { label: 'Đang giao (chưa xong)', value: 4, unit: 'đơn', tone: 'green' },
      { label: 'Đơn đã hoàn thành', value: 24, unit: 'đơn', tone: 'green' },
    ],
    queueTitle: 'Danh sách Đơn Chờ giao · Đang giao (Chưa hoàn tất) · Đã hoàn thành',
    queueCategories: ['Tất cả', 'Chờ giao', 'Đang giao (Chưa hoàn tất)', 'Đã hoàn thành'],
    queueItems: [
      {
        id: 'wh-1',
        code: '#GH-2026-402',
        title: 'Đang giao: Dàn mái vòm Nhà ga T3 (Đơn #SO-2026-402)',
        subtitle: 'Xe đầu kéo 51D-639.20 · Đã đi 85% quãng đường · Dự kiến hạ tải lúc 15:30 chiều nay',
        category: 'Đang giao (Chưa hoàn tất)',
        statusText: 'Đang giao (85%)',
        sla: 'green',
        progressPct: 85,
        owner: 'Tài xế Trần Văn Bình',
        updatedAt: '4 phút trước',
        orderCode: '#SO-2026-402',
      },
      {
        id: 'wh-2',
        code: '#GH-2026-406',
        title: 'Đang giao: Cáp điện & Thang máng cáp KCN Quế Võ',
        subtitle: 'Xe tải 29C-712.45 · Đang chờ cổng bảo vệ công trường cấp phép vào bãi hạ hàng',
        category: 'Đang giao (Chưa hoàn tất)',
        statusText: 'Đang giao (Chờ hạ tải)',
        sla: 'yellow',
        progressPct: 90,
        owner: 'Tài xế Nguyễn Văn Sơn',
        updatedAt: '14 phút trước',
      },
      {
        id: 'wh-3',
        code: '#GH-2026-405',
        title: 'Chờ giao: Module phòng sạch Hòa Lạc (Đơn #SO-2026-405)',
        subtitle: 'Đã xếp sẵn 4/5 lô lên pallet xuất · Chờ lô cuối #QC-209 từ Phòng QC bàn giao sang',
        category: 'Chờ giao',
        statusText: 'Chờ giao (Đã xếp xe)',
        sla: 'yellow',
        progressPct: 80,
        owner: 'Điều vận Đặng Quốc Khánh',
        updatedAt: '20 phút trước',
        orderCode: '#SO-2026-405',
      },
      {
        id: 'wh-4',
        code: '#GH-2026-412',
        title: 'Chờ giao: Khung mặt dựng Hòa Phát Tower (#SO-2026-412)',
        subtitle: 'Đang tạm giữ tại kho xuất chờ xử lý xong 8 khung lỗi thuộc Lô #QC-204',
        category: 'Chờ giao',
        statusText: 'Tạm hoãn chờ QC',
        sla: 'red',
        progressPct: 40,
        owner: 'Điều vận Đặng Quốc Khánh',
        updatedAt: '12 phút trước',
        orderCode: '#SO-2026-412',
      },
      {
        id: 'wh-5',
        code: '#GH-2026-398',
        title: 'Đã hoàn thành: 320 tấm sàn Grating Samsung (#SO-2026-398)',
        subtitle: 'Đã giao đủ 100% và khách hàng đã ký xác nhận biên bản điện tử e-POD',
        category: 'Đã hoàn thành',
        statusText: 'Đã giao hoàn tất',
        sla: 'green',
        progressPct: 100,
        owner: 'Tài xế Lê Văn Lợi',
        updatedAt: 'Hôm qua 16:20',
        orderCode: '#SO-2026-398',
      },
    ],
  },

  // ==================== 7. BAN GIÁM ĐỐC ĐIỀU HÀNH ====================
  {
    id: 'director',
    name: 'Ban Giám đốc Điều hành',
    archetype: 'director',
    floor: 4,
    wing: 'left',
    accentHex: '#D97706',
    badgeColor: 'from-amber-700 to-yellow-600',
    icon: Crown,
    specialtyDesc:
      'Giám sát tổng thể điểm nghẽn toàn chuỗi vận hành, phê duyệt khẩn cấp phương án tăng ca hoặc giao hàng từng phần cho các đơn VIP.',
    bubbleText: '2 điểm nghẽn Đỏ cần chỉ đạo · 3 tờ trình chờ duyệt',
    manager: 'TGĐ. Phạm Hoàng Sơn',
    staffCount: 15,
    onlineCount: 14,
    kpiLabel: 'Tỷ lệ giao hàng đúng hạn (OTIF)',
    kpiValue: '86.5% · 2 Điểm nghẽn cần gỡ',
    currentTasks: [
      'Phê duyệt phương án tăng ca đêm cho Xưởng Hàn xử lý đơn #SO-2026-409 đang trễ 6h',
      'Chỉ đạo phương án xuất giao đợt 1 (112 khung đạt chuẩn) cho đơn Hòa Phát #SO-2026-412',
      'Duyệt hạn mức mua gấp 4 tấn tôn mạ kẽm Z275 phục vụ đơn Coteccons #SO-2026-420',
    ],
    linkHref: '/?view=overview',
    linkLabel: 'Mở Trung tâm Điều hành',
    slaStatus: 'yellow',
    slaLabel: '3 Việc chờ duyệt khẩn',
    operationalMetrics: [
      { label: 'Đơn VIP cảnh báo Đỏ', value: 2, unit: 'đơn', tone: 'red' },
      { label: 'Tờ trình chờ duyệt khẩn', value: 3, unit: 'phiếu', tone: 'yellow' },
      { label: 'Tỷ lệ đơn đúng hạn', value: '86.5', unit: '%', tone: 'green' },
    ],
    queueTitle: 'Danh sách Điểm nghẽn Vận hành & Tờ trình chờ Giám đốc phê duyệt',
    queueCategories: ['Tất cả', 'Điểm nghẽn Đỏ', 'Chờ phê duyệt'],
    queueItems: [
      {
        id: 'dr-1',
        code: '#PD-2026-01',
        title: 'Duyệt tăng ca đêm Xưởng Sản xuất cho Đơn #SO-2026-409',
        subtitle: 'Đơn Vinasteel đang trễ 6 giờ tại khâu Hàn kết cấu · Cần duyệt chi phí ca đêm',
        category: 'Điểm nghẽn Đỏ',
        statusText: 'Chờ duyệt khẩn',
        sla: 'red',
        owner: 'TGĐ. Phạm Hoàng Sơn',
        updatedAt: '5 phút trước',
        orderCode: '#SO-2026-409',
      },
      {
        id: 'dr-2',
        code: '#PD-2026-02',
        title: 'Duyệt giao hàng làm 2 đợt cho Đơn Hòa Phát (#SO-2026-412)',
        subtitle: 'Cho phép xuất trước 112 khung đã QC Pass, 8 khung lỗi giao bù sau 24 giờ',
        category: 'Điểm nghẽn Đỏ',
        statusText: 'Chờ quyết định',
        sla: 'red',
        owner: 'TGĐ. Phạm Hoàng Sơn',
        updatedAt: '12 phút trước',
        orderCode: '#SO-2026-412',
      },
    ],
  },

  // ==================== 8. PHÒNG KẾ TOÁN & ĐỐI SOÁT ====================
  {
    id: 'accounting',
    name: 'Phòng Kế toán & Đối soát',
    archetype: 'accounting',
    floor: 2,
    wing: 'right',
    accentHex: '#2563EB',
    badgeColor: 'from-blue-600 to-sky-700',
    icon: Calculator,
    specialtyDesc:
      'Kiểm soát tạm ứng đơn hàng, giải phóng lệnh xuất kho khi đủ điều kiện thanh toán và phát hành hóa đơn GTGT ngay sau khi giao hàng.',
    bubbleText: '4 đơn chờ xuất HĐ · 1 đơn vướng hạn mức công nợ',
    manager: 'Vũ Thị Mai Anh',
    staffCount: 22,
    onlineCount: 22,
    kpiLabel: 'Đối soát Hóa đơn & Công nợ',
    kpiValue: '4 Chờ xuất HĐ · 1 Vướng công nợ',
    currentTasks: [
      'Xuất hóa đơn GTGT điện tử cho đơn hàng Samsung #SO-2026-398 vừa giao hoàn tất',
      'Xác nhận ủy nhiệm chi tạm ứng đợt 2 của đơn hàng Nhà ga T3 (#SO-2026-402)',
      'Thông báo Phòng Kinh doanh đôn đốc công nợ quá hạn trước khi cho xuất kho đơn mới',
    ],
    linkHref: '/finance',
    linkLabel: 'Mở Quản trị Tài chính & Hóa đơn',
    slaStatus: 'green',
    slaLabel: '4 Đơn chờ xuất HĐ',
    operationalMetrics: [
      { label: 'Chờ xuất hóa đơn', value: 4, unit: 'đơn', tone: 'yellow' },
      { label: 'Đơn giữ do công nợ', value: 1, unit: 'đơn', tone: 'red' },
      { label: 'Đã hoàn tất đối soát', value: 24, unit: 'đơn', tone: 'green' },
    ],
    queueTitle: 'Danh sách Đơn hàng Chờ xuất Hóa đơn & Kiểm soát Công nợ',
    queueCategories: ['Tất cả', 'Chờ xuất hóa đơn', 'Vướng công nợ'],
    queueItems: [
      {
        id: 'ac-1',
        code: '#HD-2026-398',
        title: 'Xuất hóa đơn GTGT Đơn Samsung SEVT (#SO-2026-398)',
        subtitle: 'Bộ phận Giao hàng đã bàn giao biên bản e-POD · Giá trị: 3.10 tỷ',
        category: 'Chờ xuất hóa đơn',
        statusText: 'Đang phát hành HĐ',
        sla: 'green',
        owner: 'Kế toán Vũ Thị Mai Anh',
        updatedAt: '15 phút trước',
        orderCode: '#SO-2026-398',
      },
      {
        id: 'ac-2',
        code: '#CN-2026-415',
        title: 'Xác nhận tạm ứng đợt 1 — Đơn Bắc Ninh Hub (#SO-2026-415)',
        subtitle: 'Đang chờ ngân hàng báo có khoản tạm ứng 30% (495 triệu) để mở lệnh mua vật tư',
        category: 'Vướng công nợ',
        statusText: 'Chờ báo có NH',
        sla: 'yellow',
        owner: 'Kế toán Lê Thu Trang',
        updatedAt: '30 phút trước',
        orderCode: '#SO-2026-415',
      },
    ],
  },
];

interface SagoVirtualOfficeProps {
  onSwitchToControlTower?: () => void;
}

export default function SagoVirtualOffice({
  onSwitchToControlTower,
}: SagoVirtualOfficeProps) {
  return (
    <div className="h-full w-full overflow-hidden bg-white font-sans select-none relative">
      <SagoCampus3DScene onSwitchToFleetMap={onSwitchToControlTower} />
    </div>
  );
}
