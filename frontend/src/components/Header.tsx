'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

interface PageTabsGroup {
  id: string;
  accent: string;
  matchPaths: string[];
  tabs: { label: string; href: string }[];
}

const PAGE_TABS_GROUPS: PageTabsGroup[] = [
  {
    id: 'control',
    accent: '#2563EB',
    matchPaths: ['/dashboard', '/departments', '/copilot', '/chat'],
    tabs: [
      { label: 'Bản đồ 3D 9 Phòng ban', href: '/' },
      { label: 'Bảng chỉ số Tổng quan', href: '/dashboard' },
      { label: 'Sơ đồ 9 Phòng ban', href: '/departments' },
      { label: 'Trợ lý Thông minh', href: '/copilot' },
      { label: 'Truyền thông Nội bộ', href: '/chat' },
    ],
  },
  {
    id: 'orders',
    accent: '#0284C7',
    matchPaths: ['/orders'],
    tabs: [
      { label: 'Danh sách Đơn hàng', href: '/orders' },
      { label: 'Lập Đơn & Quét Đơn mua hàng', href: '/orders/create' },
      { label: 'Tách & Gộp Đơn hàng', href: '/orders/split-merge' },
    ],
  },
  {
    id: 'customers',
    accent: '#4F46E5',
    matchPaths: ['/crm', '/portal', '/srm'],
    tabs: [
      { label: 'Hồ sơ Khách hàng', href: '/crm/customers' },
      { label: 'Danh sách Báo giá', href: '/crm/quotes' },
      { label: 'Đổi trả hàng lỗi', href: '/portal/rma' },
      { label: 'Nhà cung cấp & Đấu thầu', href: '/srm/rfq' },
    ],
  },
  {
    id: 'production',
    accent: '#059669',
    matchPaths: ['/manufacturing', '/planning', '/quality', '/drawings', '/maintenance', '/shopfloor'],
    tabs: [
      { label: 'Xưởng Sản xuất', href: '/manufacturing' },
      { label: 'Điều độ Máy', href: '/manufacturing/dispatcher' },
      { label: 'Màn hình Thợ Xưởng', href: '/shopfloor/terminal' },
      { label: 'Bản vẽ & AI Bóc tách', href: '/drawings' },
      { label: 'Kiểm định Chất lượng', href: '/quality' },
      { label: 'Bảo trì Máy móc', href: '/maintenance' },
    ],
  },
  {
    id: 'inventory',
    accent: '#0891B2',
    matchPaths: ['/inventory', '/pda', '/trips', '/fleet', '/procurement'],
    tabs: [
      { label: 'Tồn kho 2 Đơn vị', href: '/inventory' },
      { label: 'Xếp kệ & Phôi dư', href: '/inventory/slotting' },
      { label: 'Kho Thép Cắt Dư', href: '/inventory/off-cuts' },
      { label: 'Quét Mã QR', href: '/pda/scan' },
      { label: 'Chuyến xe & Định vị', href: '/trips' },
      { label: 'Ký nhận Giao hàng', href: '/trips/pod' },
      { label: 'Mua hàng & Hóa đơn', href: '/procurement' },
    ],
  },
  {
    id: 'finance',
    accent: '#7C3AED',
    matchPaths: ['/finance', '/reports', '/analytics'],
    tabs: [
      { label: 'Tài chính & Công nợ', href: '/finance' },
      { label: 'Tài trợ Vốn', href: '/finance/scf' },
      { label: 'Báo cáo Thống kê', href: '/reports' },
      { label: 'Môi trường Xanh', href: '/analytics/esg' },
    ],
  },
  {
    id: 'system',
    accent: '#334155',
    matchPaths: ['/settings', '/notifications', '/profile'],
    tabs: [
      { label: '12 Hạng mục Cài đặt', href: '/settings' },
      { label: 'Mẫu Bảng tính (4 Ngành)', href: '/settings/cpq-templates' },
      { label: 'Thiết kế Công thức', href: '/settings/formula-engine' },
      { label: 'Chính sách Giá & Bậc thang', href: '/settings/pricing-policies' },
      { label: 'Mẫu in & Trường tùy chỉnh', href: '/settings/custom-fields' },
      { label: 'Phân quyền & Nhật ký', href: '/settings/audit-logs' },
    ],
  },
];

export default function Header() {
  const pathname = usePathname();

  // Không hiển thị trên trang đăng nhập, trang chủ 3D (đã có cụm tab góc phải riêng),
  // và trang Quản lý hàng hóa / Nhập kho hàng hóa (đã hiển thị 5 tab trực tiếp ở góc phải trên cùng của trang)
  if (
    !pathname ||
    pathname === '/' ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/products') ||
    pathname.startsWith('/settings/items') ||
    pathname.startsWith('/settings/master-data')
  ) {
    return null;
  }

  const matchedGroup = PAGE_TABS_GROUPS.find((g) =>
    g.matchPaths.some((p) => pathname === p || pathname.startsWith(p + '/')),
  );

  if (!matchedGroup) {
    return null;
  }

  return (
    <div className="w-full px-6 pt-3 pb-0 flex justify-end shrink-0 z-20">
      <div className="inline-flex items-center gap-1.5 flex-wrap bg-white/95 backdrop-blur-xl p-1.5 rounded-2xl border border-slate-200/90 shadow-xs">
        {matchedGroup.tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              style={{
                backgroundColor: isActive ? matchedGroup.accent : 'transparent',
                color: isActive ? '#FFFFFF' : '#334155',
              }}
              className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${
                isActive
                  ? 'font-extrabold shadow-2xs'
                  : 'font-semibold hover:bg-slate-100 text-slate-700'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
