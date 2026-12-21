'use client';

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Maximize2,
  X,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  SlidersHorizontal,
  Bell,
  Pencil,
  User,
  RotateCcw,
  Check,
  Navigation,
  BarChart3,
} from 'lucide-react';
import {
  DEPARTMENT_3D_CATALOG,
  PRESET_SMALL_6_CODES,
  sortCodesByAnPhuWorkflow,
  type Department3DItem,
} from '../data/department3dCatalog';
import { apiFetch } from '../lib/api';

const STAGE_WIDTH = 1600;
const STAGE_HEIGHT = 920;

interface Point2D {
  x: number;
  y: number;
}

function pointsToSvgPolyline(points: Point2D[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/**
 * Thu ngắn đoạn thẳng nối giữa 2 tâm tòa nhà để đường mạch điện
 * chỉ xuất hiện gọn gàng ở khoảng trống giữa 2 tòa nhà (giống hệt An Phú)
 */
function trimLineSegment(
  p1: Point2D,
  p2: Point2D,
  startRatio = 0.34,
  endRatio = 0.34,
): [Point2D, Point2D] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return [
    {
      x: p1.x + dx * startRatio,
      y: p1.y + dy * startRatio,
    },
    {
      x: p2.x - dx * endRatio,
      y: p2.y - dy * endRatio,
    },
  ];
}

function shiftPolylineParallel(points: Point2D[], offset: number): Point2D[] {
  if (points.length < 2 || offset === 0) return points;
  return points.map((pt, idx) => {
    const prev = points[Math.max(0, idx - 1)];
    const next = points[Math.min(points.length - 1, idx + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    return {
      x: pt.x + nx * offset,
      y: pt.y + ny * offset,
    };
  });
}

const CyberCircuitTrack: React.FC<{
  id: string;
  points: Point2D[];
  color?: string;
  dur?: string;
}> = ({ id, points, color = '#00E5FF', dur = '4s' }) => {
  if (points.length < 2) return null;
  const mainPts = pointsToSvgPolyline(points);
  const leftPts = pointsToSvgPolyline(shiftPolylineParallel(points, -2.6));
  const rightPts = pointsToSvgPolyline(shiftPolylineParallel(points, 2.6));
  const motionPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const startPt = points[0];
  const endPt = points[points.length - 1];

  return (
    <g>
      {/* Lớp hào quang nền */}
      <polyline
        points={mainPts}
        fill="none"
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.14}
        filter="url(#cyberGlow)"
      />
      {/* 2 đường viền song song */}
      <polyline
        points={leftPts}
        fill="none"
        stroke={color}
        strokeWidth={0.95}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.48}
      />
      <polyline
        points={rightPts}
        fill="none"
        stroke={color}
        strokeWidth={0.95}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.48}
      />
      {/* Đường trục chính ở giữa */}
      <polyline
        points={mainPts}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.88}
      />
      {/* Xung ánh sáng chạy dọc mạch */}
      <polyline
        points={mainPts}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="10 26"
        opacity={0.92}
      >
        <animate
          attributeName="stroke-dashoffset"
          from="72"
          to="0"
          dur={dur}
          repeatCount="indefinite"
        />
      </polyline>
      {/* Điểm nút 2 đầu mạch */}
      <g>
        <circle
          cx={startPt.x}
          cy={startPt.y}
          r={3.2}
          fill="#FFFFFF"
          stroke={color}
          strokeWidth={1.6}
          opacity={0.9}
        />
        <circle
          cx={endPt.x}
          cy={endPt.y}
          r={3.2}
          fill="#FFFFFF"
          stroke={color}
          strokeWidth={1.6}
          opacity={0.9}
        />
      </g>
      {/* Hạt năng lượng di chuyển */}
      <circle r={2.8} fill="#FFFFFF" filter="url(#cyberGlow)" opacity={0.95}>
        <animateMotion
           dur={dur}
          repeatCount="indefinite"
          path={motionPath}
          key={`${id}-${mainPts}`}
        />
      </circle>
    </g>
  );
};

const OpenSpaceNeonGrid: React.FC = () => {
  const cx = STAGE_WIDTH / 2;
  const cy = STAGE_HEIGHT / 2 + 10;
  const stepX = 76;
  const stepY = 38;
  const range = 22;

  const linesA: Array<{ x1: number; y1: number; x2: number; y2: number; opacity: number }> = [];
  const linesB: Array<{ x1: number; y1: number; x2: number; y2: number; opacity: number }> = [];

  for (let i = -range; i <= range; i++) {
    const distFromCenter = Math.abs(i) / range;
    const opacity = Math.max(0.03, (1 - distFromCenter) * 0.22);

    const x1A = cx + (i - range) * stepX;
    const y1A = cy + (i + range) * stepY;
    const x2A = cx + (i + range) * stepX;
    const y2A = cy + (i - range) * stepY;
    linesA.push({ x1: x1A, y1: y1A, x2: x2A, y2: y2A, opacity });

    const x1B = cx + (-range - i) * stepX;
    const y1B = cy + (-range + i) * stepY;
    const x2B = cx + (range - i) * stepX;
    const y2B = cy + (range + i) * stepY;
    linesB.push({ x1: x1B, y1: y1B, x2: x2B, y2: y2B, opacity });
  }

  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={740}
        ry={390}
        fill="url(#openSpacePool)"
        opacity={0.95}
      />
      {linesA.map((l, idx) => (
        <line
          key={`grid-a-${idx}`}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke="#0284C7"
          strokeWidth={idx % 4 === 0 ? 1.25 : 0.75}
          opacity={l.opacity}
        />
      ))}
      {linesB.map((l, idx) => (
        <line
          key={`grid-b-${idx}`}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke="#0284C7"
          strokeWidth={idx % 4 === 0 ? 1.25 : 0.75}
          opacity={l.opacity}
        />
      ))}
    </g>
  );
};

const UNIFORM_OUTER_SCALE = 1.0;
const CENTER_HERO_SCALE = 1.48;

interface PositionedRoomItem {
  room: Department3DItem;
  x: number;
  y: number;
  width: number;
  height: number;
  isHero: boolean;
  stepNum: number;
}

function computeRoomPositions(
  rooms: Department3DItem[],
  trackScale = 1.0,
): PositionedRoomItem[] {
  const total = rooms.length;
  if (total === 0) return [];

  const cx = 875;
  const cy = 475;
  const baseW = 305;
  const baseH = 208;

  if (total <= 9) {
    const heroIdx =
      total >= 7
        ? Math.min(6, total - 1)
        : Math.max(
            0,
            rooms.findIndex((r) => r.code === 'NHA_MAY_SAN_XUAT'),
          );
    const sx = 305 * trackScale;
    const sy = 148 * trackScale;

    const ringUV: Array<{ u: number; v: number }> = [
      { u: -1, v: 1 }, // Vị trí 1 (Cánh Trái): 1. Phòng Kinh doanh
      { u: -1, v: 0 }, // Vị trí 2 (Trên Trái): 2. Phòng Kỹ thuật
      { u: -1, v: -1 }, // Vị trí 3 (Đỉnh Trên): 3. Phòng Giám đốc
      { u: 0, v: -1 }, // Vị trí 4 (Trên Phải): 4. Phòng Mua hàng
      { u: 1, v: -1 }, // Vị trí 5 (Cánh Phải): 5. Phòng Kho
      { u: 1, v: 0 }, // Vị trí 6 (Dưới Phải): 6. Phòng Sản xuất
      { u: 1, v: 1 }, // Vị trí 8 (Đỉnh Dưới): 8. Kho Xuất hàng
      { u: 0, v: 1 }, // Vị trí 9 (Dưới Trái): 9. Phòng Kế toán
    ];

    let ringPtr = 0;
    return rooms.map((room, i) => {
      const isHero = i === heroIdx;
      const stepNum = i + 1;
      if (isHero) {
        return {
          room,
          x: cx,
          y: cy,
          width: Math.round(baseW * CENTER_HERO_SCALE),
          height: Math.round(baseH * CENTER_HERO_SCALE),
          isHero: true,
          stepNum,
        };
      }
      const uv = ringUV[ringPtr % ringUV.length];
      ringPtr++;
      const x = cx + (uv.u - uv.v) * sx;
      const y = cy + (uv.u + uv.v) * sy;
      return {
        room,
        x,
        y,
        width: Math.round(baseW * UNIFORM_OUTER_SCALE),
        height: Math.round(baseH * UNIFORM_OUTER_SCALE),
        isHero: false,
        stepNum,
      };
    });
  }

  const cols = total <= 12 ? 4 : total <= 20 ? 5 : 6;
  const rows = Math.ceil(total / cols);
  const spacingU = (total <= 12 ? 245 : 210) * trackScale;
  const spacingV = (total <= 12 ? 128 : 110) * trackScale;

  return rooms.map((room, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const u = col - (cols - 1) / 2;
    const v = row - (rows - 1) / 2;
    const x = cx + (u - v) * spacingU;
    const y = cy + (u + v) * spacingV;
    const isHero = room.code === 'NHA_MAY_SAN_XUAT';
    const scale = isHero ? 1.25 : 0.92;
    return {
      room,
      x,
      y,
      width: Math.round(baseW * scale),
      height: Math.round(baseH * scale),
      isHero,
      stepNum: idx + 1,
    };
  });
}

export interface RoomNotificationItem {
  id: string;
  roomCode: string;
  title: string;
  detailContent: string;
  categoryLabel: string;
  timeLabel: string;
  severity: 'urgent' | 'warning' | 'info' | 'success';
  linkHref: string;
  accentColor: string;
}

