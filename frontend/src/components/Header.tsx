'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { catalogApi, clearLegacyProductLocalStorage } from '@/lib/productStore';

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
    id: 'products_sub',
    accent: '#0D9488',
    matchPaths: ['/products/inbound', '/products/new'],
    tabs: [
      { label: 'Quản lý hàng hóa', href: '/products' },
      { label: 'Thêm / Sửa hàng hóa', href: '/products/new' },
      { label: 'Nhập kho hàng hóa', href: '/products/inbound' },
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

type ProductTabId = 'DANH_MUC' | 'LOAI_HANG_HOA' | 'THUONG_HIEU' | 'NHOM_HANG_HOA' | 'HANG_HOA';

const PRODUCT_TABS: { id: ProductTabId; label: string }[] = [
  { id: 'DANH_MUC', label: 'Danh mục' },
  { id: 'LOAI_HANG_HOA', label: 'Loại hàng hóa' },
  { id: 'THUONG_HIEU', label: 'Thương hiệu' },
  { id: 'NHOM_HANG_HOA', label: 'Nhóm hàng hóa' },
  { id: 'HANG_HOA', label: 'Hàng hóa' },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isProductsCatalogPage =
    pathname === '/products' ||
    pathname === '/settings/items' ||
    pathname === '/settings/master-data';

  const [productCounts, setProductCounts] = useState<Record<ProductTabId, number>>({
    DANH_MUC: 0,
    LOAI_HANG_HOA: 0,
    THUONG_HIEU: 0,
    NHOM_HANG_HOA: 0,
    HANG_HOA: 0,
  });

  useEffect(() => {
    if (!isProductsCatalogPage) return;
    clearLegacyProductLocalStorage();
    let alive = true;
    const refresh = () => {
      catalogApi
        .getSummary()
        .then((sum) => {
          if (!alive) return;
          setProductCounts({
            DANH_MUC: sum.categoriesCount,
            LOAI_HANG_HOA: sum.typesCount,
            THUONG_HIEU: sum.brandsCount,
            NHOM_HANG_HOA: sum.groupsCount,
            HANG_HOA: sum.productsCount,
          });
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener('sago-product-store-updated', refresh);
    return () => {
      alive = false;
      window.removeEventListener('sago-product-store-updated', refresh);
    };
  }, [isProductsCatalogPage]);

  if (!pathname || pathname === '/' || pathname.startsWith('/auth')) {
    return null;
  }

  // Thanh chuyển 5 Tab đồng nhất cho Trang Quản lý Hàng hóa (/products, /settings/items, /settings/master-data)
  if (isProductsCatalogPage) {
    const rawTab = (searchParams.get('tab') || 'HANG_HOA') as ProductTabId;
    const activeTab: ProductTabId = PRODUCT_TABS.some((t) => t.id === rawTab)
      ? rawTab
      : 'HANG_HOA';

    return (
      <div className="w-full h-14 px-6 bg-[#F4F6F9] flex items-center justify-end shrink-0 z-20 min-w-0">
        <div className="inline-flex items-center gap-1 flex-nowrap overflow-x-auto max-w-full bg-white p-1 rounded-full border border-slate-200/90 shadow-xs">
          {PRODUCT_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  router.replace(`${pathname}?tab=${tab.id}`, { scroll: false });
                  window.dispatchEvent(
                    new CustomEvent('sago-product-tab-change', { detail: tab.id }),
                  );
                }}
                className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0D9488] text-white font-extrabold shadow-2xs'
                    : 'bg-transparent text-slate-700 font-semibold hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-bold tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {productCounts[tab.id].toLocaleString('vi-VN')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const matchedGroup = PAGE_TABS_GROUPS.find((g) =>
    g.matchPaths.some((p) => pathname === p || pathname.startsWith(p + '/')),
  );

  if (!matchedGroup) {
    return null;
  }

  return (
    <div className="w-full h-14 px-6 bg-[#F4F6F9] flex items-center justify-end shrink-0 z-20 min-w-0">
      <div className="inline-flex items-center gap-1 flex-nowrap overflow-x-auto max-w-full bg-white p-1 rounded-full border border-slate-200/90 shadow-xs">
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
              className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap shrink-0 transition ${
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
