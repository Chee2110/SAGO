export interface DeptActivityEvent {
  id: string;
  roomCode: string;
  deptName: string;
  categoryLabel: string;
  title: string;
  accentColor: string;
  createdAt: number;
}

const CHANNEL_NAME = 'sago_dept_activity_channel';
const PENDING_STORAGE_KEY = 'sago_dept_pending_popups';
const UNREAD_COUNTS_STORAGE_KEY = 'sago_dept_unread_counts';

export const SAMPLE_DEPT_ACTIVITIES: Array<
  Omit<DeptActivityEvent, 'id' | 'createdAt'>
> = [
  {
    roomCode: 'PHONG_KINH_DOANH',
    deptName: 'Phòng Kinh doanh',
    categoryLabel: 'Đơn hàng mới',
    title: 'Đơn hàng mới #SO-2611-108 • Coteccons (485 Tr.đ)',
    accentColor: '#10B981',
  },
  {
    roomCode: 'NHA_MAY_SAN_XUAT',
    deptName: 'Nhà máy',
    categoryLabel: 'Lệnh sản xuất mới',
    title: 'Khởi chạy lệnh SX #LSX-412 • 35 tấn kết cấu thép',
    accentColor: '#0284C7',
  },
  {
    roomCode: 'PHONG_KY_THUAT',
    deptName: 'Phòng Kỹ thuật',
    categoryLabel: 'Bản vẽ & BOM',
    title: 'Hoàn tất bóc tách BOM #BV-509 • KCN Bắc Thăng Long',
    accentColor: '#6366F1',
  },
  {
    roomCode: 'KHO_XUAT_HANG',
    deptName: 'Kho Xuất hàng',
    categoryLabel: 'Xuất bến TMS',
    title: 'Xe 29H-682.19 vừa xuất kho giao 24 tấn thép đi Hải Phòng',
    accentColor: '#F59E0B',
  },
  {
    roomCode: 'PHONG_KHO',
    deptName: 'Kho & Logistics',
    categoryLabel: 'Nhập kho vật tư',
    title: 'Nhập kho 420 tấm thép SS400 vào kệ A2-08',
    accentColor: '#0891B2',
  },
  {
    roomCode: 'PHONG_SAN_XUAT',
    deptName: 'Xưởng Sản xuất',
    categoryLabel: 'Hoàn thành gia công',
    title: 'Tổ máy CNC #02 hoàn tất cắt laser lô #LOT-219 (100%)',
    accentColor: '#EA580C',
  },
  {
    roomCode: 'PHONG_KE_TOAN',
    deptName: 'Phòng Kế toán',
    categoryLabel: 'Xác nhận thanh toán',
    title: 'Đã nhận thanh toán đợt 1 (320 Tr.đ) đơn #SO-2611-102',
    accentColor: '#2563EB',
  },
  {
    roomCode: 'PHONG_MUA_HANG',
    deptName: 'Phòng Mua hàng',
    categoryLabel: 'Đặt hàng NCC',
    title: 'Phát hành đơn mua #PO-815 • Sơn tĩnh điện Jotun',
    accentColor: '#9333EA',
  },
  {
    roomCode: 'PHONG_GIAM_DOC',
    deptName: 'Phòng Giám đốc',
    categoryLabel: 'Phê duyệt tờ trình',
    title: 'Đã ký duyệt khung giá ưu đãi Dự án Hòa Phát Dung Quất',
    accentColor: '#E11D48',
  },
];

export function emitDeptActivity(
  payload: Omit<DeptActivityEvent, 'id' | 'createdAt'>,
): DeptActivityEvent {
  const fullEvent: DeptActivityEvent = {
    ...payload,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(PENDING_STORAGE_KEY);
      const list: DeptActivityEvent[] = raw ? JSON.parse(raw) : [];
      const next = [...list.slice(-14), fullEvent];
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }

    try {
      window.dispatchEvent(
        new CustomEvent('sago-dept-activity', { detail: fullEvent }),
      );
    } catch {
      // ignore
    }

    try {
      if ('BroadcastChannel' in window) {
        const bc = new BroadcastChannel(CHANNEL_NAME);
        bc.postMessage(fullEvent);
        bc.close();
      }
    } catch {
      // ignore
    }
  }

  return fullEvent;
}

export function consumePendingDeptActivities(): DeptActivityEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_STORAGE_KEY);
    if (!raw) return [];
    localStorage.removeItem(PENDING_STORAGE_KEY);
    const parsed: DeptActivityEvent[] = JSON.parse(raw);
    const now = Date.now();
    // Chỉ giữ các thông báo phát sinh trong vòng 2 phút gần nhất
    return Array.isArray(parsed)
      ? parsed.filter((ev) => now - ev.createdAt < 120_000)
      : [];
  } catch {
    return [];
  }
}

export function loadDeptUnreadCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(UNREAD_COUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveDeptUnreadCounts(counts: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(UNREAD_COUNTS_STORAGE_KEY, JSON.stringify(counts));
  } catch {
    // ignore
  }
}