interface RoomDepartmentOverride {
  departmentKey: string;
  name: string;
  shortName: string;
  manager: string;
  staffCount?: number;
}

interface EnterpriseDeptOption {
  key: string;
  name: string;
  shortName: string;
  manager: string;
  staffCount: number;
}

type RevenueChartPeriod = 'today' | 'week' | 'month' | 'year';

export interface SagoCampus3DSceneProps {
  onSwitchToFleetMap?: () => void;
}

export default function SagoCampus3DScene({ onSwitchToFleetMap }: SagoCampus3DSceneProps) {
  const router = useRouter();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 1360, height: 760 });
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragMovedRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const [enabledCodes, setEnabledCodes] = useState<string[]>(() => {
    if (typeof window === 'undefined') return PRESET_SMALL_6_CODES;
    try {
      const saved = localStorage.getItem('sago_enabled_dept_codes');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          const isSorted = localStorage.getItem('sago_workflow_sorted_v2');
          if (!isSorted) {
            const sorted = sortCodesByAnPhuWorkflow(parsed);
            localStorage.setItem('sago_enabled_dept_codes', JSON.stringify(sorted));
            localStorage.setItem('sago_workflow_sorted_v2', '1');
            return sorted;
          }
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return PRESET_SMALL_6_CODES;
  });

  const [trackLengthScale, setTrackLengthScale] = useState<number>(() => {
    if (typeof window === 'undefined') return 1.0;
    try {
      const saved = localStorage.getItem('sago_track_length_scale');
      if (saved) {
        const num = parseFloat(saved);
        if (!Number.isNaN(num) && num >= 0.6 && num <= 2.0) return num;
      }
    } catch {
      // ignore
    }
    return 1.0;
  });

  useEffect(() => {
    const syncConfig = () => {
      try {
        const savedCodes = localStorage.getItem('sago_enabled_dept_codes');
        if (savedCodes) {
          const parsed = JSON.parse(savedCodes);
          if (Array.isArray(parsed) && parsed.length >= 2) {
            setEnabledCodes(parsed);
          }
        }
        const savedTrack = localStorage.getItem('sago_track_length_scale');
        if (savedTrack) {
          const num = parseFloat(savedTrack);
          if (!Number.isNaN(num) && num >= 0.6 && num <= 2.0) {
            setTrackLengthScale(num);
          }
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('sago-dept-config-changed', syncConfig);
    window.addEventListener('storage', syncConfig);
    return () => {
      window.removeEventListener('sago-dept-config-changed', syncConfig);
      window.removeEventListener('storage', syncConfig);
    };
  }, []);

  const persistEnabledCodes = useCallback((nextCodes: string[]) => {
    setEnabledCodes(nextCodes);
    try {
      localStorage.setItem('sago_enabled_dept_codes', JSON.stringify(nextCodes));
      localStorage.setItem('sago_workflow_sorted_v2', '1');
      window.dispatchEvent(new Event('sago-dept-config-changed'));
    } catch {
      // ignore
    }
  }, []);

  const [selectedRoom, setSelectedRoom] = useState<Department3DItem | null>(null);
  const [hoveredRoomCode, setHoveredRoomCode] = useState<string | null>(null);
  const [focusedRoomCode, setFocusedRoomCode] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showArrangePanel, setShowArrangePanel] = useState(false);

  // Tùy chỉnh tên Phòng ban & Trưởng phòng trực tiếp trên sơ đồ (giống An Phú)
  const [roomDeptOverrides, setRoomDeptOverrides] = useState<Record<string, RoomDepartmentOverride>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const saved = localStorage.getItem('sago_room_dept_overrides_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });
  const [editingDeptRoomCode, setEditingDeptRoomCode] = useState<string | null>(null);
  const [customDeptNameInput, setCustomDeptNameInput] = useState('');
  const [customManagerInput, setCustomManagerInput] = useState('');

  const enterpriseDepartments = useMemo<EnterpriseDeptOption[]>(() => {
    return DEPARTMENT_3D_CATALOG.map((item) => ({
      key: item.code,
      name: item.name,
      shortName: item.shortName,
      manager: item.manager,
      staffCount: item.staffCount,
    }));
  }, []);

  const getEffectiveRoomInfo = useCallback(
    (room: Department3DItem) => {
      const override = roomDeptOverrides[room.code];
      if (override) {
        return {
          name: override.name,
          shortName: override.shortName,
          manager: override.manager,
          staffCount: override.staffCount ?? room.staffCount,
          isCustomized: true,
        };
      }
      return {
        name: room.name,
        shortName: room.shortName,
        manager: room.manager,
        staffCount: room.staffCount,
        isCustomized: false,
      };
    },
    [roomDeptOverrides],
  );

  const applyDepartmentToRoom = useCallback(
    (roomCode: string, dept: EnterpriseDeptOption) => {
      setRoomDeptOverrides((prev) => {
        const next: Record<string, RoomDepartmentOverride> = {
          ...prev,
          [roomCode]: {
            departmentKey: dept.key,
            name: dept.name,
            shortName: dept.shortName,
            manager: dept.manager,
            staffCount: dept.staffCount,
          },
        };
        try {
          localStorage.setItem('sago_room_dept_overrides_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setEditingDeptRoomCode(null);
    },
    [],
  );

  const resetRoomDeptOverride = useCallback((roomCode: string) => {
    setRoomDeptOverrides((prev) => {
      const next = { ...prev };
      delete next[roomCode];
      try {
        localStorage.setItem('sago_room_dept_overrides_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setEditingDeptRoomCode(null);
  }, []);

  // Thông báo nổi 5 giây -> thu gọn thành +1 trên biển tên phòng ban
  const [showFloatingToasts, setShowFloatingToasts] = useState(true);
  const [toastCycleKey, setToastCycleKey] = useState(0);

  useEffect(() => {
    setShowFloatingToasts(true);
    const timer = window.setTimeout(() => {
      setShowFloatingToasts(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toastCycleKey]);

  const replayFloatingToasts = useCallback(() => {
    setToastCycleKey((prev) => prev + 1);
  }, []);

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('sago_read_room_notifs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [activeNotifRoomCode, setActiveNotifRoomCode] = useState<string | null>(null);

  // Dữ liệu thực tế từ API SAGO cho HUD bên trái & thông báo phòng ban
  const [liveOrderStats, setLiveOrderStats] = useState({
    receivedTotal: 28,
    receivedPending: 5,
    approvedTotal: 23,
    inProductionTotal: 14,
    completedTotal: 9,
    totalRevenueFormatted: '18.6 Tỷ',
  });

  useEffect(() => {
    let mounted = true;
    apiFetch<any>('/orders')
      .then((resData: any) => {
        if (!mounted) return;
        const list = Array.isArray(resData)
          ? resData
          : Array.isArray(resData?.items)
            ? resData.items
            : Array.isArray(resData?.data)
              ? resData.data
              : [];
        if (list.length > 0) {
          const total = list.length;
          const pending = list.filter((o: any) =>
            ['DRAFT', 'PENDING', 'QUOTED', 'WAITING_APPROVAL'].includes(String(o.status || '').toUpperCase()),
          ).length;
          const approved = Math.max(1, total - pending);
          const inProd = list.filter((o: any) =>
            ['IN_PRODUCTION', 'MANUFACTURING', 'PROCESSING', 'CONFIRMED'].includes(String(o.status || '').toUpperCase()),
          ).length || Math.max(1, Math.round(approved * 0.6));
          const completed = Math.max(1, approved - inProd);
          const revSum = list.reduce((acc: number, o: any) => acc + (Number(o.totalAmount || o.totalPrice) || 0), 0);
          const revFormatted =
            revSum >= 1e9
              ? `${(revSum / 1e9).toFixed(1)} Tỷ`
              : revSum >= 1e6
                ? `${Math.round(revSum / 1e6)} Tr`
                : '18.6 Tỷ';
          setLiveOrderStats({
            receivedTotal: total,
            receivedPending: pending,
            approvedTotal: approved,
            inProductionTotal: inProd,
            completedTotal: completed,
            totalRevenueFormatted: revFormatted,
          });
        }
      })
      .catch(() => {
        // Giữ số liệu chuẩn mặc định khi offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const [revenuePeriod, setRevenuePeriod] = useState<RevenueChartPeriod>('month');
  const [hoveredVolumeSliceIdx, setHoveredVolumeSliceIdx] = useState<number | null>(null);
  const [selectedVolumeSliceIdx, setSelectedVolumeSliceIdx] = useState<number | null>(null);

  const revenueChartSeries = useMemo(() => {
    if (revenuePeriod === 'today') {
      return [
        { label: '08h', value: 180 },
        { label: '10h', value: 340 },
        { label: '12h', value: 290 },
        { label: '14h', value: 520 },
        { label: '16h', value: 680 },
        { label: '18h', value: 750 },
      ];
    }
    if (revenuePeriod === 'week') {
      return [
        { label: 'T2', value: 1200 },
        { label: 'T3', value: 1650 },
        { label: 'T4', value: 1420 },
        { label: 'T5', value: 2180 },
        { label: 'T6', value: 2640 },
        { label: 'T7', value: 2950 },
      ];
    }
    if (revenuePeriod === 'year') {
      return [
        { label: 'Q1', value: 38 },
        { label: 'Q2', value: 52 },
        { label: 'Q3', value: 64 },
        { label: 'Q4', value: 86 },
      ];
    }
    return [
      { label: 'T11', value: 11.2 },
      { label: 'T12', value: 14.5 },
      { label: 'T01', value: 12.8 },
      { label: 'T02', value: 15.9 },
      { label: 'T03', value: 17.4 },
      { label: 'T04', value: 18.6 },
    ];
  }, [revenuePeriod]);

  const productVolumeDonut = useMemo(() => {
    const palette = ['#0284C7', '#10B981', '#F59E0B', '#8B5CF6'];
    const raw = [
      { label: 'Kết cấu thép & CNC', quantity: 640 },
      { label: 'Cửa vòm & Nhôm kính', quantity: 420 },
      { label: 'Tấm Inox / Gia công', quantity: 310 },
      { label: 'Phụ kiện đồng bộ', quantity: 210 },
    ];
    const total = raw.reduce((s, r) => s + r.quantity, 0);
    return {
      total,
      slices: raw.map((r, i) => ({
        ...r,
        percent: Math.round((r.quantity / total) * 100),
        color: palette[i % palette.length],
      })),
    };
  }, []);

  // Danh sách thông báo thời gian thực cho 9 phòng ban (giống An Phú)
  const notificationsByRoom = useMemo<Record<string, RoomNotificationItem[]>>(() => {
    return {
      PHONG_KINH_DOANH: [
        {
          id: 'notif-sales-1',
          roomCode: 'PHONG_KINH_DOANH',
          title: 'Đơn hàng PO-2026-089 chờ xác nhận quy cách Dual UoM',
          detailContent: 'Khách hàng Coteccons đặt 420 tấm thép chịu lực (tương đương 18.4 tấn). Cần xác nhận báo giá và chuyển phê duyệt.',
          categoryLabel: 'Đơn hàng mới',
          timeLabel: 'Vừa xong',
          severity: 'warning',
          linkHref: '/orders/create',
          accentColor: '#F59E0B',
        },
        {
          id: 'notif-sales-2',
          roomCode: 'PHONG_KINH_DOANH',
          title: `${liveOrderStats.receivedTotal} đơn hàng đang theo dõi SLA toàn chuỗi`,
          detailContent: 'Đã tự động bóc tách OCR PDF 98.4% và kiểm tra chốt chặn giá sàn bảo vệ lợi nhuận.',
          categoryLabel: 'Kinh doanh',
          timeLabel: '10 phút trước',
          severity: 'info',
          linkHref: '/orders',
          accentColor: '#0284C7',
        },
      ],
      PHONG_KY_THUAT: [
        {
          id: 'notif-tech-1',
          roomCode: 'PHONG_KY_THUAT',
          title: '5 bản vẽ Shop-Drawing & BOM chờ kỹ sư trưởng duyệt',
          detailContent: 'Cần phê duyệt định mức phôi cắt Laser CNC và sơ đồ nesting tiết kiệm vật tư trước 16:00.',
          categoryLabel: 'Bản vẽ BOM',
          timeLabel: '5 phút trước',
          severity: 'warning',
          linkHref: '/drawings',
          accentColor: '#0284C7',
        },
      ],
      PHONG_GIAM_DOC: [
        {
          id: 'notif-dir-1',
          roomCode: 'PHONG_GIAM_DOC',
          title: `${liveOrderStats.receivedPending} đơn hàng & tờ trình giá đặc biệt chờ TGĐ duyệt`,
          detailContent: 'Phê duyệt đơn hàng dự án trọng điểm và mở khóa hạn mức tín dụng cho đại lý cấp 1.',
          categoryLabel: 'Cần phê duyệt',
          timeLabel: '2 phút trước',
          severity: 'urgent',
          linkHref: '/orders',
          accentColor: '#E11D48',
        },
      ],
      PHONG_MUA_HANG: [
        {
          id: 'notif-proc-1',
          roomCode: 'PHONG_MUA_HANG',
          title: '4 đơn mua phôi thép & phụ kiện (PO NCC) sắp cập cảng',
          detailContent: 'Lô hàng 45 tấn thép tấm Posco đang làm thủ tục nhập kho, sẵn sàng cấp phát cho ca sáng mai.',
          categoryLabel: 'Mua hàng NCC',
          timeLabel: '12 phút trước',
          severity: 'info',
          linkHref: '/procurement',
          accentColor: '#D97706',
        },
      ],
      PHONG_KHO: [
        {
          id: 'notif-wh-1',
          roomCode: 'PHONG_KHO',
          title: 'Phiếu xuất kho vật tư PXK-0412 chờ cấp phát xuống xưởng',
          detailContent: 'Đã đối chiếu tồn kho Dual UoM (Tấm & Kg). Sẵn sàng xuất 120 tấm phôi cho Tổ hợp Nhà máy SX.',
          categoryLabel: 'Kho & Vật tư',
          timeLabel: '8 phút trước',
          severity: 'success',
          linkHref: '/inventory',
          accentColor: '#10B981',
        },
      ],
      PHONG_SAN_XUAT: [
        {
          id: 'notif-plan-1',
          roomCode: 'PHONG_SAN_XUAT',
          title: `${liveOrderStats.inProductionTotal} lệnh sản xuất MES đang điều phối trên chuyền`,
          detailContent: 'Phân bổ tải máy cắt Laser Fiber #1, #2 và tổ hàn kết cấu đạt hiệu suất OEE 92.4%.',
          categoryLabel: 'Điều độ SX',
          timeLabel: '6 phút trước',
          severity: 'warning',
          linkHref: '/planning',
          accentColor: '#EA580C',
        },
      ],
      NHA_MAY_SAN_XUAT: [
        {
          id: 'notif-factory-1',
          roomCode: 'NHA_MAY_SAN_XUAT',
          title: 'Dây chuyền gia công trung tâm đạt 92% công suất ca ngày',
          detailContent: 'Hoàn thành gia công lô kết cấu dự án Vinhomes, đang chuyển sang khâu kiểm định QC & đóng kiện.',
          categoryLabel: 'Nhà máy SX',
          timeLabel: 'Vừa xong',
          severity: 'urgent',
          linkHref: '/manufacturing',
          accentColor: '#0284C7',
        },
      ],
      KHO_XUAT_HANG: [
        {
          id: 'notif-out-1',
          roomCode: 'KHO_XUAT_HANG',
          title: '6 chuyến xe đầu kéo tại Loading Dock sẵn sàng xuất bến',
          detailContent: 'Đã quét đủ QR thành phẩm lên xe và kích hoạt định vị GPS theo dõi lộ trình giao hàng 3D.',
          categoryLabel: 'Xuất hàng',
          timeLabel: '14 phút trước',
          severity: 'success',
          linkHref: '/inventory/outbound',
          accentColor: '#0D9488',
        },
      ],
      PHONG_KE_TOAN: [
        {
          id: 'notif-acc-1',
          roomCode: 'PHONG_KE_TOAN',
          title: '4 hồ sơ quyết toán & hóa đơn GTGT chờ đối soát công nợ',
          detailContent: 'Xác nhận biên bản giao hàng điện tử e-POD và giải ngân thanh toán đợt 2 cho hợp đồng B2B.',
          categoryLabel: 'Kế toán',
          timeLabel: '18 phút trước',
          severity: 'info',
          linkHref: '/finance',
          accentColor: '#4F46E5',
        },
      ],
    };
  }, [liveOrderStats]);

  const getUnreadNotifsForRoom = useCallback(
    (roomCode: string): RoomNotificationItem[] => {
      const list = notificationsByRoom[roomCode] || [];
      return list.filter((n) => !readNotificationIds.includes(n.id));
    },
    [notificationsByRoom, readNotificationIds],
  );

  const markRoomNotificationsAsRead = useCallback(
    (roomCode: string) => {
      const list = notificationsByRoom[roomCode] || [];
      if (list.length === 0) return;
      const ids = list.map((n) => n.id);
      setReadNotificationIds((prev) => {
        const merged = Array.from(new Set([...prev, ...ids]));
        try {
          localStorage.setItem('sago_read_room_notifs', JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    },
    [notificationsByRoom],
  );

  const markNotificationAsRead = useCallback((notif: RoomNotificationItem) => {
    setReadNotificationIds((prev) => {
      if (prev.includes(notif.id)) return prev;
      const next = [...prev, notif.id];
      try {
        localStorage.setItem('sago_read_room_notifs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const getLiveRoomMetrics = useCallback(
    (room: Department3DItem) => {
      switch (room.code) {
        case 'PHONG_KINH_DOANH':
          return {
            kpi1Label: 'Đơn hàng tiếp nhận',
            kpi1Value: `${liveOrderStats.receivedTotal} đơn`,
            kpi2Label: 'Chờ phê duyệt',
            kpi2Value: `${liveOrderStats.receivedPending} đơn`,
            actionLabel: 'Mở Quản lý Đơn hàng',
            actionPath: '/orders',
          };
        case 'PHONG_KY_THUAT':
          return {
            kpi1Label: 'Bản vẽ & BOM',
            kpi1Value: '18 hồ sơ',
            kpi2Label: 'Chờ duyệt kỹ thuật',
            kpi2Value: '5 bản vẽ',
            actionLabel: 'Mở Bản vẽ & BOM',
            actionPath: '/drawings',
          };
        case 'PHONG_GIAM_DOC':
          return {
            kpi1Label: 'Đơn đã phê duyệt',
            kpi1Value: `${liveOrderStats.approvedTotal} đơn`,
            kpi2Label: 'Doanh thu kỳ này',
            kpi2Value: liveOrderStats.totalRevenueFormatted,
            actionLabel: 'Duyệt đơn hàng ngay',
            actionPath: '/orders',
          };
        case 'PHONG_MUA_HANG':
          return {
            kpi1Label: 'Đơn mua NCC (PO)',
            kpi1Value: '14 PO',
            kpi2Label: 'NCC chiến lược',
            kpi2Value: '38 đối tác',
            actionLabel: 'Mở Phân hệ Mua hàng',
            actionPath: '/procurement',
          };
        case 'PHONG_KHO':
          return {
            kpi1Label: 'Tồn kho vật tư',
            kpi1Value: '1,420 tấn',
            kpi2Label: 'Phiếu chờ cấp phát',
            kpi2Value: '6 phiếu',
            actionLabel: 'Mở Quản lý Kho WMS',
            actionPath: '/inventory',
          };
        case 'PHONG_SAN_XUAT':
          return {
            kpi1Label: 'Lệnh đang sản xuất',
            kpi1Value: `${liveOrderStats.inProductionTotal} lệnh`,
            kpi2Label: 'Hiệu suất kế hoạch',
            kpi2Value: '94.2%',
            actionLabel: 'Mở Kế hoạch Sản xuất',
            actionPath: '/planning',
          };
        case 'NHA_MAY_SAN_XUAT':
          return {
            kpi1Label: 'Công suất nhà máy',
            kpi1Value: '92.0% OEE',
            kpi2Label: 'Lệnh hoàn thành',
            kpi2Value: `${liveOrderStats.completedTotal} lô`,
            actionLabel: 'Mở Điều hành Xưởng MES',
            actionPath: '/manufacturing',
          };
        case 'KHO_XUAT_HANG':
          return {
            kpi1Label: 'Chuyến xe xuất bến',
            kpi1Value: '12 chuyến',
            kpi2Label: 'Giao đúng hạn',
            kpi2Value: '98.6%',
            actionLabel: 'Mở Kho Xuất hàng',
            actionPath: '/inventory/outbound',
          };
        default:
          return {
            kpi1Label: 'Hồ sơ đối soát',
            kpi1Value: '24 bộ',
            kpi2Label: 'Doanh thu ghi nhận',
            kpi2Value: liveOrderStats.totalRevenueFormatted,
            actionLabel: `Đi tới ${room.shortName}`,
            actionPath: room.linkHref,
          };
      }
    },
    [liveOrderStats],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      setViewportSize({
        width: el.clientWidth || 1360,
        height: el.clientHeight || 760,
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitScale = useMemo(() => {
    const scaleX = (viewportSize.width - 16) / STAGE_WIDTH;
    const scaleY = (viewportSize.height - 16) / STAGE_HEIGHT;
    return Math.max(0.46, Math.min(1.18, Math.min(scaleX, scaleY)));
  }, [viewportSize]);

  const effectiveScale = fitScale * userZoom;

  const visibleRooms = useMemo(() => {
    const codeOrder = new Map<string, number>();
    enabledCodes.forEach((c, idx) => codeOrder.set(c, idx));

    const baseList = DEPARTMENT_3D_CATALOG.filter((item) => codeOrder.has(item.code)).sort(
      (a, b) => (codeOrder.get(a.code) ?? 999) - (codeOrder.get(b.code) ?? 999),
    );

    const q = searchTerm.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.manager.toLowerCase().includes(q),
    );
  }, [enabledCodes, searchTerm]);

  const moveRoomInOrder = useCallback(
    (index: number, direction: -1 | 1) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= enabledCodes.length) return;
      const next = [...enabledCodes];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      persistEnabledCodes(next);
    },
    [enabledCodes, persistEnabledCodes],
  );

  const setRoomAsCenterHero = useCallback(
    (index: number) => {
      const heroTargetIdx = enabledCodes.length >= 7 ? 6 : 0;
      if (index === heroTargetIdx || index < 0 || index >= enabledCodes.length) return;
      const next = [...enabledCodes];
      const temp = next[heroTargetIdx];
      next[heroTargetIdx] = next[index];
      next[index] = temp;
      persistEnabledCodes(next);
    },
    [enabledCodes, persistEnabledCodes],
  );

  const positionedRooms = useMemo(
    () => computeRoomPositions(visibleRooms, trackLengthScale),
    [visibleRooms, trackLengthScale],
  );

  const zSortedRooms = useMemo(
    () => [...positionedRooms].sort((a, b) => a.y - b.y),
    [positionedRooms],
  );

  const centerRoomPoint = useMemo(() => {
    const hero = positionedRooms.find((p) => p.isHero) || positionedRooms[0];
    return hero
      ? { x: hero.x, y: hero.y + 8 }
      : { x: STAGE_WIDTH / 2, y: STAGE_HEIGHT / 2 };
  }, [positionedRooms]);

  // Đường mạch điện 3 làn được cắt ngắn gọn gàng ở khe giữa các tòa nhà (giống hệt An Phú)
  const circuitConnections = useMemo(() => {
    const tracks: Array<{
      id: string;
      points: Point2D[];
      color: string;
      dur: string;
    }> = [];

    if (positionedRooms.length <= 1) return tracks;

    const palette = ['#00E5FF', '#38BDF8', '#0EA5E9', '#22D3EE'];
    const outerRooms = positionedRooms.filter((p) => !p.isHero);

    outerRooms.forEach((curr, idx) => {
      const next = outerRooms[(idx + 1) % outerRooms.length];
      if (!next || curr.room.code === next.room.code) return;
      const [trimmedStart, trimmedEnd] = trimLineSegment(
        { x: curr.x, y: curr.y + 8 },
        { x: next.x, y: next.y + 8 },
        0.34,
        0.34,
      );
      tracks.push({
        id: `ring-${curr.room.code}-${next.room.code}`,
        points: [trimmedStart, trimmedEnd],
        color: palette[idx % palette.length],
        dur: `${(3.6 + (idx % 3) * 0.6).toFixed(1)}s`,
      });
    });

    outerRooms.forEach((item, idx) => {
      if (idx % 2 === 1) {
        const [trimmedStart, trimmedEnd] = trimLineSegment(
          centerRoomPoint,
          { x: item.x, y: item.y + 8 },
          0.36,
          0.34,
        );
        tracks.push({
          id: `hub-${item.room.code}`,
          points: [trimmedStart, trimmedEnd],
          color: '#00E5FF',
          dur: `${(3.2 + (idx % 4) * 0.5).toFixed(1)}s`,
        });
      }
    });

    return tracks;
  }, [positionedRooms, centerRoomPoint]);

  const handleRoomClick = useCallback(
    (item: PositionedRoomItem) => {
      markRoomNotificationsAsRead(item.room.code);
      setActiveNotifRoomCode(item.room.code);
      setSelectedRoom(item.room);
      setFocusedRoomCode((prev) => {
        if (prev === item.room.code) {
          setUserZoom(1);
          setPan({ x: 0, y: 0 });
          return null;
        }
        const targetZoom = 1.15;
        const targetScale = fitScale * targetZoom;
        setUserZoom(targetZoom);
        setPan({
          x: (STAGE_WIDTH / 2 - item.x) * targetScale,
          y: (STAGE_HEIGHT / 2 - item.y) * targetScale,
        });
        return item.room.code;
      });
    },
    [fitScale, markRoomNotificationsAsRead],
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    setIsDragging(true);
    dragMovedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragMovedRef.current = true;
    }
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleStageBackgroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragMovedRef.current) return;
    if ((e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    if (focusedRoomCode || userZoom !== 1 || pan.x !== 0 || pan.y !== 0) {
      setFocusedRoomCode(null);
      setUserZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setUserZoom((z) => Math.max(0.7, Math.min(1.45, +(z + delta).toFixed(2))));
    }
  };

  const activeNotifRoom = useMemo(() => {
    if (!activeNotifRoomCode) return null;
    return DEPARTMENT_3D_CATALOG.find((r) => r.code === activeNotifRoomCode) || null;
  }, [activeNotifRoomCode]);

  const activeRoomNotifs = useMemo(() => {
    if (!activeNotifRoomCode) return [];
    return notificationsByRoom[activeNotifRoomCode] || [];
  }, [activeNotifRoomCode, notificationsByRoom]);

  return (
    <div
      ref={viewportRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={handleStageBackgroundClick}
      onWheel={handleWheel}
      className={`relative w-full h-screen min-h-[680px] overflow-hidden select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 48%, rgba(14, 165, 233, 0.10) 0%, rgba(56, 189, 248, 0.05) 38%, transparent 70%), linear-gradient(180deg, #FFFFFF 0%, #F4F8FD 55%, #EBF2FA 100%)',
      }}
    >
      {/* Nút tìm kiếm nhanh + Sắp xếp vị trí + Hiện thông báo 5s góc trên trái (Giống hệt An Phú) */}
      <div
        data-interactive="true"
        className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2"
      >
        <div className="flex items-center gap-1.5 bg-white/92 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-sm">
          <Search className="text-slate-400 w-3.5 h-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm phòng ban..."
            className="bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-36"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-slate-400 hover:text-slate-600 text-[10px] cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowArrangePanel((v) => !v)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer border ${
            showArrangePanel
              ? 'bg-[#0284C7] text-white border-[#0284C7]'
              : 'bg-white/92 hover:bg-white text-slate-700 border-slate-200/90'
          }`}
          title="Đổi vị trí các phòng ban trên bản đồ 3D"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Sắp xếp chỗ</span>
        </button>

        <button
          type="button"
          onClick={replayFloatingToasts}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer border ${
            showFloatingToasts
              ? 'bg-amber-500 text-white border-amber-500'
              : 'bg-white/92 hover:bg-white text-slate-700 border-slate-200/90'
          }`}
          title="Hiển thị lại các thông báo nổi trên đầu phòng ban trong 5 giây"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>{showFloatingToasts ? 'Đang hiện thông báo (5s)' : 'Hiện thông báo (5s)'}</span>
        </button>
      </div>

      {/* Bảng sắp xếp vị trí các phòng ban trên sơ đồ 3D */}
      {showArrangePanel && (
        <div
          data-interactive="true"
          className="absolute top-14 left-3 z-30 w-[330px] max-w-[calc(100vw-24px)] bg-white/96 backdrop-blur-2xl rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.16)] p-3.5"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                Sắp xếp vị trí trên Bản đồ ({enabledCodes.length})
              </div>
              <div className="text-[10.5px] text-slate-500">
                Vị trí số 7 đặt ở Trung tâm · Đổi chỗ trực tiếp
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => persistEnabledCodes(PRESET_SMALL_6_CODES)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold cursor-pointer"
                title="Khôi phục bố cục 9 phòng ban chuẩn"
              >
                Mặc định
              </button>
              <button
                type="button"
                onClick={() => setShowArrangePanel(false)}
                className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
            {enabledCodes.map((code, idx) => {
              const room = DEPARTMENT_3D_CATALOG.find((r) => r.code === code);
              if (!room) return null;
              const slotLabels = [
                'Vị trí 1 · Cánh Trái',
                'Vị trí 2 · Trên Trái',
                'Vị trí 3 · Đỉnh Trên',
                'Vị trí 4 · Trên Phải',
                'Vị trí 5 · Cánh Phải',
                'Vị trí 6 · Dưới Phải',
                'Vị trí 7 · Trung tâm',
                'Vị trí 8 · Đỉnh Dưới',
                'Vị trí 9 · Dưới Trái',
              ];
              const slotLabel = slotLabels[idx] || `Vị trí #${idx + 1}`;
              const isCenterSlot =
                (enabledCodes.length >= 7 && idx === 6) ||
                (enabledCodes.length < 7 && idx === 0);

              return (
                <div
                  key={code}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                    isCenterSlot
                      ? 'bg-sky-50/90 border-sky-300 text-sky-950'
                      : 'bg-slate-50/80 border-slate-200/80 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={room.imageUrl}
                      alt={room.shortName}
                      className="w-7 h-7 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold truncate text-[11.5px]">{room.shortName}</div>
                      <div className="text-[10px] text-slate-500">{slotLabel}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isCenterSlot && (
                      <button
                        type="button"
                        onClick={() => setRoomAsCenterHero(idx)}
                        className="px-1.5 py-0.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-[#0284C7] text-[10px] font-bold cursor-pointer"
                        title="Đưa phòng này vào giữa bản đồ"
                      >
                        Giữa
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveRoomInOrder(idx, -1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 font-bold cursor-pointer"
                      title="Lên 1 vị trí"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === enabledCodes.length - 1}
                      onClick={() => moveRoomInOrder(idx, 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 font-bold cursor-pointer"
                      title="Xuống 1 vị trí"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cụm nút điều khiển góc trên phải (Cài đặt 9 Phòng + Bản đồ Xe 3D + Số liệu Tổng quan) */}
      <div
        data-interactive="true"
        className="absolute top-3 right-3 z-20 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => router.push('/departments')}
          className="bg-white/92 hover:bg-white backdrop-blur-xl px-3.5 py-1.5 rounded-xl border border-slate-200/90 text-xs font-bold text-slate-700 hover:text-[#0284C7] flex items-center gap-1.5 transition shadow-sm cursor-pointer"
        >
          <SlidersHorizontal className="text-[#0284C7] w-3.5 h-3.5" />
          <span>Cài đặt ({enabledCodes.length})</span>
        </button>

        {onSwitchToFleetMap && (
          <button
            type="button"
            onClick={onSwitchToFleetMap}
            className="bg-white/92 hover:bg-white backdrop-blur-xl px-3.5 py-1.5 rounded-xl border border-sky-200/90 text-xs font-bold text-[#0284C7] hover:bg-sky-50 flex items-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Bản Đồ Đội Xe 3D</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="bg-[#0284C7] hover:bg-[#0369A1] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Số liệu Tổng quan</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* BẢNG SỐ LIỆU TRỰC QUAN BÊN TRÁI MÀN HÌNH (3 Thẻ Tiến Độ Đơn Hàng + Biểu Đồ Doanh Thu + Biểu Đồ Sản Lượng giống hệt An Phú) */}
      {!showArrangePanel && (
        <div
          data-interactive="true"
          className="hidden xl:flex flex-col gap-2.5 absolute top-14 left-3 z-20 w-[306px] max-h-[calc(100vh-128px)] overflow-y-auto no-scrollbar pointer-events-auto pr-0.5"
        >
          {/* Khối 1: 3 Thẻ Tiến độ Đơn hàng */}
          <div className="bg-white/88 backdrop-blur-xl rounded-2xl border border-sky-200/80 shadow-[0_12px_32px_rgba(2,132,199,0.10)] p-3 space-y-2">
            {/* Mục 1: Đơn hàng tiếp nhận */}
            <div
              onClick={() => router.push('/orders')}
              className="group p-2.5 rounded-xl bg-gradient-to-r from-sky-50/90 to-white border border-sky-200/80 hover:border-sky-400 transition cursor-pointer flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                  <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide">
                    1. Đơn hàng tiếp nhận
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">
                  Đang chờ duyệt:{' '}
                  <strong className="text-amber-600">{liveOrderStats.receivedPending} đơn</strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-black text-[#0284C7] leading-none">
                  {liveOrderStats.receivedTotal}
                </div>
                <div className="text-[9.5px] font-bold text-slate-400 mt-0.5">tổng đơn</div>
              </div>
            </div>

            {/* Mục 2: Đơn hàng đã phê duyệt */}
            <div
              onClick={() => router.push('/orders')}
              className="group p-2.5 rounded-xl bg-gradient-to-r from-emerald-50/90 to-white border border-emerald-200/80 hover:border-emerald-400 transition cursor-pointer flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide">
                    2. Đơn đã phê duyệt
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">
                  Tỷ lệ duyệt:{' '}
                  <strong className="text-emerald-600">
                    {liveOrderStats.receivedTotal > 0
                      ? Math.round(
                          (liveOrderStats.approvedTotal / liveOrderStats.receivedTotal) * 100,
                        )
                      : 0}
                    %
                  </strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-black text-emerald-600 leading-none">
                  {liveOrderStats.approvedTotal}
                </div>
                <div className="text-[9.5px] font-bold text-slate-400 mt-0.5">đã duyệt</div>
              </div>
            </div>

            {/* Mục 3: Đơn hàng đã chuyển sang Sản xuất */}
            <div
              onClick={() => router.push('/manufacturing')}
              className="group p-2.5 rounded-xl bg-gradient-to-r from-amber-50/90 to-white border border-amber-200/80 hover:border-amber-400 transition cursor-pointer flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide">
                    3. Đã chuyển sang SX
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">
                  Hoàn thành:{' '}
                  <strong className="text-[#0284C7]">{liveOrderStats.completedTotal} đơn</strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-black text-amber-600 leading-none">
                  {liveOrderStats.inProductionTotal}
                </div>
                <div className="text-[9.5px] font-bold text-slate-400 mt-0.5">đang SX</div>
              </div>
            </div>
          </div>

          {/* Khối 2: Biểu đồ Đường Doanh thu (Đỏ -> Cam -> Xanh lá) */}
          <div className="bg-white/88 backdrop-blur-xl rounded-2xl border border-sky-200/80 shadow-[0_12px_32px_rgba(2,132,199,0.10)] p-3">
            <div className="flex items-center justify-between gap-1 mb-1.5">
              <div>
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-700">
                  Doanh Thu
                </div>
                <div className="text-sm font-black text-emerald-600 leading-tight">
                  {liveOrderStats.totalRevenueFormatted}
                </div>
              </div>

              <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/70">
                {(
                  [
                    { id: 'today', label: 'Hôm nay' },
                    { id: 'week', label: 'Tuần' },
                    { id: 'month', label: 'Tháng' },
                    { id: 'year', label: 'Năm' },
                  ] as Array<{ id: RevenueChartPeriod; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRevenuePeriod(tab.id)}
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold transition cursor-pointer ${
                      revenuePeriod === tab.id
                        ? 'bg-[#0284C7] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const svgW = 268;
              const svgH = 92;
              const padL = 10;
              const padR = 10;
              const padT = 12;
              const padB = 20;
              const chartW = svgW - padL - padR;
              const chartH = svgH - padT - padB;
              const values = revenueChartSeries.map((d) => d.value);
              const maxVal = Math.max(1, ...values);
              const minVal = Math.min(0, ...values);
              const span = Math.max(1, maxVal - minVal);

              const pts = revenueChartSeries.map((d, idx) => {
                const x =
                  padL +
                  (revenueChartSeries.length <= 1
                    ? chartW / 2
                    : (idx / (revenueChartSeries.length - 1)) * chartW);
                const norm = (d.value - minVal) / span;
                const y = padT + chartH - norm * chartH;
                const dotColor =
                  norm >= 0.66 ? '#10B981' : norm >= 0.33 ? '#F59E0B' : '#EF4444';
                return { x, y, label: d.label, value: d.value, dotColor };
              });

              const polylineStr = pts
                .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                .join(' ');
              const areaStr =
                pts.length > 0
                  ? `${pts[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} ${polylineStr} ${pts[
                      pts.length - 1
                    ].x.toFixed(1)},${(padT + chartH).toFixed(1)}`
                  : '';

              return (
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[92px] overflow-visible">
                  <defs>
                    <linearGradient id="revStrokeGradSago" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#EF4444" />
                      <stop offset="50%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                    <linearGradient id="revAreaGradSago" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.26" />
                      <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#EF4444" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {[0, 0.5, 1].map((t, idx) => {
                    const gy = padT + chartH * t;
                    return (
                      <line
                        key={idx}
                        x1={padL}
                        y1={gy}
                        x2={svgW - padR}
                        y2={gy}
                        stroke="#E2E8F0"
                        strokeDasharray="2 2"
                        strokeWidth={0.8}
                      />
                    );
                  })}

                  {areaStr && <polygon points={areaStr} fill="url(#revAreaGradSago)" />}

                  {polylineStr && (
                    <polyline
                      points={polylineStr}
                      fill="none"
                      stroke="url(#revStrokeGradSago)"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {pts.map((p, idx) => (
                    <g key={idx}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={3}
                        fill="#FFFFFF"
                        stroke={p.dotColor}
                        strokeWidth={2}
                      />
                      <text
                        x={p.x}
                        y={svgH - 4}
                        textAnchor="middle"
                        className="fill-slate-500 text-[8.5px] font-bold"
                      >
                        {p.label}
                      </text>
                    </g>
                  ))}
                </svg>
              );
            })()}

            <div className="flex items-center justify-between text-[9.5px] text-slate-500 pt-1 border-t border-slate-100">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Thấp
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Trung bình
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Cao
              </span>
            </div>
          </div>

          {/* Khối 3: Biểu đồ Tròn (Donut) Sản lượng theo Nhóm sản phẩm */}
          <div className="bg-white/88 backdrop-blur-xl rounded-2xl border border-sky-200/80 shadow-[0_12px_32px_rgba(2,132,199,0.10)] p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-700">
                Biểu Đồ Sản Lượng
              </div>
              {selectedVolumeSliceIdx !== null ? (
                <button
                  type="button"
                  onClick={() => setSelectedVolumeSliceIdx(null)}
                  className="text-[9.5px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  Xem tổng ({productVolumeDonut.total.toLocaleString('vi-VN')})
                </button>
              ) : (
                <span className="text-[10px] font-extrabold text-[#0284C7]">
                  Tổng: {productVolumeDonut.total.toLocaleString('vi-VN')} SP
                </span>
              )}
            </div>

            {(() => {
              const activeIdx =
                hoveredVolumeSliceIdx !== null ? hoveredVolumeSliceIdx : selectedVolumeSliceIdx;
              const activeSlice =
                activeIdx !== null ? productVolumeDonut.slices[activeIdx] || null : null;

              const size = 94;
              const r = 34;
              const cx = size / 2;
              const cy = size / 2;
              const circum = 2 * Math.PI * r;
              let accAngle = 0;

              return (
                <>
                  <div className="flex items-center gap-3">
                    <div className="relative w-[94px] h-[94px] shrink-0">
                      <svg
                        viewBox={`0 0 ${size} ${size}`}
                        className="w-full h-full -rotate-90 overflow-visible"
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill="none"
                          stroke="#F1F5F9"
                          strokeWidth={12}
                        />
                        {productVolumeDonut.slices.map((s, idx) => {
                          const frac =
                            productVolumeDonut.total > 0
                              ? s.quantity / productVolumeDonut.total
                              : 0;
                          const dash = frac * circum;
                          const offset = -accAngle * circum;
                          accAngle += frac;
                          const isSelectedOrHovered = activeIdx === idx;
                          const isDimmed = activeIdx !== null && activeIdx !== idx;

                          return (
                            <circle
                              key={idx}
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill="none"
                              stroke={s.color}
                              strokeWidth={isSelectedOrHovered ? 15 : 12}
                              strokeDasharray={`${dash} ${circum}`}
                              strokeDashoffset={offset}
                              opacity={isDimmed ? 0.35 : 1}
                              onMouseEnter={() => setHoveredVolumeSliceIdx(idx)}
                              onMouseLeave={() => setHoveredVolumeSliceIdx(null)}
                              onClick={() =>
                                setSelectedVolumeSliceIdx((prev) =>
                                  prev === idx ? null : idx,
                                )
                              }
                              className="cursor-pointer transition-all duration-200"
                            >
                              <title>{`${s.label}: ${s.quantity.toLocaleString('vi-VN')} SP (${s.percent}%)`}</title>
                            </circle>
                          );
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-1">
                        {activeSlice ? (
                          <>
                            <span
                              className="text-xs font-black leading-none"
                              style={{ color: activeSlice.color }}
                            >
                              {activeSlice.quantity.toLocaleString('vi-VN')}
                            </span>
                            <span className="text-[8.5px] font-extrabold text-slate-600 mt-0.5">
                              {activeSlice.percent}%
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-xs font-black text-slate-800 leading-none">
                              100%
                            </span>
                            <span className="text-[8px] font-bold text-slate-400 mt-0.5">
                              {productVolumeDonut.slices.length} nhóm
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 space-y-1 min-w-0">
                      {productVolumeDonut.slices.map((s, idx) => {
                        const isActive = activeIdx === idx;
                        return (
                          <div
                            key={idx}
                            onMouseEnter={() => setHoveredVolumeSliceIdx(idx)}
                            onMouseLeave={() => setHoveredVolumeSliceIdx(null)}
                            onClick={() =>
                              setSelectedVolumeSliceIdx((prev) => (prev === idx ? null : idx))
                            }
                            className={`flex items-center justify-between gap-1 text-[10px] px-1.5 py-0.5 rounded-md cursor-pointer transition ${
                              isActive
                                ? 'bg-sky-50 ring-1 ring-sky-300 font-extrabold'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-xs shrink-0"
                                style={{ backgroundColor: s.color }}
                              />
                              <span className="text-slate-700 font-semibold truncate">
                                {s.label}
                              </span>
                            </div>
                            <span className="text-slate-900 font-extrabold shrink-0">
                              {isActive
                                ? `${s.quantity.toLocaleString('vi-VN')} (${s.percent}%)`
                                : `${s.percent}%`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {activeSlice && (
                    <div
                      className="mt-2 px-2.5 py-1.5 rounded-xl border text-[10.5px] flex items-center justify-between gap-2 transition-all"
                      style={{
                        backgroundColor: `${activeSlice.color}12`,
                        borderColor: `${activeSlice.color}45`,
                      }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: activeSlice.color }}
                        />
                        <span className="font-bold text-slate-800 truncate">
                          {activeSlice.label}
                        </span>
                      </div>
                      <div className="shrink-0 font-extrabold text-slate-900">
                        {activeSlice.quantity.toLocaleString('vi-VN')} SP{' '}
                        <span
                          className="ml-1 px-1.5 py-0.2 rounded text-[9.5px] text-white"
                          style={{ backgroundColor: activeSlice.color }}
                        >
                          {activeSlice.percent}%
                        </span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* SÂN KHẤU 3D CHÍNH GIỮA — NỀN TRẮNG XANH ICE-BLUE & LƯỚI HÌNH THOI 9 PHÒNG BAN CHUẨN AN PHÚ */}
      <div
        className="absolute left-1/2 top-1/2 origin-center transition-transform duration-300 ease-out"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${effectiveScale})`,
        }}
      >
        <svg
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="openSpacePool" cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
              <stop offset="48%" stopColor="#0EA5E9" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>

            <filter id="cyberGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Lưới Isometric không gian mở */}
          <OpenSpaceNeonGrid />

          {/* Các đường mạch điện năng lượng 3 làn đã cắt gọn ở khe giữa các tòa nhà */}
          {circuitConnections.map((track) => (
            <CyberCircuitTrack
              key={track.id}
              id={track.id}
              points={track.points}
              color={track.color}
              dur={track.dur}
            />
          ))}
        </svg>

        {/* CÁC MÔ HÌNH PHÒNG BAN 3D NỔI TRỰC TIẾP TRÊN SÀN */}
        {zSortedRooms.map((item) => {
          const { room, x, y, width, height, isHero, stepNum } = item;
          const isHovered = hoveredRoomCode === room.code;
          const isSelected = selectedRoom?.code === room.code;
          const isFocused = focusedRoomCode === room.code;
          const isDimmed = focusedRoomCode !== null && !isFocused;

          const effectiveInfo = getEffectiveRoomInfo(room);
          const unreadList = getUnreadNotifsForRoom(room.code);
          const unreadCount = unreadList.length;
          const primaryNotif = unreadList[0] || (notificationsByRoom[room.code] || [])[0];
          const isEditingThisRoom = editingDeptRoomCode === room.code;

          return (
            <div
              key={room.code}
              data-interactive="true"
              onMouseEnter={() => setHoveredRoomCode(room.code)}
              onMouseLeave={() => setHoveredRoomCode(null)}
              onClick={() => handleRoomClick(item)}
              style={{
                left: x,
                top: y,
                width,
                height,
                zIndex: isEditingThisRoom
                  ? 480
                  : isFocused
                    ? 360
                    : isHovered
                      ? 330
                      : Math.round(y),
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300 ${
                isDimmed ? 'opacity-40 scale-95' : 'opacity-100'
              } ${
                isFocused
                  ? 'scale-108 -translate-y-[54%]'
                  : isHovered
                    ? 'scale-105 -translate-y-[53%]'
                    : ''
              }`}
            >
              {/* Hộp nổi Thông báo Messenger + Tên Phòng Ban + Trưởng Phòng (TP:) phía trên tòa nhà */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1 pointer-events-auto">
                {/* 1. Bong bóng thông báo nổi trong 5 giây đầu, sau 5 giây tự động thu gọn thành số +1 trên biển tên */}
                {showFloatingToasts && primaryNotif && unreadCount > 0 && (
                  <button
                    type="button"
                    key={`toast-${room.code}-${toastCycleKey}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      markRoomNotificationsAsRead(room.code);
                      setActiveNotifRoomCode(room.code);
                      setSelectedRoom(room);
                    }}
                    style={{
                      animation: 'sagoToastPop 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className={`group/notif relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl backdrop-blur-2xl border transition-all duration-200 cursor-pointer max-w-[245px] overflow-hidden ${
                      isFocused || activeNotifRoomCode === room.code
                        ? 'bg-slate-900/90 text-white border-sky-400/90 shadow-[0_12px_30px_rgba(2,132,199,0.40)] scale-105'
                        : 'bg-slate-900/80 hover:bg-slate-900/92 text-white border-white/25 shadow-[0_10px_28px_rgba(15,23,42,0.32)]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-white shadow-sm relative"
                      style={{ backgroundColor: primaryNotif.accentColor }}
                    >
                      <Bell className="w-3 h-3 animate-bounce" />
                      <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-md bg-rose-500 text-[9px] font-black text-white flex items-center justify-center border border-slate-900">
                        {unreadCount}
                      </span>
                    </span>

                    <div className="text-left min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-sky-300 truncate">
                          {primaryNotif.categoryLabel}
                        </span>
                        <span className="text-[8.5px] text-slate-300 shrink-0">5s</span>
                      </div>
                      <div className="text-[10.5px] font-bold text-white truncate leading-snug">
                        {primaryNotif.title}
                      </div>
                    </div>

                    <span
                      style={{
                        animation: 'sagoToastProgress 5s linear forwards',
                      }}
                      className="absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400"
                    />
                  </button>
                )}

                {/* 2. Biển tên phòng ban + Số thứ tự 1..9 + Huy hiệu +1 thông báo + Nút Đổi Tên Phòng Ban */}
                <div className="flex flex-col items-center gap-0.5">
                  <div
                    className={`px-3 py-1 rounded-xl text-[11.5px] font-extrabold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                      isFocused || isSelected || isHovered
                        ? 'bg-[#0284C7] text-white shadow-[0_6px_18px_rgba(2,132,199,0.42)] scale-105'
                        : 'bg-white/95 text-slate-800 border border-sky-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.10)]'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-4.5 h-4.5 rounded-md text-[10px] font-black shrink-0 ${
                        isFocused || isSelected || isHovered
                          ? 'bg-white text-[#0284C7]'
                          : isHero
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-sky-100 text-[#0284C7]'
                      }`}
                    >
                      {stepNum}
                    </span>
                    <span>{effectiveInfo.shortName}</span>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          markRoomNotificationsAsRead(room.code);
                          setActiveNotifRoomCode(room.code);
                          setSelectedRoom(room);
                        }}
                        title={`Có ${unreadCount} thông báo mới — Nhấn để xem`}
                        className="ml-0.5 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-rose-500 to-orange-500 text-white text-[10px] font-black shadow-sm flex items-center gap-0.5 animate-pulse cursor-pointer"
                      >
                        <span>+{unreadCount}</span>
                      </button>
                    )}

                    {/* Nút bút chì mở menu Đổi tên phòng ban từ danh sách Doanh nghiệp */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingDeptRoomCode((prev) =>
                          prev === room.code ? null : room.code,
                        );
                        setCustomDeptNameInput(effectiveInfo.shortName);
                        setCustomManagerInput(effectiveInfo.manager);
                      }}
                      title="Đổi tên phòng ban & Chọn trưởng phòng trực tiếp"
                      className={`ml-0.5 w-4.5 h-4.5 rounded-md flex items-center justify-center transition cursor-pointer ${
                        isFocused || isSelected || isHovered
                          ? 'bg-white/20 hover:bg-white/35 text-white'
                          : 'bg-slate-100 hover:bg-sky-100 text-slate-500 hover:text-[#0284C7]'
                      }`}
                    >
                      <Pencil className="w-2.5 h-2.5" />
                    </button>
                  </div>

                  {/* Nhãn Trưởng Phòng (TP: ...) hiển thị trực tiếp ngay dưới tên phòng ban giống An Phú */}
                  <div className="px-2.5 py-0.5 rounded-lg bg-sky-950/85 backdrop-blur-md text-white text-[10px] font-semibold whitespace-nowrap shadow-xs flex items-center gap-1 border border-white/20">
                    <User className="text-sky-300 w-2.5 h-2.5" />
                    <span className="text-sky-200">TP:</span>
                    <strong className="font-bold text-white">{effectiveInfo.manager}</strong>
                  </div>
                </div>

                {/* 3. Menu chọn nhanh Phòng ban từ Danh sách Phòng ban của Doanh nghiệp */}
                {isEditingThisRoom && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 w-[265px] max-w-[calc(100vw-24px)] bg-white/98 backdrop-blur-2xl rounded-2xl border border-sky-200 shadow-[0_20px_50px_rgba(15,23,42,0.28)] p-3 text-left z-50"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div>
                        <div className="text-[11px] font-extrabold text-slate-900">
                          Chọn phòng ban doanh nghiệp
                        </div>
                        <div className="text-[9.5px] text-slate-500">
                          Tự động cập nhật tên &amp; Trưởng phòng
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingDeptRoomCode(null)}
                        className="w-5 h-5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    <div className="mt-2 max-h-40 overflow-y-auto space-y-1 pr-0.5">
                      {enterpriseDepartments.map((dept) => {
                        const isCurrent =
                          effectiveInfo.name.toLowerCase() === dept.name.toLowerCase() ||
                          effectiveInfo.shortName.toLowerCase() === dept.shortName.toLowerCase();
                        return (
                          <button
                            key={dept.key}
                            type="button"
                            onClick={() => applyDepartmentToRoom(room.code, dept)}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-left transition flex items-center justify-between gap-2 cursor-pointer border ${
                              isCurrent
                                ? 'bg-sky-50 border-sky-300 text-sky-950'
                                : 'bg-slate-50/70 hover:bg-sky-50/50 border-slate-200/70 text-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold truncate">{dept.name}</div>
                              <div className="text-[9.5px] text-slate-500 truncate">
                                TP: <strong className="text-slate-700">{dept.manager}</strong>
                              </div>
                            </div>
                            {isCurrent && (
                              <span className="text-[9.5px] font-extrabold text-[#0284C7] shrink-0">
                                Đang chọn
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Tùy chỉnh tự nhập tên phòng & tên trưởng phòng */}
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[9.5px] font-bold text-slate-500 uppercase">
                        Hoặc nhập tên tùy chỉnh:
                      </div>
                      <input
                        type="text"
                        value={customDeptNameInput}
                        onChange={(e) => setCustomDeptNameInput(e.target.value)}
                        placeholder="Tên phòng ban..."
                        className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 focus:border-[#0284C7] focus:outline-none text-slate-800"
                      />
                      <input
                        type="text"
                        value={customManagerInput}
                        onChange={(e) => setCustomManagerInput(e.target.value)}
                        placeholder="Tên Trưởng phòng..."
                        className="w-full px-2 py-1 text-[11px] rounded-lg border border-slate-200 focus:border-[#0284C7] focus:outline-none text-slate-800"
                      />
                      <div className="flex items-center justify-between gap-1.5 pt-1">
                        {effectiveInfo.isCustomized && (
                          <button
                            type="button"
                            onClick={() => resetRoomDeptOverride(room.code)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold cursor-pointer"
                          >
                            Khôi phục gốc
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const cleanName =
                              customDeptNameInput.trim() || effectiveInfo.shortName;
                            const cleanMgr =
                              customManagerInput.trim() || effectiveInfo.manager;
                            applyDepartmentToRoom(room.code, {
                              key: `custom-${room.code}`,
                              name: cleanName,
                              shortName: cleanName,
                              manager: cleanMgr,
                              staffCount: effectiveInfo.staffCount,
                            });
                          }}
                          className="ml-auto px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-[10.5px] font-bold cursor-pointer"
                        >
                          Lưu thay đổi
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Đế hào quang dịu nhẹ dưới chân tòa nhà */}
              <div
                className={`absolute left-1/2 bottom-3 -translate-x-1/2 rounded-full blur-xl transition-all duration-300 pointer-events-none ${
                  isHero
                    ? 'w-4/5 h-10 bg-sky-400/30'
                    : isFocused || isHovered
                      ? 'w-3/4 h-8 bg-sky-400/28'
                      : 'w-2/3 h-6 bg-sky-300/15'
                }`}
              />

              {/* Hình ảnh 3D phòng ban */}
              <img
                src={room.imageUrl}
                alt={room.name}
                draggable={false}
                className="relative z-10 w-full h-full object-contain select-none pointer-events-none"
                style={{
                  filter:
                    isFocused || isHovered
                      ? 'drop-shadow(0 18px 28px rgba(2, 132, 199, 0.28))'
                      : 'drop-shadow(0 12px 20px rgba(15, 23, 42, 0.14))',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* HỘP THOẠI THÔNG BÁO PHÒNG BAN KIỂU MESSENGER (Khi nhấn vào thông báo hoặc tòa nhà) */}
      {activeNotifRoom && (
        <div
          data-interactive="true"
          className="absolute bottom-14 left-3 z-30 w-[370px] max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-2xl rounded-2xl border border-sky-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.22)] overflow-hidden flex flex-col"
        >
          <div className="p-3 bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 p-1">
                <img
                  src={activeNotifRoom.imageUrl}
                  alt={activeNotifRoom.shortName}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                    Thông báo &amp; Tác vụ Phòng ban
                  </span>
                </div>
                <h4 className="text-xs font-extrabold text-white truncate">
                  {getEffectiveRoomInfo(activeNotifRoom).name}
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveNotifRoomCode(null)}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 space-y-2 max-h-[310px] overflow-y-auto bg-slate-50/70">
            {activeRoomNotifs.map((notif) => {
              const isUnread = !readNotificationIds.includes(notif.id);
              return (
                <div
                  key={notif.id}
                  onClick={() => markNotificationAsRead(notif)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isUnread
                      ? 'bg-white border-sky-300 shadow-sm ring-1 ring-sky-200/70'
                      : 'bg-white/80 border-slate-200/80 opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded-md text-[9.5px] font-extrabold uppercase tracking-wider text-white"
                      style={{ backgroundColor: notif.accentColor }}
                    >
                      {notif.categoryLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {notif.timeLabel}
                      </span>
                      {isUnread && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                    </div>
                  </div>

                  <div className="text-xs font-extrabold text-slate-900 mt-1.5 leading-snug">
                    {notif.title}
                  </div>

                  <div className="text-[11.5px] text-slate-600 mt-1 leading-relaxed">
                    {notif.detailContent}
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    <span className="text-[10.5px] text-slate-400">
                      {isUnread ? 'Nhấn để đánh dấu đã đọc' : 'Đã xem chi tiết'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markNotificationAsRead(notif);
                        router.push(notif.linkHref);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0284C7] hover:text-[#0369A1] cursor-pointer"
                    >
                      <span>Mở trang xử lý</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-2.5 border-t border-slate-200/80 bg-white flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Trưởng phòng:{' '}
              <strong className="text-slate-800">
                {getEffectiveRoomInfo(activeNotifRoom).manager}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => router.push(activeNotifRoom.linkHref)}
              className="px-3 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>Đi tới {getEffectiveRoomInfo(activeNotifRoom).shortName}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Ngăn kéo thông tin chi tiết bên phải khi Click vào 1 phòng ban 3D (Giống hệt An Phú) */}
      {selectedRoom && (
        <aside
          data-interactive="true"
          className="absolute top-14 right-3 bottom-4 w-[350px] max-w-[calc(100vw-24px)] z-30 bg-white/98 backdrop-blur-2xl rounded-2xl border border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden"
        >
          {(() => {
            const effectiveSelected = getEffectiveRoomInfo(selectedRoom);
            const live = getLiveRoomMetrics(selectedRoom);
            const statusColor =
              selectedRoom.slaStatus === 'red'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : selectedRoom.slaStatus === 'yellow'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            const StatusIcon =
              selectedRoom.slaStatus === 'red'
                ? AlertTriangle
                : selectedRoom.slaStatus === 'yellow'
                  ? Clock
                  : CheckCircle2;

            return (
              <>
                <div className="p-3.5 border-b border-slate-100 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#0284C7]">
                      {selectedRoom.divisionLabel}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {effectiveSelected.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-3.5 space-y-3.5 overflow-y-auto flex-1">
                  <div className="relative h-44 overflow-hidden rounded-xl bg-gradient-to-b from-sky-50/60 to-slate-100/80 border border-slate-200/70 flex items-center justify-center p-2 pt-7">
                    <span
                      className={`absolute top-2 right-2 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold border ${statusColor}`}
                    >
                      <StatusIcon className="w-3 h-3" />
                      <span>{selectedRoom.badgeText}</span>
                    </span>
                    <img
                      src={selectedRoom.imageUrl}
                      alt={effectiveSelected.name}
                      className="h-32 max-h-full max-w-full object-contain drop-shadow-md select-none"
                    />
                  </div>

                  {/* Khu vực Đổi Tên Phòng Ban Chọn Từ Doanh Nghiệp & Tự Động Hiển Thị Trưởng Phòng */}
                  <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200/90 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-extrabold text-[#0284C7] uppercase tracking-wider flex items-center gap-1">
                        <Pencil className="w-3 h-3" />
                        <span>Đổi phòng ban doanh nghiệp</span>
                      </label>
                      {effectiveSelected.isCustomized && (
                        <button
                          type="button"
                          onClick={() => resetRoomDeptOverride(selectedRoom.code)}
                          className="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Mặc định
                        </button>
                      )}
                    </div>

                    <select
                      value={
                        enterpriseDepartments.find(
                          (d) =>
                            d.name.toLowerCase() === effectiveSelected.name.toLowerCase() ||
                            d.shortName.toLowerCase() ===
                              effectiveSelected.shortName.toLowerCase(),
                        )?.key || ''
                      }
                      onChange={(e) => {
                        const chosen = enterpriseDepartments.find(
                          (d) => d.key === e.target.value,
                        );
                        if (chosen) {
                          applyDepartmentToRoom(selectedRoom.code, chosen);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white rounded-lg border border-sky-300 focus:border-[#0284C7] focus:outline-none cursor-pointer"
                    >
                      <option value="" disabled>
                        -- Chọn phòng ban của doanh nghiệp --
                      </option>
                      {enterpriseDepartments.map((dept) => (
                        <option key={dept.key} value={dept.key}>
                          {dept.name} (TP: {dept.manager})
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center justify-between pt-1 border-t border-sky-200/70 text-xs">
                      <span className="text-slate-600 font-semibold flex items-center gap-1">
                        <User className="text-[#0284C7] w-3.5 h-3.5" />
                        <span>Trưởng phòng:</span>
                      </span>
                      <strong className="text-[#0284C7] text-xs font-extrabold">
                        {effectiveSelected.manager}
                      </strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedRoom.roleSummary}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[10.5px] text-slate-500 font-semibold">
                        {live.kpi1Label}
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 mt-0.5">
                        {live.kpi1Value}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[10.5px] text-slate-500 font-semibold">
                        {live.kpi2Label}
                      </div>
                      <div className="text-xs font-extrabold text-[#0284C7] mt-0.5">
                        {live.kpi2Value}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Trưởng phòng:</span>
                      <strong className="text-slate-800">{effectiveSelected.manager}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Định biên nhân sự:</span>
                      <strong className="text-slate-800">
                        {effectiveSelected.staffCount} nhân sự
                      </strong>
                    </div>
                  </div>

                  {(notificationsByRoom[selectedRoom.code] || []).length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Bell className="text-[#0284C7] w-3.5 h-3.5" />
                          <span>Tác vụ &amp; Thông báo gần đây</span>
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          Đã xem
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                        {(notificationsByRoom[selectedRoom.code] || [])
                          .slice(0, 4)
                          .map((notif) => (
                            <div
                              key={notif.id}
                              onClick={() => router.push(notif.linkHref)}
                              className="p-2 rounded-lg bg-white border border-slate-200/80 hover:border-sky-300 transition cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className="px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold text-white"
                                  style={{ backgroundColor: notif.accentColor }}
                                >
                                  {notif.categoryLabel}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {notif.timeLabel}
                                </span>
                              </div>
                              <div className="text-[11px] font-bold text-slate-800 mt-1 leading-snug">
                                {notif.title}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3.5 border-t border-slate-100 bg-slate-50/60 space-y-2">
                  <button
                    type="button"
                    onClick={() => setActiveNotifRoomCode(selectedRoom.code)}
                    className="w-full py-2 px-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>
                      Xem thông báo {effectiveSelected.shortName} (
                      {(notificationsByRoom[selectedRoom.code] || []).length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(live.actionPath)}
                    className="w-full py-2 px-3.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                  >
                    <span>{live.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            );
          })()}
        </aside>
      )}

      {/* Thanh thu phóng toàn cảnh gọn gàng ở chính giữa đáy màn hình */}
      <div
        data-interactive="true"
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/95 backdrop-blur-xl px-2 py-1 rounded-xl border border-slate-200/90 shadow-md"
      >
        <button
          type="button"
          onClick={() => setUserZoom((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
          title="Thu nhỏ"
          className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
        >
          -
        </button>
        <button
          type="button"
          onClick={() => {
            setFocusedRoomCode(null);
            setUserZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title="Đặt lại góc nhìn chuẩn (100%)"
          className="px-2 h-6 rounded-lg text-slate-700 hover:text-[#0284C7] hover:bg-sky-50 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
          <span>{Math.round(userZoom * 100)}%</span>
        </button>
        <button
          type="button"
          onClick={() => setUserZoom((z) => Math.min(1.45, +(z + 0.1).toFixed(2)))}
          title="Phóng to"
          className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
        >
          +
        </button>
      </div>

      {/* Keyframe cho hiệu ứng thông báo 5s giống hệt An Phú */}
      <style jsx>{`
        @keyframes sagoToastPop {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes sagoToastProgress {
          0% {
            width: 100%;
          }
          100% {
            width: 0%;
          }
        }
      `}</style>
    </div>
  );
}
