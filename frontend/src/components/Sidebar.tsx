'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getStoredUser, clearAuth } from '../lib/api';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  ShoppingCart,
  Package,
  ShoppingBag,
  Boxes,
  Truck,
  ScanLine,
  Factory,
  Wallet,
  Settings,
  BookOpen,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';

interface ItemColorTheme {
  accent: string;
  bgSoft: string;
  borderSoft: string;
  glow: string;
}

interface SubMenuItem {
  label: string;
  href: string;
}

interface MenuItem {
  id: string;
  label: string;
  href: string;
  matchPaths: string[];
  icon: LucideIcon;
  badge?: string;
  theme: ItemColorTheme;
  subItems: SubMenuItem[];
}

interface MenuGroup {
  group: string;
  groupColor: string;
  items: MenuItem[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    group: 'TỔNG QUAN',
    groupColor: '#2563EB',
    items: [
      {
        id: 'overview',
        label: 'Tổng quan & Báo cáo',
        href: '/',
        matchPaths: ['/', '/dashboard', '/departments', '/reports', '/analytics'],
        icon: LayoutDashboard,
        theme: {
          accent: '#2563EB',
          bgSoft: '#EFF6FF',
          borderSoft: '#BFDBFE',
          glow: 'rgba(37, 99, 235, 0.22)',
        },
        subItems: [
          { label: 'Bản đồ 9 phòng ban', href: '/' },
          { label: 'Số liệu tổng quan', href: '/dashboard' },
          { label: 'Sơ đồ phòng ban', href: '/departments' },
          { label: 'Báo cáo chung', href: '/reports' },
          { label: 'Báo cáo giao hàng', href: '/reports/logistics' },
          { label: 'Báo cáo vận hành', href: '/reports/operations' },
          { label: 'Báo cáo môi trường', href: '/analytics/esg' },
        ],
      },
      {
        id: 'assistant',
        label: 'Trợ lý & Tin nhắn',
        href: '/copilot',
        matchPaths: ['/copilot', '/chat', '/notifications'],
        icon: MessageSquare,
        theme: {
          accent: '#3B82F6',
          bgSoft: '#EFF6FF',
          borderSoft: '#BFDBFE',
          glow: 'rgba(59, 130, 246, 0.22)',
        },
        subItems: [
          { label: 'Trợ lý hỏi đáp', href: '/copilot' },
          { label: 'Nhắn tin nội bộ', href: '/chat' },
          { label: 'Thông báo', href: '/notifications' },
        ],
      },
    ],
  },
  {
    group: 'BÁN HÀNG',
    groupColor: '#0284C7',
    items: [
      {
        id: 'customers',
        label: 'Khách hàng',
        href: '/crm/customers',
        matchPaths: ['/crm', '/portal/customer', '/portal/rma'],
        icon: Users,
        theme: {
          accent: '#4F46E5',
          bgSoft: '#EEF2FF',
          borderSoft: '#C7D2FE',
          glow: 'rgba(79, 70, 229, 0.22)',
        },
        subItems: [
          { label: 'Danh sách khách hàng', href: '/crm/customers' },
          { label: 'Danh sách báo giá', href: '/crm/quotes' },
          { label: 'Tạo báo giá mới', href: '/crm/quotes/create' },
          { label: 'Trang cho khách xem', href: '/portal/customer' },
          { label: 'Đổi trả & bảo hành', href: '/portal/rma' },
        ],
      },
      {
        id: 'orders',
        label: 'Đơn hàng',
        href: '/orders',
        matchPaths: ['/orders'],
        icon: ShoppingCart,
        theme: {
          accent: '#0284C7',
          bgSoft: '#F0F9FF',
          borderSoft: '#BAE6FD',
          glow: 'rgba(2, 132, 199, 0.22)',
        },
        subItems: [
          { label: 'Danh sách đơn hàng', href: '/orders' },
          { label: 'Duyệt đơn hàng', href: '/orders?status=PENDING_REVIEW' },
          { label: 'Tạo đơn hàng mới', href: '/orders/create' },
          { label: 'Tách / gộp đơn', href: '/orders/split-merge' },
        ],
      },
      {
        id: 'products',
        label: 'Hàng hóa',
        href: '/products',
        matchPaths: ['/products'],
        icon: Package,
        theme: {
          accent: '#0D9488',
          bgSoft: '#F0FDFA',
          borderSoft: '#99F6E4',
          glow: 'rgba(13, 148, 136, 0.22)',
        },
        subItems: [
          { label: 'Danh sách hàng hóa', href: '/products' },
          { label: 'Thêm hàng hóa mới', href: '/products/new' },
          { label: 'Nhập kho hàng hóa', href: '/products/inbound' },
        ],
      },
    ],
  },
  {
    group: 'MUA HÀNG & KHO',
    groupColor: '#0891B2',
    items: [
      {
        id: 'procurement',
        label: 'Mua hàng & Nhà cung cấp',
        href: '/procurement',
        matchPaths: ['/procurement', '/srm', '/portal/vendor'],
        icon: ShoppingBag,
        theme: {
          accent: '#0EA5E9',
          bgSoft: '#F0F9FF',
          borderSoft: '#BAE6FD',
          glow: 'rgba(14, 165, 233, 0.22)',
        },
        subItems: [
          { label: 'Tổng quan mua hàng', href: '/procurement' },
          { label: 'Phiếu đề nghị mua', href: '/procurement/requests' },
          { label: 'Đơn đặt mua hàng', href: '/procurement/orders' },
          { label: 'Hợp đồng mua hàng', href: '/procurement/contracts' },
          { label: 'Kiểm tra hóa đơn', href: '/procurement/ocr-matching' },
          { label: 'Nhà cung cấp', href: '/srm/suppliers' },
          { label: 'Hỏi giá / Đấu thầu', href: '/srm/rfq' },
          { label: 'Trang cho nhà cung cấp', href: '/portal/vendor' },
        ],
      },
      {
        id: 'inventory',
        label: 'Kho hàng',
        href: '/inventory',
        matchPaths: ['/inventory', '/pda'],
        icon: Boxes,
        theme: {
          accent: '#0891B2',
          bgSoft: '#ECFEFF',
          borderSoft: '#A5F3FC',
          glow: 'rgba(8, 145, 178, 0.22)',
        },
        subItems: [
          { label: 'Tổng quan kho', href: '/inventory' },
          { label: 'Số lượng tồn kho', href: '/inventory/stock' },
          { label: 'Nhập kho', href: '/inventory/inbound' },
          { label: 'Xuất kho', href: '/inventory/outbound' },
          { label: 'Kiểm kê kho', href: '/inventory/stocktaking' },
          { label: 'Chuyển kho', href: '/inventory/transfers' },
          { label: 'Sơ đồ vị trí kệ', href: '/inventory/slotting' },
          { label: 'Thanh nhôm/thép cắt dư', href: '/inventory/off-cuts' },
          { label: 'Chi phí kho', href: '/inventory/costs' },
          { label: 'Dự báo cần nhập thêm', href: '/inventory/forecast-ai' },
          { label: 'Quét mã vạch', href: '/pda/scan' },
          { label: 'Nhập hàng bằng quét mã', href: '/pda/inbound' },
          { label: 'Lấy hàng bằng quét mã', href: '/pda/pick' },
        ],
      },
      {
        id: 'delivery',
        label: 'Giao hàng & Xe',
        href: '/trips',
        matchPaths: ['/trips', '/fleet'],
        icon: Truck,
        theme: {
          accent: '#D97706',
          bgSoft: '#FFFBEB',
          borderSoft: '#FDE68A',
          glow: 'rgba(217, 119, 6, 0.22)',
        },
        subItems: [
          { label: 'Danh sách chuyến xe', href: '/trips' },
          { label: 'Tạo chuyến xe mới', href: '/trips/create' },
          { label: 'Theo dõi vị trí xe', href: '/trips/map-tracking' },
          { label: 'Xác nhận đã giao hàng', href: '/trips/pod' },
          { label: 'Tính tiền cước xe', href: '/trips/reconciliation' },
          { label: 'Danh sách xe tải', href: '/fleet/vehicles' },
          { label: 'Danh sách tài xế', href: '/fleet/drivers' },
          { label: 'Bảng giá cước xe', href: '/fleet/tariffs' },
        ],
      },
    ],
  },
  {
    group: 'BẢN VẼ & SẢN XUẤT',
    groupColor: '#059669',
    items: [
      {
        id: 'drawings',
        label: 'Đọc bản vẽ AI',
        href: '/drawings',
        matchPaths: ['/drawings'],
        icon: ScanLine,
        badge: 'AI',
        theme: {
          accent: '#6366F1',
          bgSoft: '#EEF2FF',
          borderSoft: '#C7D2FE',
          glow: 'rgba(99, 102, 241, 0.22)',
        },
        subItems: [],
      },
      {
        id: 'production',
        label: 'Sản xuất & Chất lượng',
        href: '/manufacturing',
        matchPaths: ['/manufacturing', '/planning', '/shopfloor', '/quality', '/maintenance', '/drawings/engineering-change'],
        icon: Factory,
        theme: {
          accent: '#059669',
          bgSoft: '#ECFDF5',
          borderSoft: '#A7F3D0',
          glow: 'rgba(5, 150, 105, 0.22)',
        },
        subItems: [
          { label: 'Tổng quan xưởng', href: '/manufacturing' },
          { label: 'Lịch chạy máy', href: '/manufacturing/dispatcher' },
          { label: 'Lệnh sản xuất', href: '/manufacturing/orders' },
          { label: 'Các bước gia công', href: '/manufacturing/routing' },
          { label: 'Kế hoạch sản xuất', href: '/planning' },
          { label: 'Màn hình thợ làm việc', href: '/shopfloor/terminal' },
          { label: 'Lịch sử sửa bản vẽ', href: '/drawings/engineering-change' },
          { label: 'Kiểm tra chất lượng', href: '/quality' },
          { label: 'Giấy chứng nhận chất lượng', href: '/quality/co-cq' },
          { label: 'Hàng lỗi', href: '/quality/defects' },
          { label: 'Báo cáo chất lượng', href: '/quality/reports' },
          { label: 'Bảo trì máy móc', href: '/maintenance' },
        ],
      },
    ],
  },
  {
    group: 'TIỀN & CÀI ĐẶT',
    groupColor: '#475569',
    items: [
      {
        id: 'finance',
        label: 'Tài chính',
        href: '/finance',
        matchPaths: ['/finance'],
        icon: Wallet,
        theme: {
          accent: '#7C3AED',
          bgSoft: '#F5F3FF',
          borderSoft: '#DDD6FE',
          glow: 'rgba(124, 58, 237, 0.22)',
        },
        subItems: [
          { label: 'Thu chi & công nợ', href: '/finance' },
          { label: 'Tạm ứng vốn', href: '/finance/scf' },
        ],
      },
      {
        id: 'system',
        label: 'Cài đặt hệ thống',
        href: '/settings',
        matchPaths: ['/settings', '/profile'],
        icon: Settings,
        theme: {
          accent: '#334155',
          bgSoft: '#F1F5F9',
          borderSoft: '#CBD5E1',
          glow: 'rgba(51, 65, 85, 0.22)',
        },
        subItems: [
          { label: 'Tất cả cài đặt', href: '/settings' },
          { label: 'Tài khoản & phân quyền', href: '/settings/users' },
          { label: 'Dữ liệu dùng chung', href: '/settings/master-data' },
          { label: 'Quản lý mã hàng', href: '/settings/items' },
          { label: 'Mẫu bảng báo giá', href: '/settings/cpq-templates' },
          { label: 'Công thức tính toán', href: '/settings/formula-engine' },
          { label: 'Bảng giá & chiết khấu', href: '/settings/pricing-policies' },
          { label: 'Quy tắc chia hàng', href: '/settings/allocation-rules' },
          { label: 'Mẫu in & ô nhập thêm', href: '/settings/custom-fields' },
          { label: 'Kết nối ứng dụng ngoài', href: '/settings/integrations' },
          { label: 'Cài đặt thông báo', href: '/settings/notifications' },
          { label: 'Lịch sử thao tác', href: '/settings/audit-logs' },
          { label: 'Hồ sơ của tôi', href: '/profile' },
        ],
      },
      {
        id: 'guide',
        label: 'Hướng dẫn sử dụng',
        href: '/guide',
        matchPaths: ['/guide'],
        icon: BookOpen,
        theme: {
          accent: '#0D9488',
          bgSoft: '#F0FDFA',
          borderSoft: '#99F6E4',
          glow: 'rgba(13, 148, 136, 0.22)',
        },
        subItems: [],
      },
    ],
  },
];

