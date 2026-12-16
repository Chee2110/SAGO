'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getStoredUser, clearAuth } from '../lib/api';
import {
  MapPin,
  ShoppingCart,
  Package,
  Users,
  Factory,
  Boxes,
  Receipt,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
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
  tag?: string;
}

interface MenuItem {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  matchPaths: string[];
  icon: LucideIcon;
  badge?: string;
  theme: ItemColorTheme;
  subItems?: SubMenuItem[];
}

interface MenuGroup {
  group: string;
  groupColor: string;
  items: MenuItem[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    group: 'ĐIỀU HÀNH TRUNG TÂM',
    groupColor: '#2563EB',
    items: [
      {
        id: 'control',
        label: 'Trung tâm Điều hành',
        subtitle: 'Bản đồ 3D • Số liệu • 9 Phòng ban',
        href: '/',
        matchPaths: ['/', '/dashboard', '/departments', '/copilot', '/chat'],
        icon: MapPin,
        badge: '3 tab',
        theme: {
          accent: '#2563EB',
          bgSoft: '#EFF6FF',
          borderSoft: '#BFDBFE',
          glow: 'rgba(37, 99, 235, 0.22)',
        },
        subItems: [
          { label: 'Bản đồ 3D 9 Phòng ban', href: '/', tag: '3D' },
          { label: 'Bảng chỉ số Điều hành Tổng quan', href: '/dashboard', tag: 'Tổng quan' },
          { label: 'Trợ lý Thông minh Điều hành', href: '/copilot', tag: 'Trợ lý' },
          { label: 'Truyền thông Nội bộ', href: '/chat' },
        ],
      },
    ],
  },
  {
    group: 'KINH DOANH & KHÁCH HÀNG',
    groupColor: '#0284C7',
    items: [
      {
        id: 'orders',
        label: 'Quản lý Đơn hàng',
        subtitle: 'Danh sách • Quét đơn • Tách gộp',
        href: '/orders',
        matchPaths: ['/orders', '/orders/create', '/orders/split-merge'],
        icon: ShoppingCart,
        badge: '24 đơn',
        theme: {
          accent: '#0284C7',
          bgSoft: '#F0F9FF',
          borderSoft: '#BAE6FD',
          glow: 'rgba(2, 132, 199, 0.22)',
        },
        subItems: [
          { label: 'Danh sách Đơn hàng (12 trạng thái)', href: '/orders' },
          { label: 'Lập Đơn Dự toán & Quét Đơn mua hàng', href: '/orders/create', tag: 'Tạo đơn' },
          { label: 'Tách & Gộp Đơn hàng thông minh', href: '/orders/split-merge' },
        ],
      },
      {
        id: 'products',
        label: 'Danh mục Hàng hóa',
        subtitle: 'Thành phẩm • Vật tư • Giá bán • 2 Đơn vị',
        href: '/products',
        matchPaths: ['/products', '/products/new', '/products/inbound'],
        icon: Package,
        badge: '5 tab',
        theme: {
          accent: '#0D9488',
          bgSoft: '#F0FDFA',
          borderSoft: '#99F6E4',
          glow: 'rgba(13, 148, 136, 0.22)',
        },
        subItems: [
          { label: 'Quản lý hàng hóa', href: '/products' },
          { label: 'Nhập kho hàng hóa', href: '/products/inbound' },
        ],
      },
      {
        id: 'customers',
        label: 'Khách hàng & Đối tác',
        subtitle: 'Hồ sơ Khách hàng • Báo giá • Đổi trả • Nhà cung cấp',
        href: '/crm/customers',
        matchPaths: ['/crm/customers', '/crm/quotes', '/portal', '/srm'],
        icon: Users,
        theme: {
          accent: '#4F46E5',
          bgSoft: '#EEF2FF',
          borderSoft: '#C7D2FE',
          glow: 'rgba(79, 70, 229, 0.22)',
        },
        subItems: [
          { label: 'Hồ sơ Khách hàng Doanh nghiệp', href: '/crm/customers' },
          { label: 'Danh sách Báo giá & Dự toán', href: '/crm/quotes', tag: 'Báo giá' },
          { label: 'Cổng Khách hàng & Đổi trả hàng lỗi', href: '/portal/rma', tag: 'Đổi trả' },
          { label: 'Cổng Nhà cung cấp & Đấu thầu chào giá', href: '/srm/rfq', tag: 'Đấu thầu' },
        ],
      },
    ],
  },
  {
    group: 'SẢN XUẤT & KHO VẬN',
    groupColor: '#059669',
    items: [
      {
        id: 'production',
        label: 'Sản xuất & Kỹ thuật',
        subtitle: 'Nhà máy • Định mức vật tư • Chất lượng • Bản vẽ',
        href: '/manufacturing',
        matchPaths: [
          '/manufacturing',
          '/planning',
          '/quality',
          '/drawings',
          '/maintenance',
          '/shopfloor',
        ],
        icon: Factory,
        badge: '14 lệnh',
        theme: {
          accent: '#059669',
          bgSoft: '#ECFDF5',
          borderSoft: '#A7F3D0',
          glow: 'rgba(5, 150, 105, 0.22)',
        },
        subItems: [
          { label: 'Điều hành Xưởng Sản xuất', href: '/manufacturing' },
          { label: 'Sơ đồ Tiến độ Điều độ Máy', href: '/manufacturing/dispatcher', tag: 'Tiến độ' },
          { label: 'Màn hình Cảm ứng Thợ Xưởng', href: '/shopfloor/terminal', tag: 'Cảm ứng' },
          { label: 'Thư viện Bản vẽ Kỹ thuật & Bóc tách Vật tư', href: '/drawings', tag: 'Bản vẽ' },
          { label: 'Kiểm định Chất lượng & Chứng chỉ xuất xưởng', href: '/quality', tag: 'Chất lượng' },
          { label: 'Bảo trì Máy móc & Đếm khuôn dập', href: '/maintenance' },
        ],
      },
      {
        id: 'inventory',
        label: 'Kho vận & Giao hàng',
        subtitle: 'Tồn kho 2 đơn vị • Xếp kệ • Đội xe • Mua hàng',
        href: '/inventory',
        matchPaths: ['/inventory', '/pda', '/trips', '/fleet', '/procurement'],
        icon: Boxes,
        badge: '5 xe chạy',
        theme: {
          accent: '#0891B2',
          bgSoft: '#ECFEFF',
          borderSoft: '#A5F3FC',
          glow: 'rgba(8, 145, 178, 0.22)',
        },
        subItems: [
          { label: 'Danh mục Hàng hóa & Nguyên vật tư', href: '/products', tag: 'Hàng hóa' },
          { label: 'Tồn kho Song song 2 Đơn vị (Cây/Tấm - Kg)', href: '/inventory' },
          { label: 'Tối ưu Vị trí Xếp kệ & Quản lý Phôi dư', href: '/inventory/slotting', tag: 'Xếp kệ' },
          { label: 'Thiết bị Cầm tay Quét Mã vạch bằng Camera', href: '/pda/scan', tag: 'Quét mã' },
          { label: 'Gom Chuyến Xe Vận tải & Bản đồ Định vị', href: '/trips', tag: 'Định vị' },
          { label: 'Biên bản Giao hàng Điện tử & Đối soát Cước', href: '/trips/pod', tag: 'Biên bản' },
          { label: 'Mua hàng Tự động & Đối chiếu Hóa đơn', href: '/procurement' },
        ],
      },
    ],
  },
  {
    group: 'TÀI CHÍNH & HỆ THỐNG',
    groupColor: '#475569',
    items: [
      {
        id: 'finance',
        label: 'Tài chính & Báo cáo',
        subtitle: 'Thu chi • Đối soát • Thống kê Phân tích',
        href: '/finance',
        matchPaths: ['/finance', '/reports', '/analytics'],
        icon: Receipt,
        theme: {
          accent: '#7C3AED',
          bgSoft: '#F5F3FF',
          borderSoft: '#DDD6FE',
          glow: 'rgba(124, 58, 237, 0.22)',
        },
        subItems: [
          { label: 'Tài chính, Công nợ & Đối soát 3 bước', href: '/finance' },
          { label: 'Tài trợ Vốn Chuỗi cung ứng', href: '/finance/scf', tag: 'Ứng vốn' },
          { label: 'Báo cáo Thống kê Vận tải & Giao hàng đúng hẹn', href: '/reports', tag: 'Thống kê' },
          { label: 'Kiểm toán Phát thải Môi trường Xanh', href: '/analytics/esg', tag: 'Môi trường' },
        ],
      },
      {
        id: 'system',
        label: 'Quản trị Hệ thống',
        subtitle: '12 Hạng mục Cài đặt • Phân quyền • Nhật ký',
        href: '/settings',
        matchPaths: ['/settings', '/notifications'],
        icon: ShieldCheck,
        badge: 'v2.2',
        theme: {
          accent: '#334155',
          bgSoft: '#F1F5F9',
          borderSoft: '#CBD5E1',
          glow: 'rgba(51, 65, 85, 0.22)',
        },
        subItems: [
          { label: 'Trung tâm 12 Hạng mục Cài đặt', href: '/settings', tag: 'v2.2' },
          { label: 'Trình thiết kế Bảng tính Dự toán (4 Ngành)', href: '/settings/cpq-templates', tag: 'Mẫu bảng' },
          { label: 'Trình thiết kế Công thức Tính toán Động', href: '/settings/formula-engine', tag: 'Công thức' },
          { label: 'Chính sách Giá bán, Chiết khấu & Bậc thang', href: '/settings/pricing-policies', tag: 'Bảng giá' },
          { label: 'Mẫu in Chứng từ & Trường dữ liệu Tùy chỉnh', href: '/settings/custom-fields', tag: 'Mẫu in' },
          { label: 'Phân quyền 8 Vai trò & Nhật ký Hệ thống', href: '/settings/audit-logs' },
        ],
      },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [userName, setUserName] = useState<string>('Quản trị viên');
  const [userRole, setUserRole] = useState<string>('ADMIN');
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    groupName: string;
    label: string;
    badge?: string;
    accent: string;
    top: number;
  } | null>(null);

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

  useEffect(() => {
    const handleExternalToggle = () => toggleExpand();
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleExpand();
      }
    };
    window.addEventListener('sago-toggle-sidebar', handleExternalToggle);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('sago-toggle-sidebar', handleExternalToggle);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (pathname?.startsWith('/auth')) {
    return null;
  }

  const isItemActive = (item: MenuItem) => {
    return item.matchPaths.some(
      (p) => pathname === p || (p !== '/' && pathname?.startsWith(p + '/')),
    );
  };

  const handleLogout = () => {
    clearAuth();
    router.push('/auth/login');
  };

  return (
    <>
      <aside
        aria-label="Thanh điều hướng hệ thống"
        onScroll={() => {
          if (hoveredTooltip) setHoveredTooltip(null);
        }}
        className={`relative h-screen shrink-0 flex flex-col justify-between bg-white/95 backdrop-blur-2xl saturate-150 border-r border-slate-200 shadow-[6px_0_24px_-8px_rgba(15,23,42,0.06)] transition-all duration-300 z-30 select-none ${
          isExpanded ? 'w-max min-w-[260px]' : 'w-[64px]'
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
            <div
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] text-white border border-blue-400/50 font-black text-xs flex items-center justify-center shadow-[0_4px_12px_-2px_rgba(37,99,235,0.38)] shrink-0"
            >
              SG
            </div>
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
              className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-blue-600 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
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
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-3 no-scrollbar">
          {MENU_GROUPS.map((group, gIdx) => (
            <div key={group.group}>
              {isExpanded ? (
                <div className="px-2.5 mb-1.5 flex items-center gap-1.5">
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

              <div className={isExpanded ? 'space-y-1' : 'space-y-2 flex flex-col items-center'}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  const { accent, bgSoft, borderSoft, glow } = item.theme;

                  return (
                    <div key={item.id} className={isExpanded ? 'space-y-1' : 'flex justify-center w-full'}>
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
                                  accent,
                                  top: rect.top + rect.height / 2,
                                });
                              }
                            : undefined
                        }
                        onMouseLeave={!isExpanded ? () => setHoveredTooltip(null) : undefined}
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
                            ? 'justify-between px-2.5 py-2 rounded-xl border w-full'
                            : 'justify-center w-10 h-10 aspect-square shrink-0 rounded-xl border hover:scale-105'
                        } transition-all duration-150 group ${
                          !active && isExpanded ? 'hover:bg-slate-100/80 hover:translate-x-0.5' : ''
                        }`}
                      >
                        {active && isExpanded && (
                          <span
                            className="absolute left-0 top-2 bottom-2 w-1 rounded-r"
                            style={{ backgroundColor: accent }}
                          />
                        )}

                        <div
                          className={`flex items-center ${
                            isExpanded ? 'gap-2.5 min-w-0 flex-1' : 'justify-center w-full h-full'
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
                              isExpanded ? 'w-8 h-8 rounded-lg border' : 'w-5 h-5'
                            } flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}
                          >
                            <Icon
                              size={isExpanded ? 16 : 17}
                              strokeWidth={active ? 2.3 : 2}
                              color={active ? '#FFFFFF' : accent}
                            />
                          </div>

                          {isExpanded && (
                            <div className="min-w-0 flex-1">
                              <div
                                style={{ color: active ? accent : '#0F172A' }}
                                className={`text-[12.5px] leading-snug whitespace-nowrap ${
                                  active ? 'font-bold' : 'font-semibold'
                                }`}
                              >
                                {item.label}
                              </div>
                            </div>
                          )}
                        </div>

                        {isExpanded && item.badge && (
                          <span
                            style={{
                              backgroundColor: bgSoft,
                              color: accent,
                              borderColor: borderSoft,
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ml-1"
                          >
                            {item.badge}
                          </span>
                        )}

                        {!isExpanded && item.badge && !active && (
                          <span
                            style={{ backgroundColor: accent }}
                            className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white shadow-2xs"
                          />
                        )}
                      </Link>

                      {/* SUB-MENU XỔ XUỐNG KHI ĐANG Ở PHÂN HỆ ĐÓ */}
                      {active && isExpanded && item.subItems && item.subItems.length > 0 && (
                        <div className="pl-5 pr-1 py-1 space-y-0.5 border-l-2 border-slate-200 ml-4">
                          {item.subItems.map((sub) => {
                            const subActive = pathname === sub.href;
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                style={{
                                  color: subActive ? accent : '#334155',
                                  backgroundColor: subActive ? bgSoft : 'transparent',
                                }}
                                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11.5px] transition ${
                                  subActive
                                    ? 'font-bold shadow-2xs'
                                    : 'font-medium hover:bg-slate-100/80 hover:text-slate-900'
                                }`}
                              >
                                <span className="whitespace-nowrap">{sub.label}</span>
                                {sub.tag && (
                                  <span
                                    style={{
                                      borderColor: borderSoft,
                                      color: accent,
                                    }}
                                    className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-white border shrink-0 ml-1.5"
                                  >
                                    {sub.tag}
                                  </span>
                                )}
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
            <div className="flex items-center justify-between px-2.5 py-2 bg-white rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white border border-blue-400/50 font-bold text-xs flex items-center justify-center shrink-0">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 whitespace-nowrap">{userName}</div>
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    Vai trò: {userRole}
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
