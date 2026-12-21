'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { catalogApi, clearLegacyProductLocalStorage } from '@/lib/productStore';

type ProductTabId = 'DANH_MUC' | 'LOAI_HANG_HOA' | 'THUONG_HIEU' | 'NHOM_HANG_HOA' | 'HANG_HOA';

const PRODUCT_TABS: { id: ProductTabId; label: string }[] = [
  { id: 'DANH_MUC', label: 'Danh mục' },
  { id: 'LOAI_HANG_HOA', label: 'Loại hàng hóa' },
  { id: 'THUONG_HIEU', label: 'Thương hiệu' },
  { id: 'NHOM_HANG_HOA', label: 'Nhóm hàng hóa' },
  { id: 'HANG_HOA', label: 'Hàng hóa' },
];

/**
 * Các nhóm trang đã có đầy đủ mục con trên thanh Sidebar được bỏ khỏi thanh chuyển tab navbar.
 * Chỉ giữ lại 5 tab phân loại bên trong trang Quản lý Hàng hóa (không nằm trên Sidebar).
 */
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

  if (!isProductsCatalogPage) {
    return null;
  }

  const rawTab = (searchParams.get('tab') || 'HANG_HOA') as ProductTabId;
  const activeTab: ProductTabId = PRODUCT_TABS.some((t) => t.id === rawTab)
    ? rawTab
    : 'HANG_HOA';

  return (
    <div className="w-full h-14 pl-14 pr-3 sm:px-6 lg:pl-6 bg-[#F4F6F9] flex items-center justify-end shrink-0 z-20 min-w-0">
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