function findActiveItemId(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname.startsWith('/drawings/engineering-change')) return 'production';
  for (const group of MENU_GROUPS) {
    for (const item of group.items) {
      const matched = item.matchPaths.some(
        (p) => pathname === p || (p !== '/' && pathname.startsWith(p + '/')),
      );
      if (matched) return item.id;
    }
  }
  return null;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [userName, setUserName] = useState<string>('Quản trị viên');
  const [userRole, setUserRole] = useState<string>('ADMIN');
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    groupName: string;
    label: string;
    badge?: string;
    top: number;
  } | null>(null);

  useEffect(() => {
    const activeId = findActiveItemId(pathname);
    if (activeId) {
      setOpenIds((prev) => (prev[activeId] ? prev : { [activeId]: true }));
    }
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem('sago_sidebar_expanded');
        if (saved !== null) {
          setIsExpanded(JSON.parse(saved));
        }
      } catch {
        // ignore
      }
      const user = getStoredUser();
      if (user) {
        setUserName(user.fullName || 'Quản trị viên');
        setUserRole(user.roleName || user.roleCode || 'ADMIN');
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  const toggleExpand = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sago_sidebar_expanded', JSON.stringify(next));
      } catch {
        // ignore
      }
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('sago-sidebar-changed', { detail: next }));
      }, 0);
      return next;
    });
  };

  const toggleSubMenu = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    const handleExternalToggle = () => toggleExpand();
    const handleMobileOpen = () => setMobileOpen(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleExpand();
      }
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('sago-toggle-sidebar', handleExternalToggle);
    window.addEventListener('sago-open-mobile-sidebar', handleMobileOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('sago-toggle-sidebar', handleExternalToggle);
      window.removeEventListener('sago-open-mobile-sidebar', handleMobileOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (pathname?.startsWith('/auth')) {
    return null;
  }

  const isItemActive = (item: MenuItem) => {
    if (pathname?.startsWith('/drawings/engineering-change')) {
      return item.id === 'production';
    }
    return item.matchPaths.some(
      (p) => pathname === p || (p !== '/' && pathname?.startsWith(p + '/')),
    );
  };

  const handleLogout = () => {
    clearAuth();
    router.push('/auth/login');
  };

  const sidebarWide = isExpanded || mobileOpen;

  return (
    <>
      {/* Nút mở menu trên Điện thoại / Tablet (< 1024px) */}
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Mở menu điều hướng"
          className="lg:hidden fixed top-2.5 left-2.5 z-40 w-9 h-9 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-md text-slate-700 hover:text-blue-600 flex items-center justify-center cursor-pointer"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>
      )}

      {/* Lớp nền mờ khi mở Drawer trên Điện thoại / Tablet */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px]"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Thanh điều hướng hệ thống"
        onScroll={() => {
          if (hoveredTooltip) setHoveredTooltip(null);
        }}
        className={`fixed lg:relative inset-y-0 left-0 h-dvh shrink-0 flex flex-col justify-between bg-white/95 backdrop-blur-2xl saturate-150 border-r border-slate-200 shadow-[6px_0_24px_-8px_rgba(15,23,42,0.06)] transition-transform lg:transition-all duration-300 z-50 lg:z-30 select-none overflow-x-hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          sidebarWide ? 'w-[264px] max-w-[85vw] lg:w-[244px] lg:min-w-[244px]' : 'lg:w-[64px]'
        }`}
      >
        {/* 1. BRAND HEADER */}
        <div className="h-14 px-3 flex items-center justify-between border-b border-slate-200/80 shrink-0">
          <Link
            href="/"
            className={`flex items-center gap-2.5 min-w-0 ${
              isExpanded ? '' : 'mx-auto justify-center'
            }`}
          >
            <img
              src="/sago-logo.png"
              alt="SAGO Logo"
              className="w-9 h-9 object-contain shrink-0 drop-shadow-xs"
            />
            {isExpanded && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black tracking-tight text-slate-900 whitespace-nowrap">
                    SAGO ERP
                  </span>
                  <span className="px-1.5 py-0.2 rounded-md text-[9.5px] font-extrabold bg-blue-50 text-blue-600 border border-blue-200 whitespace-nowrap">
                    COBALT 5.0
                  </span>
                </div>
                <div className="text-[10.5px] font-medium text-slate-500 whitespace-nowrap">
                  Điều hành Chuỗi cung ứng
                </div>
              </div>
            )}
          </Link>

          {isExpanded && (
            <button
              type="button"
              onClick={toggleExpand}
              title="Thu gọn menu (Ctrl + B)"
              className="hidden lg:flex w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-blue-600 items-center justify-center transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu"
            className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isExpanded && (
          <div className="py-2 flex justify-center border-b border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={toggleExpand}
              title="Mở rộng menu (Ctrl + B)"
              className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-slate-500 hover:text-blue-600 shadow-2xs flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 2. SCROLLABLE NAVIGATION ITEMS */}
        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 no-scrollbar">
          {MENU_GROUPS.map((group, gIdx) => (
            <div key={group.group}>
              {isExpanded ? (
                <div className="px-2.5 mb-1 flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: group.groupColor }}
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                  />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                    {group.group}
                  </span>
                </div>
              ) : (
                gIdx > 0 && <div className="w-6 h-px bg-slate-200 mx-auto my-2" />
              )}

              <div className={isExpanded ? 'space-y-0.5' : 'space-y-2 flex flex-col items-center'}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  const isOpen = !!openIds[item.id];
                  const { accent, bgSoft, borderSoft, glow } = item.theme;

                  return (
                    <div
                      key={item.id}
                      className={isExpanded ? 'space-y-0.5' : 'flex justify-center w-full'}
                    >
                      <div
                        style={{
                          backgroundColor: active
                            ? isExpanded
                              ? bgSoft
                              : accent
                            : isExpanded
                              ? 'transparent'
                              : '#FFFFFF',
                          borderColor: active
                            ? isExpanded
                              ? borderSoft
                              : '#60A5FA'
                            : isExpanded
                              ? 'transparent'
                              : borderSoft,
                          boxShadow: active
                            ? `0 4px 12px -2px ${glow}`
                            : !isExpanded
                              ? '0 2px 6px rgba(15, 23, 42, 0.05)'
                              : 'none',
                        }}
                        className={`relative flex items-center ${
                          isExpanded
                            ? 'justify-between px-2 py-1.5 rounded-xl border w-full'
                            : 'justify-center w-10 h-10 aspect-square shrink-0 rounded-xl border hover:scale-105'
                        } transition-all duration-150 group ${
                          !active && isExpanded ? 'hover:bg-slate-100/80' : ''
                        }`}
                      >
                        {active && isExpanded && (
                          <span
                            className="absolute left-0 top-2 bottom-2 w-1 rounded-r"
                            style={{ backgroundColor: accent }}
                          />
                        )}

                        <Link
                          href={item.href}
                          onMouseEnter={
                            !isExpanded
                              ? (e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setHoveredTooltip({
                                    groupName: group.group,
                                    label: item.label,
                                    badge: item.badge,
                                    top: rect.top + rect.height / 2,
                                  });
                                }
                              : undefined
                          }
                          onMouseLeave={!isExpanded ? () => setHoveredTooltip(null) : undefined}
                          className={`flex items-center ${
                            isExpanded ? 'gap-2 min-w-0 flex-1' : 'justify-center w-full h-full'
                          }`}
                        >
                          <div
                            style={{
                              backgroundColor: isExpanded
                                ? active
                                  ? accent
                                  : bgSoft
                                : 'transparent',
                              borderColor: isExpanded && !active ? borderSoft : 'transparent',
                            }}
                            className={`${
                              isExpanded ? 'w-7 h-7 rounded-lg border' : 'w-5 h-5'
                            } flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}
                          >
                            <Icon
                              size={isExpanded ? 15 : 17}
                              strokeWidth={active ? 2.3 : 2}
                              color={active ? '#FFFFFF' : accent}
                            />
                          </div>

                          {isExpanded && (
                            <span
                              style={{ color: active ? accent : '#0F172A' }}
                              className={`min-w-0 flex-1 text-[12px] leading-snug ${
                                active ? 'font-bold' : 'font-semibold'
                              }`}
                            >
                              {item.label}
                            </span>
                          )}
                        </Link>

                        {isExpanded && item.badge && (
                          <span
                            style={{
                              backgroundColor: bgSoft,
                              color: accent,
                              borderColor: borderSoft,
                            }}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ml-1 whitespace-nowrap"
                          >
                            {item.badge}
                          </span>
                        )}

                        {isExpanded && item.subItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleSubMenu(item.id)}
                            aria-label={isOpen ? `Thu gọn ${item.label}` : `Mở rộng ${item.label}`}
                            className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-white/70 shrink-0 cursor-pointer transition"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}

                        {!isExpanded && item.badge && !active && (
                          <span
                            style={{ backgroundColor: accent }}
                            className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white shadow-2xs"
                          />
                        )}
                      </div>

                      {/* MENU CON (Bấm mũi tên để mở/đóng; mặc định tự mở mục đang đứng) */}
                      {isOpen && isExpanded && item.subItems.length > 0 && (
                        <div className="pl-2.5 pr-1 py-1 space-y-0.5 border-l-2 border-slate-200 ml-3">
                          {item.subItems.map((sub) => {
                            const currentStatusParam = searchParams.get('status');
                            const subActive = sub.href.includes('?')
                              ? `${pathname}?${searchParams.toString()}` === sub.href ||
                                (sub.href.startsWith(`${pathname}?`) &&
                                  sub.href.split('?')[1] === `status=${currentStatusParam || ''}`)
                              : pathname === sub.href &&
                                !(sub.href === '/orders' && currentStatusParam === 'PENDING_REVIEW');
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                style={{
                                  color: subActive ? accent : '#334155',
                                  backgroundColor: subActive ? bgSoft : 'transparent',
                                }}
                                className={`flex items-center px-2 py-1.5 rounded-lg text-[11px] leading-snug transition ${
                                  subActive
                                    ? 'font-bold shadow-2xs'
                                    : 'font-medium hover:bg-slate-100/80 hover:text-slate-900'
                                }`}
                              >
                                <span className="min-w-0 flex-1">{sub.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 3. BOTTOM USER CARD & LOGOUT */}
        <div className="p-2.5 border-t border-slate-200/80 bg-slate-50/80 backdrop-blur-md shrink-0">
          {isExpanded ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-white rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white border border-blue-400/50 font-bold text-xs flex items-center justify-center shrink-0">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-bold text-slate-900 leading-tight break-words">
                    {userName}
                  </div>
                  <div className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wide leading-tight mt-0.5 break-words">
                    {userRole}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-600 text-slate-600 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-1">
              <div
                title={`${userName} (${userRole})`}
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white border border-blue-400/50 font-bold text-xs flex items-center justify-center shadow-sm shrink-0"
              >
                {userName.charAt(0).toUpperCase()}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-rose-600 text-slate-600 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* FLOATING TOOLTIP KHI SIDEBAR THU GỌN */}
      {!isExpanded && hoveredTooltip && (
        <div
          style={{ top: hoveredTooltip.top }}
          className="fixed left-[76px] -translate-y-1/2 z-50 pointer-events-none bg-slate-900/95 backdrop-blur-md text-white px-3 py-2 rounded-xl shadow-xl border border-blue-400/30 text-xs whitespace-nowrap"
        >
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-sky-400">
            {hoveredTooltip.groupName}
          </div>
          <div className="font-bold flex items-center gap-2 mt-0.5">
            <span>{hoveredTooltip.label}</span>
            {hoveredTooltip.badge && (
              <span className="px-1.5 py-0.2 rounded-full text-[9.5px] bg-blue-500/25 text-blue-200">
                {hoveredTooltip.badge}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
