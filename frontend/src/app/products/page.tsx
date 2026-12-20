'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  CategoryRecord,
  ProductTypeRecord,
  BrandRecord,
  ProductGroupRecord,
  ProductItem,
  CatalogSummary,
  StockStatus,
  catalogApi,
  clearLegacyProductLocalStorage,
  notifyCatalogUpdated,
} from '@/lib/productStore';
import {
  Package,
  Search,
  Filter,
  PlusCircle,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Layers,
  X,
  Edit3,
  Trash2,
  Eye,
  FolderTree,
  Award,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Palette,
  Loader2,
} from 'lucide-react';

type ActiveTabId = 'DANH_MUC' | 'LOAI_HANG_HOA' | 'THUONG_HIEU' | 'NHOM_HANG_HOA' | 'HANG_HOA';

const PAGE_SIZE_OPTIONS = [10, 12, 20, 50, 100];

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  const left = current <= 3 ? 2 : Math.max(2, current - 1);
  const right = current <= 3 ? 4 : current >= total - 2 ? total - 1 : Math.min(total - 1, current + 1);
  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export default function ProductsManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get('tab') as ActiveTabId | null;
  const [activeTab, setActiveTab] = useState<ActiveTabId>(
    urlTab && ['DANH_MUC', 'LOAI_HANG_HOA', 'THUONG_HIEU', 'NHOM_HANG_HOA', 'HANG_HOA'].includes(urlTab)
      ? urlTab
      : 'HANG_HOA',
  );

  useEffect(() => {
    if (
      urlTab &&
      ['DANH_MUC', 'LOAI_HANG_HOA', 'THUONG_HIEU', 'NHOM_HANG_HOA', 'HANG_HOA'].includes(urlTab)
    ) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  useEffect(() => {
    const onTabChange = (ev: Event) => {
      const next = (ev as CustomEvent<ActiveTabId>).detail;
      if (next) setActiveTab(next);
    };
    window.addEventListener('sago-product-tab-change', onTabChange);
    return () => window.removeEventListener('sago-product-tab-change', onTabChange);
  }, []);

  const [summary, setSummary] = useState<CatalogSummary>({
    categoriesCount: 0,
    typesCount: 0,
    brandsCount: 0,
    groupsCount: 0,
    productsCount: 0,
    variantsCount: 0,
    receiptsCount: 0,
    totalStockQty: 0,
    totalWeightKg: 0,
    totalInventoryValue: 0,
    lowStockCount: 0,
  });

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeRecord[]>([]);
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupRecord[]>([]);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [page, setPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(12);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Bộ lọc & sắp xếp dòng tiêu đề ở Tab Hàng hóa (gửi thẳng lên PostgreSQL)
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterBrand, setFilterBrand] = useState('ALL');
  const [filterGroup, setFilterGroup] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StockStatus>('ALL');
  const [filterSkuInput, setFilterSkuInput] = useState('');
  const [filterSku, setFilterSku] = useState('');
  const [filterNameInput, setFilterNameInput] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterMinStockInput, setFilterMinStockInput] = useState('');
  const [filterMinStock, setFilterMinStock] = useState('');
  const [filterMinPriceInput, setFilterMinPriceInput] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [sortBy, setSortBy] = useState<'sku' | 'name' | 'stock' | 'price'>('sku');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const hasAnyFilter =
    filterCategory !== 'ALL' ||
    filterType !== 'ALL' ||
    filterBrand !== 'ALL' ||
    filterGroup !== 'ALL' ||
    statusFilter !== 'ALL' ||
    filterSkuInput.trim() !== '' ||
    filterNameInput.trim() !== '' ||
    filterMinStockInput.trim() !== '' ||
    filterMinPriceInput.trim() !== '' ||
    searchInput.trim() !== '';

  const resetAllProductFilters = () => {
    setFilterCategory('ALL');
    setFilterType('ALL');
    setFilterBrand('ALL');
    setFilterGroup('ALL');
    setStatusFilter('ALL');
    setFilterSkuInput('');
    setFilterSku('');
    setFilterNameInput('');
    setFilterName('');
    setFilterMinStockInput('');
    setFilterMinStock('');
    setFilterMinPriceInput('');
    setFilterMinPrice('');
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  };

  const toggleSort = (col: 'sku' | 'name' | 'stock' | 'price') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const sortArrow = (col: 'sku' | 'name' | 'stock' | 'price') =>
    sortBy === col ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal cho 4 Tab phân loại
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [metaModalTarget, setMetaModalTarget] =
    useState<Exclude<ActiveTabId, 'HANG_HOA'>>('DANH_MUC');
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [metaCode, setMetaCode] = useState('');
  const [metaName, setMetaName] = useState('');
  const [metaParentCategoryCode, setMetaParentCategoryCode] = useState('');
  const [metaOriginOrUom, setMetaOriginOrUom] = useState('');
  const [metaDensity, setMetaDensity] = useState(7.85);
  const [metaDesc, setMetaDesc] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadMetaAndSummary = useCallback(async () => {
    try {
      const [sum, cats, types, brs, grps] = await Promise.all([
        catalogApi.getSummary(),
        catalogApi.listCategories(),
        catalogApi.listTypes(),
        catalogApi.listBrands(),
        catalogApi.listGroups(),
      ]);
      setSummary(sum);
      setCategories(cats);
      setProductTypes(types);
      setBrands(brs);
      setProductGroups(grps);
      setLoadError(null);
    } catch (e: any) {
      setLoadError(e?.message || 'Không thể kết nối API danh mục hàng hóa (cổng 4000).');
    }
  }, []);

  const loadProductsPage = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await catalogApi.listProducts({
        page,
        limit: pageLimit,
        search: searchQuery,
        sku: filterSku,
        name: filterName,
        categoryCode: filterCategory,
        typeCode: filterType,
        brandCode: filterBrand,
        groupCode: filterGroup,
        status: statusFilter,
        minStock: filterMinStock,
        minPrice: filterMinPrice,
        sortBy,
        sortDir,
      });
      setProducts(res.data || []);
      setTotalProducts(res.meta?.total || 0);
      setTotalPages(res.meta?.totalPages || 1);
      setLoadError(null);
    } catch (e: any) {
      setProducts([]);
      setTotalProducts(0);
      setTotalPages(1);
      setLoadError(e?.message || 'Không thể tải danh sách hàng hóa từ PostgreSQL.');
    } finally {
      setLoadingProducts(false);
    }
  }, [
    page,
    pageLimit,
    searchQuery,
    filterSku,
    filterName,
    filterCategory,
    filterType,
    filterBrand,
    filterGroup,
    statusFilter,
    filterMinStock,
    filterMinPrice,
    sortBy,
    sortDir,
  ]);

  useEffect(() => {
    clearLegacyProductLocalStorage();
    loadMetaAndSummary();
  }, [loadMetaAndSummary]);

  useEffect(() => {
    loadProductsPage();
  }, [loadProductsPage]);

  // Debounce tìm kiếm tổng & lọc cột tiêu đề
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput);
      setFilterSku(filterSkuInput);
      setFilterName(filterNameInput);
      setFilterMinStock(filterMinStockInput);
      setFilterMinPrice(filterMinPriceInput);
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput, filterSkuInput, filterNameInput, filterMinStockInput, filterMinPriceInput]);

  useEffect(() => {
    const onUpdated = () => {
      loadMetaAndSummary();
      loadProductsPage();
    };
    window.addEventListener('sago-product-store-updated', onUpdated);
    return () => window.removeEventListener('sago-product-store-updated', onUpdated);
  }, [loadMetaAndSummary, loadProductsPage]);

  const handleDeleteProduct = async (item: ProductItem) => {
    if (!window.confirm(`Xác nhận xóa hàng hóa "${item.code} - ${item.name}" và toàn bộ ${item.variantCount || 0} biến thể màu?`)) {
      return;
    }
    try {
      await catalogApi.deleteProduct(item.id);
      showToast(`Đã xóa hàng hóa ${item.code} khỏi PostgreSQL!`);
      notifyCatalogUpdated();
    } catch (e: any) {
      showToast(`Lỗi xóa hàng hóa: ${e?.message || 'Thất bại'}`);
    }
  };

  // ==================== CRUD 4 TAB PHÂN LOẠI ====================
  const openCreateMetaModalForTab = (targetTab: ActiveTabId) => {
    const resolvedTarget: Exclude<ActiveTabId, 'HANG_HOA'> =
      targetTab === 'HANG_HOA' ? 'DANH_MUC' : targetTab;
    setMetaModalTarget(resolvedTarget);
    setEditingMetaId(null);
    const prefixMap: Record<Exclude<ActiveTabId, 'HANG_HOA'>, string> = {
      DANH_MUC: 'DM',
      LOAI_HANG_HOA: 'LH',
      THUONG_HIEU: 'TH',
      NHOM_HANG_HOA: 'NH',
    };
    const pfx = prefixMap[resolvedTarget];
    setMetaCode(`${pfx}${Math.floor(100 + Math.random() * 899)}`);
    setMetaName('');
    setMetaParentCategoryCode(categories[0]?.code || '');
    setMetaOriginOrUom(resolvedTarget === 'THUONG_HIEU' ? 'Việt Nam' : 'Chiếc');
    setMetaDensity(7.85);
    setMetaDesc('');
    setIsMetaModalOpen(true);
  };

  const openEditMetaModal = (rec: any) => {
    if (activeTab !== 'HANG_HOA') setMetaModalTarget(activeTab);
    setEditingMetaId(rec.id);
    setMetaCode(rec.code);
    setMetaName(rec.name);
    setMetaParentCategoryCode(rec.categoryCode || categories[0]?.code || '');
    setMetaOriginOrUom(rec.origin || rec.defaultUom || '');
    setMetaDensity(rec.defaultDensity || 7.85);
    setMetaDesc(rec.description || '');
    setIsMetaModalOpen(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (metaModalTarget === 'DANH_MUC') {
        const body = { code: metaCode.trim(), name: metaName.trim(), description: metaDesc.trim() };
        if (editingMetaId) await catalogApi.updateCategory(editingMetaId, body);
        else await catalogApi.createCategory(body);
        showToast(`Đã lưu Danh mục "${metaName.trim()}"!`);
      } else if (metaModalTarget === 'LOAI_HANG_HOA') {
        const body = {
          code: metaCode.trim(),
          name: metaName.trim(),
          categoryCode: metaParentCategoryCode || undefined,
          description: metaDesc.trim(),
        };
        if (editingMetaId) await catalogApi.updateType(editingMetaId, body);
        else await catalogApi.createType(body);
        showToast(`Đã lưu Loại hàng hóa "${metaName.trim()}"!`);
      } else if (metaModalTarget === 'THUONG_HIEU') {
        const body = {
          code: metaCode.trim(),
          name: metaName.trim(),
          origin: metaOriginOrUom.trim() || 'Việt Nam',
          description: metaDesc.trim(),
        };
        if (editingMetaId) await catalogApi.updateBrand(editingMetaId, body);
        else await catalogApi.createBrand(body);
        showToast(`Đã lưu Thương hiệu "${metaName.trim()}"!`);
      } else if (metaModalTarget === 'NHOM_HANG_HOA') {
        const body = {
          code: metaCode.trim(),
          name: metaName.trim(),
          categoryCode: metaParentCategoryCode || undefined,
          defaultUom: metaOriginOrUom.trim() || 'Chiếc',
          defaultDensity: Number(metaDensity) || 7.85,
          description: metaDesc.trim(),
        };
        if (editingMetaId) await catalogApi.updateGroup(editingMetaId, body);
        else await catalogApi.createGroup(body);
        showToast(`Đã lưu Nhóm hàng hóa "${metaName.trim()}"!`);
      }
      setIsMetaModalOpen(false);
      notifyCatalogUpdated();
    } catch (err: any) {
      showToast(`Lỗi lưu phân loại: ${err?.message || 'Thất bại'}`);
    }
  };

  const handleDeleteMeta = async (id: string, label: string) => {
    if (!window.confirm(`Xác nhận xóa "${label}"?`)) return;
    try {
      if (activeTab === 'DANH_MUC') await catalogApi.deleteCategory(id);
      else if (activeTab === 'LOAI_HANG_HOA') await catalogApi.deleteType(id);
      else if (activeTab === 'THUONG_HIEU') await catalogApi.deleteBrand(id);
      else if (activeTab === 'NHOM_HANG_HOA') await catalogApi.deleteGroup(id);
      showToast(`Đã xóa "${label}" thành công!`);
      notifyCatalogUpdated();
    } catch (err: any) {
      showToast(`Không thể xóa: ${err?.message || 'Đang có hàng hóa liên kết'}`);
    }
  };

  const getStatusBadge = (status: StockStatus) => {
    if (status === 'SAN_SANG') {
      return (
        <span
          title="Sẵn sàng giao"
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap"
        >
          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
          <span>Sẵn sàng</span>
        </span>
      );
    }
    if (status === 'SAP_HET') {
      return (
        <span
          title="Sắp hết hàng (≤ 10)"
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap"
        >
          <AlertTriangle className="w-2.5 h-2.5 text-amber-600 shrink-0" />
          <span>Sắp hết</span>
        </span>
      );
    }
    return (
      <span
        title="Hết hàng (0)"
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 whitespace-nowrap"
      >
        <AlertTriangle className="w-2.5 h-2.5 text-rose-600 shrink-0" />
        <span>Hết hàng</span>
      </span>
    );
  };

  const TABS: { id: ActiveTabId; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'DANH_MUC', label: 'Danh mục', icon: FolderTree },
    { id: 'LOAI_HANG_HOA', label: 'Loại hàng hóa', icon: Layers },
    { id: 'THUONG_HIEU', label: 'Thương hiệu', icon: Award },
    { id: 'NHOM_HANG_HOA', label: 'Nhóm hàng hóa', icon: Boxes },
    { id: 'HANG_HOA', label: 'Hàng hóa', icon: Package },
  ];

  const formatPriceRange = (item: ProductItem) => {
    const min = Number(item.minSellPrice ?? item.sellPrice ?? 0);
    const max = Number(item.maxSellPrice ?? item.sellPrice ?? 0);
    if (max > min && min > 0) {
      return `${min.toLocaleString('vi-VN')} – ${max.toLocaleString('vi-VN')} ₫`;
    }
    return `${(max || min).toLocaleString('vi-VN')} ₫`;
  };

  const startIdx = totalProducts === 0 ? 0 : (page - 1) * pageLimit + 1;
  const endIdx = Math.min(totalProducts, page * pageLimit);
  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(jumpPageInput, 10);
    if (!Number.isNaN(n) && n >= 1) {
      setPage(Math.min(totalPages, Math.max(1, n)));
      setJumpPageInput('');
    }
  };

  return (
    <div className="p-4 space-y-3.5 max-w-[1720px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 1. TIÊU ĐỀ TRANG */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shadow-md shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">Quản lý Hàng hóa</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
                PostgreSQL • {summary.productsCount.toLocaleString('vi-VN')} Mã hàng •{' '}
                {summary.variantsCount.toLocaleString('vi-VN')} Biến thể màu
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Gộp mã hàng hóa trùng thành 1 sản phẩm gốc kèm đầy đủ biến thể màu sắc, giá bán, 6 giá khoán và ảnh nhúng Excel
            </p>
          </div>
        </div>
      </div>

      {/* 2. 4 THẺ CHỈ SỐ TỔNG QUAN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Cấu trúc 5 Lớp Hàng hóa</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.productsCount.toLocaleString('vi-VN')} Hàng hóa
          </div>
          <div className="text-[11px] text-teal-700 font-semibold mt-1">
            {summary.categoriesCount} Danh mục • {summary.typesCount} Loại • {summary.brandsCount} Thương hiệu •{' '}
            {summary.groupsCount} Nhóm
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Biến thể Màu sắc (Dòng Excel)</div>
          <div className="text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">
            {summary.variantsCount.toLocaleString('vi-VN')} biến thể
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tổng tồn SL: {summary.totalStockQty.toLocaleString('vi-VN')} đơn vị
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng Giá trị Tồn kho (Giá nhập)</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {(summary.totalInventoryValue / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} Tỷ VNĐ
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tổng khối lượng quy đổi: {(summary.totalWeightKg / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tấn
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Cảnh báo Tồn thấp (≤ 10)</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {summary.lowStockCount.toLocaleString('vi-VN')} mặt hàng
          </div>
          <div className="text-[11px] text-amber-700 font-semibold mt-1">
            Đã lập {summary.receiptsCount} phiếu nhập kho đồng bộ 2 chiều
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU CỦA TAB ĐANG CHỌN */}
      <div className="sago-white-surface rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs">
        <div className="px-4 py-3.5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-teal-50/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              {activeTab === 'DANH_MUC' && `Quản lý Danh mục Hàng hóa (${categories.length})`}
              {activeTab === 'LOAI_HANG_HOA' && `Quản lý Loại hàng hóa (${productTypes.length})`}
              {activeTab === 'THUONG_HIEU' && `Quản lý Thương hiệu & Nhà sản xuất (${brands.length})`}
              {activeTab === 'NHOM_HANG_HOA' && `Quản lý Nhóm hàng hóa (${productGroups.length})`}
              {activeTab === 'HANG_HOA' &&
                `Danh sách Hàng hóa (${totalProducts.toLocaleString('vi-VN')} mã • Trang ${page}/${totalPages})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeTab === 'HANG_HOA'
                ? 'Nhấn vào từng dòng hoặc biểu tượng xem/sửa để mở hồ sơ chi tiết và biến thể màu sắc'
                : 'Dữ liệu phân loại được liên kết trực tiếp với bảng Hàng hóa trên PostgreSQL'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {activeTab === 'HANG_HOA' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'SAGO-Danh-Sach-Hang-Hoa',
                      [
                        'Mã Hàng Hóa',
                        'Tên Hàng Hóa',
                        'Danh Mục',
                        'Loại Hàng Hóa',
                        'Thương Hiệu',
                        'Nhóm Hàng Hóa',
                        'Số Màu',
                        'Đơn Vị',
                        'Tồn Kho',
                        'Giá Bán Thấp Nhất',
                        'Giá Bán Cao Nhất',
                      ],
                      products.map((p) => [
                        p.code,
                        p.name,
                        p.categoryName,
                        p.typeName,
                        p.brandName,
                        p.groupName,
                        p.variantCount || 1,
                        p.primaryUom,
                        p.stockQty,
                        p.minSellPrice ?? p.sellPrice,
                        p.maxSellPrice ?? p.sellPrice,
                      ]),
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-700" />
                  <span>Xuất trang CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    printA4Document(
                      'BẢNG QUẢN LÝ HÀNG HÓA (TRANG ' + page + ')',
                      `<table><thead><tr><th>Mã</th><th>Tên</th><th>Danh mục</th><th>Loại</th><th>Thương hiệu</th><th>Nhóm</th><th>Màu</th><th>Tồn</th><th>Giá bán</th></tr></thead><tbody>${products
                        .map(
                          (p) =>
                            `<tr><td><b>${p.code}</b></td><td>${p.name}</td><td>${p.categoryName}</td><td>${p.typeName}</td><td>${p.brandName}</td><td>${p.groupName}</td><td>${p.variantCount || 1}</td><td>${p.stockQty.toLocaleString('vi-VN')} ${p.primaryUom}</td><td>${formatPriceRange(p)}</td></tr>`,
                        )
                        .join('')}</tbody></table>`,
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>In A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/products/new')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Thêm hàng hóa</span>
                </button>
              </>
            )}

            {activeTab !== 'HANG_HOA' && (
              <button
                type="button"
                onClick={() => openCreateMetaModalForTab(activeTab)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Thêm {TABS.find((t) => t.id === activeTab)?.label}</span>
              </button>
            )}
          </div>
        </div>

        {/* ==================== TAB 1: DANH MỤC ==================== */}
        {activeTab === 'DANH_MUC' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3 w-32">Mã danh mục</th>
                  <th className="p-3">Tên danh mục</th>
                  <th className="p-3">Mô tả</th>
                  <th className="p-3 text-right">Số mã hàng</th>
                  <th className="p-3 text-center w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-mono font-extrabold text-teal-700">{c.code}</td>
                    <td className="p-3 font-bold text-slate-900">{c.name}</td>
                    <td className="p-3 text-slate-600">{c.description}</td>
                    <td className="p-3 text-right font-extrabold tabular-nums">
                      {(c.productCount || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMetaModal(c)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeta(c.id, c.name)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TAB 2: LOẠI HÀNG HÓA ==================== */}
        {activeTab === 'LOAI_HANG_HOA' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3 w-32">Mã loại</th>
                  <th className="p-3">Tên loại hàng hóa</th>
                  <th className="p-3">Danh mục gốc</th>
                  <th className="p-3 text-right">Số mã hàng</th>
                  <th className="p-3 text-center w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productTypes.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-mono font-extrabold text-indigo-700">{t.code}</td>
                    <td className="p-3 font-bold text-slate-900">{t.name}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                        {t.categoryName || t.categoryCode || '—'}
                      </span>
                    </td>
                    <td className="p-3 text-right font-extrabold tabular-nums">
                      {(t.productCount || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMetaModal(t)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeta(t.id, t.name)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TAB 3: THƯƠNG HIỆU ==================== */}
        {activeTab === 'THUONG_HIEU' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3 w-36">Mã thương hiệu</th>
                  <th className="p-3">Tên thương hiệu</th>
                  <th className="p-3">Xuất xứ</th>
                  <th className="p-3">Mô tả</th>
                  <th className="p-3 text-right">Số mã hàng</th>
                  <th className="p-3 text-center w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {brands.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-mono font-extrabold text-blue-700">{b.code}</td>
                    <td className="p-3 font-bold text-slate-900">{b.name}</td>
                    <td className="p-3 text-slate-700 font-semibold">{b.origin}</td>
                    <td className="p-3 text-slate-600">{b.description}</td>
                    <td className="p-3 text-right font-extrabold tabular-nums">
                      {(b.productCount || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMetaModal(b)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeta(b.id, b.name)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TAB 4: NHÓM HÀNG HÓA ==================== */}
        {activeTab === 'NHOM_HANG_HOA' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3 w-32">Mã nhóm</th>
                  <th className="p-3">Tên nhóm hàng hóa</th>
                  <th className="p-3">Danh mục gốc</th>
                  <th className="p-3">ĐVT mặc định</th>
                  <th className="p-3 text-right">Tỷ trọng</th>
                  <th className="p-3 text-right">Số mã hàng</th>
                  <th className="p-3 text-center w-28">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productGroups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-mono font-extrabold text-amber-700">{g.code}</td>
                    <td className="p-3 font-bold text-slate-900">{g.name}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                        {g.categoryName || g.categoryCode || '—'}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-700">{g.defaultUom}</td>
                    <td className="p-3 text-right tabular-nums">{g.defaultDensity} g/cm³</td>
                    <td className="p-3 text-right font-extrabold tabular-nums">
                      {(g.productCount || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMetaModal(g)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeta(g.id, g.name)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TAB 5: HÀNG HÓA (PHÂN TRANG + KÉO CỘT + LỌC DÒNG TIÊU ĐỀ POSTGRESQL) ==================== */}
        {activeTab === 'HANG_HOA' && (
          <div>
            <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/40">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Tìm nhanh mã hàng, tên, màu sắc..."
                    className="h-7.5 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 w-64 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <span className="text-[11px] text-slate-500 font-medium hidden md:inline">
                  Kéo viền cột để chỉnh độ rộng • Nhấn đúp viền để đặt lại • Lọc trực tiếp ở dòng tiêu đề
                </span>
              </div>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetAllProductFilters}
                  className="h-7.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Xóa tất cả bộ lọc</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table data-server-filter="true" className="w-full table-fixed text-left text-[11px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[10.5px]">
                  <tr>
                    <th className="px-1.5 py-2 w-[44px] text-center">Ảnh</th>
                    <th
                      onClick={() => toggleSort('sku')}
                      title="Nhấn để sắp xếp theo Mã hàng"
                      className="px-1.5 py-2 w-[88px] cursor-pointer hover:text-teal-700 select-none"
                    >
                      Mã hàng{sortArrow('sku')}
                    </th>
                    <th
                      onClick={() => toggleSort('name')}
                      title="Nhấn để sắp xếp theo Tên hàng hóa"
                      className="px-1.5 py-2 cursor-pointer hover:text-teal-700 select-none"
                    >
                      Tên hàng hóa{sortArrow('name')}
                    </th>
                    <th className="px-1.5 py-2 w-[78px] text-center">Danh mục</th>
                    <th className="px-1.5 py-2 w-[110px]">Loại hàng</th>
                    <th className="px-1.5 py-2 w-[88px] text-center">Thương hiệu</th>
                    <th className="px-1.5 py-2 w-[94px]">Nhóm hàng</th>
                    <th className="px-1.5 py-2 w-[46px] text-center">Màu</th>
                    <th
                      onClick={() => toggleSort('stock')}
                      title="Nhấn để sắp xếp theo Tồn kho"
                      className="px-1.5 py-2 w-[80px] text-right cursor-pointer hover:text-teal-700 select-none"
                    >
                      Tồn kho{sortArrow('stock')}
                    </th>
                    <th
                      onClick={() => toggleSort('price')}
                      title="Nhấn để sắp xếp theo Giá bán"
                      className="px-1.5 py-2 w-[96px] text-right cursor-pointer hover:text-teal-700 select-none"
                    >
                      Giá bán{sortArrow('price')}
                    </th>
                    <th className="px-1.5 py-2 w-[82px] text-center">Trạng thái</th>
                    <th className="px-1.5 py-2 w-[74px] text-center">Thao tác</th>
                  </tr>
                  {/* Dòng lọc trực tiếp dưới tiêu đề (truy vấn thẳng PostgreSQL 4.798 mã) */}
                  <tr className="bg-white border-t border-slate-200/80 font-normal">
                    <th className="px-1 py-1 text-center text-[9.5px] text-slate-300 font-semibold">
                      <Filter className="w-3 h-3 mx-auto text-teal-600/70" />
                    </th>
                    <th className="px-1 py-1">
                      <input
                        value={filterSkuInput}
                        onChange={(e) => setFilterSkuInput(e.target.value)}
                        placeholder="Lọc mã..."
                        className="w-full h-6 px-1.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] font-mono outline-none"
                      />
                    </th>
                    <th className="px-1 py-1">
                      <input
                        value={filterNameInput}
                        onChange={(e) => setFilterNameInput(e.target.value)}
                        placeholder="Lọc tên hàng..."
                        className="w-full h-6 px-1.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] outline-none"
                      />
                    </th>
                    <th className="px-1 py-1">
                      <select
                        value={filterCategory}
                        onChange={(e) => {
                          setFilterCategory(e.target.value);
                          setPage(1);
                        }}
                        className="w-full h-6 px-0.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[9.5px] outline-none"
                      >
                        <option value="ALL">Tất cả</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="px-1 py-1">
                      <select
                        value={filterType}
                        onChange={(e) => {
                          setFilterType(e.target.value);
                          setPage(1);
                        }}
                        className="w-full h-6 px-0.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] outline-none"
                      >
                        <option value="ALL">Tất cả</option>
                        {productTypes.map((t) => (
                          <option key={t.id} value={t.code}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="px-1 py-1">
                      <select
                        value={filterBrand}
                        onChange={(e) => {
                          setFilterBrand(e.target.value);
                          setPage(1);
                        }}
                        className="w-full h-6 px-0.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] outline-none"
                      >
                        <option value="ALL">Tất cả</option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.code}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="px-1 py-1">
                      <select
                        value={filterGroup}
                        onChange={(e) => {
                          setFilterGroup(e.target.value);
                          setPage(1);
                        }}
                        className="w-full h-6 px-0.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] outline-none"
                      >
                        <option value="ALL">Tất cả</option>
                        {productGroups.map((g) => (
                          <option key={g.id} value={g.code}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="px-1 py-1 text-center text-[9.5px] text-slate-300">—</th>
                    <th className="px-1 py-1">
                      <input
                        type="number"
                        value={filterMinStockInput}
                        onChange={(e) => setFilterMinStockInput(e.target.value)}
                        placeholder="≥ SL"
                        className="w-full h-6 px-1 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] text-right outline-none"
                      />
                    </th>
                    <th className="px-1 py-1">
                      <input
                        type="number"
                        value={filterMinPriceInput}
                        onChange={(e) => setFilterMinPriceInput(e.target.value)}
                        placeholder="≥ giá"
                        className="w-full h-6 px-1 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[10px] text-right outline-none"
                      />
                    </th>
                    <th className="px-1 py-1">
                      <select
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value as 'ALL' | StockStatus);
                          setPage(1);
                        }}
                        className="w-full h-6 px-0.5 rounded border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-teal-500 text-[9.5px] outline-none"
                      >
                        <option value="ALL">Tất cả</option>
                        <option value="SAN_SANG">Sẵn sàng</option>
                        <option value="SAP_HET">Sắp hết</option>
                        <option value="HET_HANG">Hết hàng</option>
                      </select>
                    </th>
                    <th className="px-1 py-1 text-center">
                      {hasAnyFilter ? (
                        <button
                          type="button"
                          onClick={resetAllProductFilters}
                          title="Xóa lọc"
                          className="h-6 px-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-[9.5px] font-bold cursor-pointer"
                        >
                          Xóa
                        </button>
                      ) : (
                        <span className="text-[9.5px] text-slate-300">—</span>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y divide-slate-100 transition-opacity duration-150 ${
                    loadingProducts && products.length > 0 ? 'opacity-55 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  {loadingProducts && products.length === 0 && (
                    <tr>
                      <td colSpan={12} className="p-8 text-center text-slate-500 font-semibold text-xs">
                        <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal-600" />
                        Đang tải dữ liệu từ PostgreSQL...
                      </td>
                    </tr>
                  )}
                  {!loadingProducts && products.length === 0 && (
                    <tr>
                      <td colSpan={12} className="p-8 text-center text-slate-400 font-semibold text-xs">
                        Không tìm thấy hàng hóa phù hợp bộ lọc.
                      </td>
                    </tr>
                  )}
                  {products.map((item) => {
                      const variantCount = item.variantCount ?? item.colorVariants?.length ?? 1;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => router.push(`/products/new?edit=${encodeURIComponent(item.id)}`)}
                          className="transition cursor-pointer hover:bg-teal-50/40"
                        >
                          <td className="px-1 py-1.5 text-center">
                            {item.thumbnailUrl ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.code}
                                loading="lazy"
                                className="w-8 h-8 object-contain rounded-md border border-slate-200 bg-white mx-auto"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-md border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center mx-auto text-slate-300">
                                <Package className="w-3.5 h-3.5" />
                              </div>
                            )}
                          </td>

                          <td className="px-1.5 py-1.5">
                            <div
                              title={item.code}
                              className="font-mono font-extrabold text-teal-700 text-[11px] truncate"
                            >
                              {item.code}
                            </div>
                          </td>

                          <td className="px-1.5 py-1.5">
                            <div
                              title={item.name}
                              className="font-bold text-slate-900 text-[11px] leading-snug line-clamp-1"
                            >
                              {item.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {item.primaryUom} • VAT {item.vatPercent ?? 8}%
                            </div>
                          </td>

                          <td className="px-1 py-1.5">
                            <span
                              title={item.categoryName}
                              className="!block w-full truncate px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[10px] text-center"
                            >
                              {item.categoryName}
                            </span>
                          </td>

                          <td className="px-1 py-1.5">
                            <span
                              title={item.typeName}
                              className="!block w-full truncate px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px] text-left"
                            >
                              {item.typeName}
                            </span>
                          </td>

                          <td className="px-1 py-1.5">
                            <span
                              title={item.brandName}
                              className="!block w-full truncate px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[10px] text-center"
                            >
                              {item.brandName}
                            </span>
                          </td>

                          <td className="px-1 py-1.5">
                            <span
                              title={item.groupName}
                              className="!block w-full truncate px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px] text-left"
                            >
                              {item.groupName}
                            </span>
                          </td>

                          <td className="px-1 py-1.5 text-center">
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-bold whitespace-nowrap">
                              <Palette className="w-2.5 h-2.5 shrink-0" />
                              {variantCount}
                            </span>
                          </td>

                          <td className="px-1.5 py-1.5 text-right tabular-nums">
                            <div
                              title={`${item.stockQty.toLocaleString('vi-VN')} ${item.primaryUom}`}
                              className="font-extrabold text-slate-900 text-[11px] truncate"
                            >
                              {item.stockQty.toLocaleString('vi-VN')}
                            </div>
                            <div className="text-[9.5px] text-slate-400 truncate">
                              {item.primaryUom}
                            </div>
                          </td>

                          <td className="px-1.5 py-1.5 text-right tabular-nums">
                            <div
                              title={`Giá bán: ${formatPriceRange(item)}`}
                              className="font-extrabold text-slate-900 text-[10.5px] truncate"
                            >
                              {formatPriceRange(item)}
                            </div>
                            <div
                              title={`Giá nhập: ${item.costPrice.toLocaleString('vi-VN')} ₫`}
                              className="text-[9.5px] text-slate-500 truncate"
                            >
                              {item.costPrice.toLocaleString('vi-VN')} ₫
                            </div>
                          </td>

                          <td className="px-1 py-1.5 text-center">
                            {getStatusBadge(item.status)}
                          </td>

                          <td className="px-1 py-1.5 text-center">
                            <div className="inline-flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/products/new?edit=${encodeURIComponent(item.id)}`);
                                }}
                                title="Xem chi tiết & biến thể màu sắc"
                                className="p-1 rounded-md bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-700 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/products/new?edit=${encodeURIComponent(item.id)}`);
                                }}
                                title="Chỉnh sửa"
                                className="p-1 rounded-md bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteProduct(item);
                                }}
                                title="Xóa"
                                className="p-1 rounded-md bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* THANH PHÂN TRANG RÕ RÀNG */}
            <div className="px-3.5 py-2.5 border-t border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="text-slate-600 font-semibold tabular-nums inline-flex items-center gap-1.5">
                  {loadingProducts && products.length > 0 && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600 shrink-0" />
                  )}
                  <span>
                    Hiển thị{' '}
                    <strong>
                      {startIdx.toLocaleString('vi-VN')}–{endIdx.toLocaleString('vi-VN')}
                    </strong>{' '}
                    / <strong>{totalProducts.toLocaleString('vi-VN')}</strong> mã hàng hóa • Trang{' '}
                    <strong className="text-teal-700">{page}</strong> / <strong>{totalPages}</strong>
                  </span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-slate-600 font-semibold">
                  <span>Mỗi trang:</span>
                  <select
                    value={pageLimit}
                    onChange={(e) => {
                      setPageLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    className="h-7 px-2 rounded-lg border border-slate-200 bg-white font-bold text-slate-800 outline-none focus:border-teal-500 cursor-pointer"
                  >
                    {PAGE_SIZE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt} dòng
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  title="Trang đầu"
                  disabled={page <= 1}
                  onClick={() => setPage(1)}
                  className="h-7 w-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Trang trước"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40 inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Trước</span>
                </button>

                {buildPageNumbers(page, totalPages).map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`el-${idx}`} className="px-1.5 text-slate-400 font-bold select-none">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={`h-7 min-w-7 px-2 rounded-lg font-bold tabular-nums transition cursor-pointer ${
                        item === page
                          ? 'bg-[#0D9488] text-white shadow-2xs border border-[#0D9488]'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-teal-50 hover:border-teal-300'
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  title="Trang sau"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-7 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40 inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="hidden sm:inline">Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Trang cuối"
                  disabled={page >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="h-7 w-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>

                <form onSubmit={handleJumpPage} className="inline-flex items-center gap-1 ml-1">
                  <span className="text-slate-500 font-semibold">Tới:</span>
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={jumpPageInput}
                    onChange={(e) => setJumpPageInput(e.target.value)}
                    placeholder="Số"
                    className="h-7 w-14 px-2 rounded-lg border border-slate-200 bg-white text-center font-bold text-slate-800 outline-none focus:border-teal-500 tabular-nums"
                  />
                  <button
                    type="submit"
                    className="h-7 px-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
                  >
                    Đi
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. MODAL THÊM / SỬA CHO 4 TAB PHÂN LOẠI */}
      {isMetaModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingMetaId ? 'Chỉnh sửa' : 'Thêm mới'}{' '}
                  {TABS.find((t) => t.id === metaModalTarget)?.label}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMetaModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveMeta} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Mã định danh *</label>
                    <input
                      required
                      value={metaCode}
                      onChange={(e) => setMetaCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Tên {TABS.find((t) => t.id === metaModalTarget)?.label} *
                    </label>
                    <input
                      required
                      value={metaName}
                      onChange={(e) => setMetaName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                </div>

                {(metaModalTarget === 'LOAI_HANG_HOA' || metaModalTarget === 'NHOM_HANG_HOA') && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Thuộc Danh mục gốc</label>
                    <select
                      value={metaParentCategoryCode}
                      onChange={(e) => setMetaParentCategoryCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.code}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {metaModalTarget === 'THUONG_HIEU' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Quốc gia / Xuất xứ</label>
                    <input
                      value={metaOriginOrUom}
                      onChange={(e) => setMetaOriginOrUom(e.target.value)}
                      placeholder="VD: Việt Nam, Nhật Bản, Châu Âu..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                    />
                  </div>
                )}

                {metaModalTarget === 'NHOM_HANG_HOA' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Đơn vị mặc định</label>
                      <input
                        value={metaOriginOrUom}
                        onChange={(e) => setMetaOriginOrUom(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tỷ trọng chuẩn (g/cm³)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={metaDensity}
                        onChange={(e) => setMetaDensity(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mô tả chi tiết</label>
                  <textarea
                    rows={3}
                    value={metaDesc}
                    onChange={(e) => setMetaDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsMetaModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold cursor-pointer"
                  >
                    Lưu thông tin
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
