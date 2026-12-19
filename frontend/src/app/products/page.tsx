'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  CategoryRecord,
  ProductTypeRecord,
  BrandRecord,
  ProductGroupRecord,
  ProductItem,
  StockStatus,
  loadProductStore,
  saveProductStore,
} from '@/lib/productStore';
import {
  Package,
  Search,
  Filter,
  PlusCircle,
  Scale,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Layers,
  X,
  Edit3,
  Trash2,
  Eye,
  QrCode,
  FolderTree,
  Award,
  Boxes,
} from 'lucide-react';

type ActiveTabId = 'DANH_MUC' | 'LOAI_HANG_HOA' | 'THUONG_HIEU' | 'NHOM_HANG_HOA' | 'HANG_HOA';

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

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeRecord[]>([]);
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);

  // Bộ lọc ở Tab Hàng hóa
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterBrand, setFilterBrand] = useState('ALL');
  const [filterGroup, setFilterGroup] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StockStatus>('ALL');
  const [search, setSearch] = useState('');

  const [selectedItem, setSelectedItem] = useState<ProductItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal cho 4 Tab phân loại (Danh mục / Loại hàng hóa / Thương hiệu / Nhóm hàng hóa)
  const [isMetaModalOpen, setIsMetaModalOpen] = useState(false);
  const [metaModalTarget, setMetaModalTarget] =
    useState<Exclude<ActiveTabId, 'HANG_HOA'>>('DANH_MUC');
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [metaCode, setMetaCode] = useState('');
  const [metaName, setMetaName] = useState('');
  const [metaParentCategory, setMetaParentCategory] = useState('');
  const [metaOriginOrUom, setMetaOriginOrUom] = useState('');
  const [metaDensity, setMetaDensity] = useState(7.85);
  const [metaDesc, setMetaDesc] = useState('');

  const syncFromStore = () => {
    const data = loadProductStore();
    setCategories(data.categories);
    setProductTypes(data.productTypes);
    setBrands(data.brands);
    setProductGroups(data.productGroups);
    setProducts(data.products);
    if (data.products.length > 0) {
      setSelectedItem((prev) => {
        if (!prev) return data.products[0];
        return data.products.find((p) => p.id === prev.id) || data.products[0];
      });
    } else {
      setSelectedItem(null);
    }
  };

  useEffect(() => {
    syncFromStore();
    const handleStoreUpdate = () => syncFromStore();
    window.addEventListener('sago-product-store-updated', handleStoreUpdate);
    window.addEventListener('storage', handleStoreUpdate);
    return () => {
      window.removeEventListener('sago-product-store-updated', handleStoreUpdate);
      window.removeEventListener('storage', handleStoreUpdate);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // ==================== ĐIỀU HƯỚNG SANG TRANG RIÊNG THÊM / SỬA HÀNG HÓA (49 MỤC) ====================
  const openCreateProductModal = () => {
    router.push('/products/new');
  };

  const openEditProductModal = (item: ProductItem) => {
    router.push(`/products/new?edit=${encodeURIComponent(item.id)}`);
  };

  const handleDeleteProduct = (item: ProductItem) => {
    const store = loadProductStore();
    const nextProducts = store.products.filter((p) => p.id !== item.id);
    saveProductStore({ ...store, products: nextProducts });
    showToast(`Đã xóa hàng hóa ${item.code} khỏi danh mục!`);
  };

  // ==================== CRUD 4 TAB PHÂN LOẠI (DANH MỤC / LOẠI / THƯƠNG HIỆU / NHÓM) ====================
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
    setMetaCode(`${pfx}-${Math.floor(10 + Math.random() * 89)}`);
    setMetaName('');
    setMetaParentCategory(categories[0]?.name || 'Kim loại Tấm & Cuộn');
    setMetaOriginOrUom(resolvedTarget === 'THUONG_HIEU' ? 'Việt Nam' : 'Tấm');
    setMetaDensity(7.85);
    setMetaDesc('');
    setIsMetaModalOpen(true);
  };

  const openEditMetaModal = (rec: any) => {
    if (activeTab !== 'HANG_HOA') {
      setMetaModalTarget(activeTab);
    }
    setEditingMetaId(rec.id);
    setMetaCode(rec.code);
    setMetaName(rec.name);
    setMetaParentCategory(rec.categoryName || categories[0]?.name || '');
    setMetaOriginOrUom(rec.origin || rec.defaultUom || '');
    setMetaDensity(rec.defaultDensity || 7.85);
    setMetaDesc(rec.description || '');
    setIsMetaModalOpen(true);
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const store = loadProductStore();
    const id = editingMetaId || `META-${Date.now()}`;

    if (metaModalTarget === 'DANH_MUC') {
      const rec: CategoryRecord = {
        id,
        code: metaCode.trim().toUpperCase(),
        name: metaName.trim(),
        description: metaDesc.trim(),
      };
      const next = editingMetaId
        ? store.categories.map((c) => (c.id === editingMetaId ? rec : c))
        : [rec, ...store.categories];
      saveProductStore({ ...store, categories: next });
      showToast(`Đã lưu Danh mục "${rec.name}"!`);
    } else if (metaModalTarget === 'LOAI_HANG_HOA') {
      const rec: ProductTypeRecord = {
        id,
        code: metaCode.trim().toUpperCase(),
        name: metaName.trim(),
        categoryName: metaParentCategory,
        description: metaDesc.trim(),
      };
      const next = editingMetaId
        ? store.productTypes.map((c) => (c.id === editingMetaId ? rec : c))
        : [rec, ...store.productTypes];
      saveProductStore({ ...store, productTypes: next });
      showToast(`Đã lưu Loại hàng hóa "${rec.name}"!`);
    } else if (metaModalTarget === 'THUONG_HIEU') {
      const rec: BrandRecord = {
        id,
        code: metaCode.trim().toUpperCase(),
        name: metaName.trim(),
        origin: metaOriginOrUom.trim() || 'Việt Nam',
        description: metaDesc.trim(),
      };
      const next = editingMetaId
        ? store.brands.map((c) => (c.id === editingMetaId ? rec : c))
        : [rec, ...store.brands];
      saveProductStore({ ...store, brands: next });
      showToast(`Đã lưu Thương hiệu "${rec.name}"!`);
    } else if (metaModalTarget === 'NHOM_HANG_HOA') {
      const rec: ProductGroupRecord = {
        id,
        code: metaCode.trim().toUpperCase(),
        name: metaName.trim(),
        categoryName: metaParentCategory,
        defaultUom: metaOriginOrUom.trim() || 'Tấm',
        defaultDensity: Number(metaDensity) || 7.85,
        description: metaDesc.trim(),
      };
      const next = editingMetaId
        ? store.productGroups.map((c) => (c.id === editingMetaId ? rec : c))
        : [rec, ...store.productGroups];
      saveProductStore({ ...store, productGroups: next });
      showToast(`Đã lưu Nhóm hàng hóa "${rec.name}"!`);
    }
    setIsMetaModalOpen(false);
  };

  const handleDeleteMeta = (id: string, label: string) => {
    const store = loadProductStore();
    if (activeTab === 'DANH_MUC') {
      saveProductStore({
        ...store,
        categories: store.categories.filter((c) => c.id !== id),
      });
    } else if (activeTab === 'LOAI_HANG_HOA') {
      saveProductStore({
        ...store,
        productTypes: store.productTypes.filter((c) => c.id !== id),
      });
    } else if (activeTab === 'THUONG_HIEU') {
      saveProductStore({
        ...store,
        brands: store.brands.filter((c) => c.id !== id),
      });
    } else if (activeTab === 'NHOM_HANG_HOA') {
      saveProductStore({
        ...store,
        productGroups: store.productGroups.filter((c) => c.id !== id),
      });
    }
    showToast(`Đã xóa "${label}" thành công!`);
  };

  const filteredProducts = products.filter((item) => {
    const matchCat = filterCategory === 'ALL' || item.categoryName === filterCategory;
    const matchType = filterType === 'ALL' || item.typeName === filterType;
    const matchBrand = filterBrand === 'ALL' || item.brandName === filterBrand;
    const matchGroup = filterGroup === 'ALL' || item.groupName === filterGroup;
    const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.categoryName.toLowerCase().includes(q) ||
      item.brandName.toLowerCase().includes(q) ||
      item.groupName.toLowerCase().includes(q) ||
      item.aiAliases.some((a) => a.toLowerCase().includes(q));
    return matchCat && matchType && matchBrand && matchGroup && matchStatus && matchSearch;
  });

  const totalInventoryValue = products.reduce((sum, p) => sum + p.stockQty * p.costPrice, 0);
  const totalWeightTon = products.reduce(
    (sum, p) => sum + (p.stockQty * p.weightPerUnitKg) / 1000,
    0,
  );
  const lowStockCount = products.filter((p) => p.status !== 'SAN_SANG').length;

  const getStatusBadge = (status: StockStatus) => {
    if (status === 'SAN_SANG') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
          <span>Sẵn sàng giao</span>
        </span>
      );
    }
    if (status === 'SAP_HET') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
          <span>Sắp chạm tồn tối thiểu</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
        <span>Cần nhập bổ sung</span>
      </span>
    );
  };

  const TABS: { id: ActiveTabId; label: string; count: number; icon: React.ComponentType<any> }[] =
    [
      { id: 'DANH_MUC', label: 'Danh mục', count: categories.length, icon: FolderTree },
      { id: 'LOAI_HANG_HOA', label: 'Loại hàng hóa', count: productTypes.length, icon: Layers },
      { id: 'THUONG_HIEU', label: 'Thương hiệu', count: brands.length, icon: Award },
      { id: 'NHOM_HANG_HOA', label: 'Nhóm hàng hóa', count: productGroups.length, icon: Boxes },
      { id: 'HANG_HOA', label: 'Hàng hóa', count: products.length, icon: Package },
    ];

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER: TIÊU ĐỀ TRANG (5 TAB ĐÃ ĐỒNG BỘ LÊN THANH NAVBAR GÓC PHẢI TRÊN CÙNG) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shadow-md shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">Quản lý Hàng hóa</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
                Đồng bộ 2 Chiều với Nhập kho hàng hóa
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý 5 phân lớp: Danh mục • Loại hàng hóa • Thương hiệu • Nhóm hàng hóa • Hàng hóa
            </p>
          </div>
        </div>
      </div>

      {/* 2. 4 THẺ CHỈ SỐ TỔNG QUAN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Cấu trúc 5 Lớp Hàng hóa</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {products.length} Hàng hóa
          </div>
          <div className="text-[11px] text-teal-700 font-semibold mt-1">
            {categories.length} Danh mục • {productTypes.length} Loại • {brands.length} Thương hiệu •{' '}
            {productGroups.length} Nhóm
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng Trọng lượng Tồn kho</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
            {totalWeightTon.toFixed(1)} Tấn ({Math.round(totalWeightTon * 1000).toLocaleString('vi-VN')} Kg)
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tự động quy đổi song song từ Tấm/Cây/Chiếc sang Kg
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng Giá trị Tồn kho</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {(totalInventoryValue / 1e9).toFixed(2)} Tỷ VNĐ
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Tính theo đơn giá vốn chuẩn của từng mặt hàng
          </div>
        </div>

        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Cảnh báo Tồn tối thiểu</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {lowStockCount} mặt hàng
          </div>
          <div className="text-[11px] text-amber-700 font-semibold mt-1">
            Cần lập phiếu nhập kho bổ sung tại trang Nhập kho
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU CỦA TAB ĐANG CHỌN & NÚT THÊM MỚI NỔI BẬT CỦA RIÊNG TAB ĐÓ */}
      <div className="sago-white-surface rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs">
        <div className="px-4 py-3.5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-teal-50/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              {activeTab === 'DANH_MUC' && 'Quản lý Danh mục Hàng hóa Gốc'}
              {activeTab === 'LOAI_HANG_HOA' && 'Quản lý Loại hàng hóa'}
              {activeTab === 'THUONG_HIEU' && 'Quản lý Thương hiệu & Nhà sản xuất'}
              {activeTab === 'NHOM_HANG_HOA' && 'Quản lý Nhóm hàng hóa Chuyên môn'}
              {activeTab === 'HANG_HOA' && 'Danh sách Hàng hóa Toàn hệ thống'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeTab === 'DANH_MUC' &&
                'Phân loại cấp cao nhất cho toàn bộ nguyên vật liệu và thành phẩm trong nhà máy'}
              {activeTab === 'LOAI_HANG_HOA' &&
                'Phân loại theo bản chất sử dụng (Nguyên vật liệu chính, Thành phẩm gia công, Bán thành phẩm, Phụ kiện...)'}
              {activeTab === 'THUONG_HIEU' &&
                'Danh sách hãng sản xuất thép, nhôm, Inox, sơn công nghiệp và xưởng gia công'}
              {activeTab === 'NHOM_HANG_HOA' &&
                'Thiết lập đơn vị tính mặc định và tỷ trọng vật liệu chuẩn cho từng nhóm hàng'}
              {activeTab === 'HANG_HOA' &&
                'Tách riêng các cột Mã hàng hóa, Tên hàng hóa, Danh mục, Loại hàng hóa, Thương hiệu, Nhóm hàng hóa'}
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
                        'Quy Cách',
                        'Đơn Vị',
                        'Số Kg / 1 ĐV',
                        'Tồn Kho',
                        'Giá Vốn',
                        'Giá Bán',
                      ],
                      filteredProducts.map((p) => [
                        p.code,
                        p.name,
                        p.categoryName,
                        p.typeName,
                        p.brandName,
                        p.groupName,
                        p.specText,
                        p.primaryUom,
                        p.weightPerUnitKg,
                        p.stockQty,
                        p.costPrice,
                        p.sellPrice,
                      ]),
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-700" />
                  <span>Xuất Excel/CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    printA4Document(
                      'BẢNG QUẢN LÝ HÀNG HÓA TOÀN HỆ THỐNG',
                      `<table>
                        <thead>
                          <tr>
                            <th>Mã hàng</th>
                            <th>Tên hàng hóa</th>
                            <th>Danh mục</th>
                            <th>Loại hàng</th>
                            <th>Thương hiệu</th>
                            <th>Nhóm hàng</th>
                            <th>Tồn kho</th>
                            <th>Giá vốn</th>
                            <th>Giá bán</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${filteredProducts
                            .map(
                              (p) =>
                                `<tr>
                                  <td><strong>${p.code}</strong></td>
                                  <td>${p.name}</td>
                                  <td>${p.categoryName}</td>
                                  <td>${p.typeName}</td>
                                  <td>${p.brandName}</td>
                                  <td>${p.groupName}</td>
                                  <td><strong>${p.stockQty} ${p.primaryUom}</strong></td>
                                  <td>${p.costPrice.toLocaleString('vi-VN')} ₫</td>
                                  <td><strong>${p.sellPrice.toLocaleString('vi-VN')} ₫</strong></td>
                                </tr>`,
                            )
                            .join('')}
                        </tbody>
                      </table>`,
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>In Bảng giá A4</span>
                </button>
              </>
            )}

            {/* CHỈ HIỂN THỊ NÚT THÊM CỦA ĐÚNG TAB ĐANG ĐỨNG (NỔI BẬT RÕ RÀNG) */}
            {activeTab === 'DANH_MUC' && (
              <button
                type="button"
                onClick={() => openCreateMetaModalForTab('DANH_MUC')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-teal-600/25 ring-2 ring-teal-200 hover:scale-[1.02] transition cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>+ Thêm Danh mục Mới</span>
              </button>
            )}

            {activeTab === 'LOAI_HANG_HOA' && (
              <button
                type="button"
                onClick={() => openCreateMetaModalForTab('LOAI_HANG_HOA')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-indigo-600/25 ring-2 ring-indigo-200 hover:scale-[1.02] transition cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>+ Thêm Loại hàng hóa Mới</span>
              </button>
            )}

            {activeTab === 'THUONG_HIEU' && (
              <button
                type="button"
                onClick={() => openCreateMetaModalForTab('THUONG_HIEU')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-blue-600/25 ring-2 ring-blue-200 hover:scale-[1.02] transition cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>+ Thêm Thương hiệu Mới</span>
              </button>
            )}

            {activeTab === 'NHOM_HANG_HOA' && (
              <button
                type="button"
                onClick={() => openCreateMetaModalForTab('NHOM_HANG_HOA')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-amber-500/25 ring-2 ring-amber-200 hover:scale-[1.02] transition cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>+ Thêm Nhóm hàng hóa Mới</span>
              </button>
            )}

            {activeTab === 'HANG_HOA' && (
              <button
                type="button"
                onClick={openCreateProductModal}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-teal-600/25 ring-2 ring-teal-200 hover:scale-[1.02] transition cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>+ Thêm Hàng hóa Mới</span>
              </button>
            )}
          </div>
        </div>

        {/* ==================== NỘI DUNG TAB 1: DANH MỤC ==================== */}
        {activeTab === 'DANH_MUC' && (
          <div className="p-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3.5">Mã Danh mục</th>
                    <th className="p-3.5">Tên Danh mục</th>
                    <th className="p-3.5">Mô tả chi tiết</th>
                    <th className="p-3.5 text-center">Số Hàng hóa thuộc Danh mục</th>
                    <th className="p-3.5 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((cat) => {
                    const count = products.filter((p) => p.categoryName === cat.name).length;
                    return (
                      <tr key={cat.id} className="hover:bg-slate-50/80">
                        <td className="p-3.5 font-mono font-bold text-teal-700">{cat.code}</td>
                        <td className="p-3.5 font-extrabold text-slate-900">{cat.name}</td>
                        <td className="p-3.5 text-slate-600">{cat.description}</td>
                        <td className="p-3.5 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px] whitespace-nowrap">
                            {count} mặt hàng
                          </span>
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMetaModal(cat)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 cursor-pointer"
                              title="Chỉnh sửa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(cat.id, cat.name)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
                              title="Xóa"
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
          </div>
        )}

        {/* ==================== NỘI DUNG TAB 2: LOẠI HÀNG HÓA ==================== */}
        {activeTab === 'LOAI_HANG_HOA' && (
          <div className="p-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3.5">Mã Loại hàng</th>
                    <th className="p-3.5">Tên Loại hàng hóa</th>
                    <th className="p-3.5">Thuộc Danh mục</th>
                    <th className="p-3.5">Mô tả</th>
                    <th className="p-3.5 text-center">Số Hàng hóa</th>
                    <th className="p-3.5 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productTypes.map((pt) => {
                    const count = products.filter((p) => p.typeName === pt.name).length;
                    return (
                      <tr key={pt.id} className="hover:bg-slate-50/80">
                        <td className="p-3.5 font-mono font-bold text-indigo-700">{pt.code}</td>
                        <td className="p-3.5 font-extrabold text-slate-900">{pt.name}</td>
                        <td className="p-3.5 font-semibold text-teal-800">{pt.categoryName}</td>
                        <td className="p-3.5 text-slate-600">{pt.description}</td>
                        <td className="p-3.5 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] whitespace-nowrap">
                            {count} mặt hàng
                          </span>
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMetaModal(pt)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(pt.id, pt.name)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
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
          </div>
        )}

        {/* ==================== NỘI DUNG TAB 3: THƯƠNG HIỆU ==================== */}
        {activeTab === 'THUONG_HIEU' && (
          <div className="p-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3.5">Mã Thương hiệu</th>
                    <th className="p-3.5">Tên Thương hiệu</th>
                    <th className="p-3.5">Xuất xứ</th>
                    <th className="p-3.5">Mô tả năng lực</th>
                    <th className="p-3.5 text-center">Số Hàng hóa</th>
                    <th className="p-3.5 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((b) => {
                    const count = products.filter((p) => p.brandName === b.name).length;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/80">
                        <td className="p-3.5 font-mono font-bold text-blue-700">{b.code}</td>
                        <td className="p-3.5 font-extrabold text-slate-900">{b.name}</td>
                        <td className="p-3.5 font-semibold text-slate-700">{b.origin}</td>
                        <td className="p-3.5 text-slate-600">{b.description}</td>
                        <td className="p-3.5 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] whitespace-nowrap">
                            {count} mặt hàng
                          </span>
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMetaModal(b)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(b.id, b.name)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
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
          </div>
        )}

        {/* ==================== NỘI DUNG TAB 4: NHÓM HÀNG HÓA ==================== */}
        {activeTab === 'NHOM_HANG_HOA' && (
          <div className="p-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3.5">Mã Nhóm</th>
                    <th className="p-3.5">Tên Nhóm hàng hóa</th>
                    <th className="p-3.5">Thuộc Danh mục</th>
                    <th className="p-3.5">Đơn vị &amp; Tỷ trọng chuẩn</th>
                    <th className="p-3.5">Mô tả</th>
                    <th className="p-3.5 text-center">Số Hàng hóa</th>
                    <th className="p-3.5 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productGroups.map((grp) => {
                    const count = products.filter((p) => p.groupName === grp.name).length;
                    return (
                      <tr key={grp.id} className="hover:bg-slate-50/80">
                        <td className="p-3.5 font-mono font-bold text-teal-700">{grp.code}</td>
                        <td className="p-3.5 font-extrabold text-slate-900">{grp.name}</td>
                        <td className="p-3.5 font-semibold text-slate-700">{grp.categoryName}</td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                            ĐVT: {grp.defaultUom} • {grp.defaultDensity} g/cm³
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-600">{grp.description}</td>
                        <td className="p-3.5 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px] whitespace-nowrap">
                            {count} mặt hàng
                          </span>
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMetaModal(grp)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(grp.id, grp.name)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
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
          </div>
        )}

        {/* ==================== NỘI DUNG TAB 5: HÀNG HÓA (6 CỘT ĐỘC LẬP) ==================== */}
        {activeTab === 'HANG_HOA' && (
          <div>
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="ALL">Tất cả Danh mục ({categories.length})</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      Danh mục: {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="ALL">Tất cả Loại hàng ({productTypes.length})</option>
                  {productTypes.map((t) => (
                    <option key={t.id} value={t.name}>
                      Loại: {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterBrand}
                  onChange={(e) => setFilterBrand(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="ALL">Tất cả Thương hiệu ({brands.length})</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.name}>
                      Thương hiệu: {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterGroup}
                  onChange={(e) => setFilterGroup(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="ALL">Tất cả Nhóm hàng ({productGroups.length})</option>
                  {productGroups.map((g) => (
                    <option key={g.id} value={g.name}>
                      Nhóm: {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm mã hàng, tên hàng, quy cách..."
                    className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-800 w-60 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-200 bg-white text-xs">
                  <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | StockStatus)}
                    className="outline-none bg-transparent font-semibold text-slate-700"
                  >
                    <option value="ALL">Tất cả trạng thái tồn</option>
                    <option value="SAN_SANG">Sẵn sàng giao</option>
                    <option value="SAP_HET">Sắp chạm tồn tối thiểu</option>
                    <option value="HET_HANG">Cần nhập bổ sung</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3 whitespace-nowrap">Mã hàng hóa</th>
                    <th className="p-3">Tên hàng hóa</th>
                    <th className="p-3 whitespace-nowrap">Danh mục</th>
                    <th className="p-3 whitespace-nowrap">Loại hàng hóa</th>
                    <th className="p-3 whitespace-nowrap">Thương hiệu</th>
                    <th className="p-3 whitespace-nowrap">Nhóm hàng hóa</th>
                    <th className="p-3 whitespace-nowrap">Quy cách &amp; Quy đổi 2 Đơn vị</th>
                    <th className="p-3 text-right whitespace-nowrap">Tồn kho Thực tế</th>
                    <th className="p-3 text-right whitespace-nowrap">Giá vốn / Giá bán</th>
                    <th className="p-3 text-center whitespace-nowrap">Trạng thái</th>
                    <th className="p-3 text-center whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((item) => {
                    const marginPct =
                      item.sellPrice > 0
                        ? Math.round(((item.sellPrice - item.costPrice) / item.sellPrice) * 100)
                        : 0;
                    const totalKg = Number((item.stockQty * item.weightPerUnitKg).toFixed(1));
                    const isSelected = selectedItem?.id === item.id;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className={`transition cursor-pointer ${
                          isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="p-3 whitespace-nowrap">
                          <div className="font-mono font-extrabold text-teal-700 text-xs">
                            {item.code}
                          </div>
                          {item.createdFromReceiptCode && (
                            <div className="mt-1">
                              <span className="px-2 py-0.2 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                                Tạo mới từ {item.createdFromReceiptCode}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="p-3 min-w-[220px]">
                          <div className="font-bold text-slate-900">{item.name}</div>
                          <div className="text-[10.5px] text-slate-400 mt-0.5">
                            {item.warehouseLocation}
                          </div>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px] whitespace-nowrap">
                            {item.categoryName}
                          </span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] whitespace-nowrap">
                            {item.typeName}
                          </span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] whitespace-nowrap">
                            {item.brandName}
                          </span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px] whitespace-nowrap">
                            {item.groupName}
                          </span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <div className="font-bold text-slate-800 mb-1">{item.specText}</div>
                          <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold text-[11px] inline-flex items-center gap-1">
                            <Scale className="w-3 h-3 text-teal-600" />
                            <span>
                              1 {item.primaryUom} = {item.weightPerUnitKg.toLocaleString('vi-VN')}{' '}
                              {item.secondaryUom}
                            </span>
                          </span>
                        </td>

                        <td className="p-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-extrabold text-slate-900 text-xs">
                            {item.stockQty.toLocaleString('vi-VN')} {item.primaryUom}
                          </div>
                          <div className="text-[11px] font-bold text-emerald-700">
                            ≈ {totalKg.toLocaleString('vi-VN')} {item.secondaryUom}
                          </div>
                        </td>

                        <td className="p-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-extrabold text-slate-900">
                            Giá bán: {item.sellPrice.toLocaleString('vi-VN')} ₫
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Giá vốn: {item.costPrice.toLocaleString('vi-VN')} ₫{' '}
                            <span className="text-emerald-700 font-bold">(Lãi {marginPct}%)</span>
                          </div>
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          {getStatusBadge(item.status)}
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedItem(item);
                              }}
                              title="Xem chi tiết 49 mục"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-700 transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditProductModal(item);
                              }}
                              title="Chỉnh sửa 49 thông số"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-700 transition cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProduct(item);
                              }}
                              title="Xóa hàng hóa"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 transition cursor-pointer"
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
          </div>
        )}
      </div>

      {/* 4. KHUNG CHI TIẾT HÀNG HÓA ĐANG CHỌN (HIỂN THỊ ĐẦY ĐỦ 7 NHÓM • 49 MỤC) */}
      {activeTab === 'HANG_HOA' && selectedItem && (
        <div className="sago-white-surface rounded-2xl p-5 border border-teal-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0D9488] text-white flex items-center justify-center font-bold">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-extrabold text-teal-700 text-sm">
                    {selectedItem.code}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    — {selectedItem.name}
                  </span>
                  {getStatusBadge(selectedItem.status)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Hồ sơ kỹ thuật 7 nhóm (49 trường thông tin): Danh mục{' '}
                  <strong>{selectedItem.categoryName}</strong> • Loại{' '}
                  <strong>{selectedItem.typeName}</strong> • Thương hiệu{' '}
                  <strong>{selectedItem.brandName}</strong> • Nhóm{' '}
                  <strong>{selectedItem.groupName}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openEditProductModal(selectedItem)}
              className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa đầy đủ 49 mục</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="font-extrabold text-teal-800">
                1. Thông tin cơ bản &amp; 2. Tài liệu
              </div>
              <div>
                Nhà sản xuất: <strong>{selectedItem.manufacturer || selectedItem.brandName}</strong>
              </div>
              <div>
                Trạng thái KD: <strong>{selectedItem.productActiveStatus || 'Đang kinh doanh'}</strong>
              </div>
              <div className="text-slate-500">
                Bản vẽ / CAD: <strong>{selectedItem.technicalDrawingFile || 'Đã đính kèm'}</strong> •{' '}
                <strong>{selectedItem.cadPdfFile || 'CAD/PDF'}</strong>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-1">
              <div className="font-extrabold text-teal-900">3. Thông số kỹ thuật</div>
              <div>
                Chất liệu: <strong>{selectedItem.material || 'Thép tiêu chuẩn'}</strong>
              </div>
              <div>
                Dài × Rộng × Cao × Dày:{' '}
                <strong>
                  {selectedItem.lengthMm} × {selectedItem.widthMm} ×{' '}
                  {selectedItem.heightMm || selectedItem.thicknessMm} × {selectedItem.thicknessMm} mm
                </strong>
              </div>
              <div>
                Trọng lượng: <strong>{selectedItem.weightPerUnitKg} Kg</strong> • Màu:{' '}
                <strong>{selectedItem.color || 'Tiêu chuẩn'}</strong>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-1">
              <div className="font-extrabold text-blue-900">4. Giá &amp; 5. Quản lý kho</div>
              <div>
                Giá nhập: <strong>{selectedItem.costPrice.toLocaleString('vi-VN')} ₫</strong> • Giá
                bán: <strong>{selectedItem.sellPrice.toLocaleString('vi-VN')} ₫</strong>
              </div>
              <div>
                Giá sỉ:{' '}
                <strong>
                  {(selectedItem.wholesalePrice || selectedItem.sellPrice).toLocaleString('vi-VN')} ₫
                </strong>{' '}
                • VAT: <strong>{selectedItem.vatPercent ?? 10}%</strong> • Phí GC:{' '}
                <strong>{(selectedItem.processingCost ?? 0).toLocaleString('vi-VN')} ₫</strong>
              </div>
              <div>
                Tồn: <strong>{selectedItem.stockQty}</strong> (Min: {selectedItem.minStockQty} • Max:{' '}
                {selectedItem.maxStockQty || selectedItem.minStockQty * 10} • Cảnh báo:{' '}
                {selectedItem.warningStockQty || selectedItem.minStockQty})
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-1">
              <div className="font-extrabold text-indigo-900">
                6. Nhà cung cấp &amp; 7. Sản xuất
              </div>
              <div>
                NCC: <strong>{selectedItem.supplierOrWorkshop}</strong> (Mã NCC:{' '}
                <strong>{selectedItem.supplierItemCode || selectedItem.code}</strong> • Giao:{' '}
                <strong>{selectedItem.leadTimeDays ?? 3} ngày</strong>)
              </div>
              <div>
                Công đoạn: <strong>{selectedItem.machiningStages || 'Cắt Laser, Chấn'}</strong>
              </div>
              <div>
                Tỷ lệ hao hụt: <strong>{selectedItem.scrapRatePercent ?? 3.5}%</strong> • SP liên
                quan: <strong>{selectedItem.relatedProducts || 'Có'}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA CHO 4 TAB: DANH MỤC - LOẠI HÀNG HÓA - THƯƠNG HIỆU - NHÓM HÀNG HÓA */}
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
                    value={metaParentCategory}
                    onChange={(e) => setMetaParentCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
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
                    placeholder="VD: Việt Nam, Nhật Bản, Hàn Quốc..."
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
                      placeholder="VD: Tấm, Cây, Chiếc..."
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
