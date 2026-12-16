'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  CategoryRecord,
  ProductTypeRecord,
  BrandRecord,
  ProductGroupRecord,
  ProductItem,
  computeStockStatus,
  loadProductStore,
  saveProductStore,
} from '@/lib/productStore';
import {
  Package,
  ArrowLeft,
  Save,
  CheckCircle2,
  Image as ImageIcon,
  FileText,
  Sliders,
  DollarSign,
  Warehouse,
  Truck,
  Factory,
  Upload,
  Layers,
} from 'lucide-react';

type SectionFilterId =
  | 'ALL'
  | 'SEC_1'
  | 'SEC_2'
  | 'SEC_3'
  | 'SEC_4'
  | 'SEC_5'
  | 'SEC_6'
  | 'SEC_7';

export default function AddOrEditProductPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit') || searchParams.get('id') || '';

  const [sectionFilter, setSectionFilter] = useState<SectionFilterId>('ALL');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeRecord[]>([]);
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // ==================== 49 TRƯỜNG THÔNG TIN HÀNG HÓA (7 NHÓM) ====================
  // 1. Thông tin cơ bản (1 - 9)
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [typeName, setTypeName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [description, setDescription] = useState('');
  const [productActiveStatus, setProductActiveStatus] = useState('Đang kinh doanh');

  // 2. Hình ảnh và tài liệu (10 - 15)
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [realPhotoUrl, setRealPhotoUrl] = useState('');
  const [crossSectionImageUrl, setCrossSectionImageUrl] = useState('');
  const [technicalDrawingFile, setTechnicalDrawingFile] = useState('');
  const [manualDocumentFile, setManualDocumentFile] = useState('');
  const [cadPdfFile, setCadPdfFile] = useState('');

  // 3. Thông số kỹ thuật (16 - 25)
  const [material, setMaterial] = useState('Thép cacbon SS400 (JIS G3101)');
  const [lengthMm, setLengthMm] = useState(6000);
  const [widthMm, setWidthMm] = useState(1500);
  const [heightMm, setHeightMm] = useState(8);
  const [thicknessMm, setThicknessMm] = useState(8);
  const [density, setDensity] = useState(7.85);
  const [weightPerUnitKg, setWeightPerUnitKg] = useState(565.2);
  const [color, setColor] = useState('Xám đen cán nóng tiêu chuẩn');
  const [specText, setSpecText] = useState('6000 × 1500 × 8 mm');
  const [crossSectionSize, setCrossSectionSize] = useState('Tiết diện phẳng 1500 × 8 mm');
  const [additionalSpecs, setAdditionalSpecs] = useState(
    'Giới hạn chảy ≥ 245 MPa • Dung sai độ dày ±0.25mm',
  );

  // 4. Giá và đơn vị tính (26 - 33)
  const [primaryUom, setPrimaryUom] = useState('Tấm');
  const [secondaryUom, setSecondaryUom] = useState('Kg');
  const [conversionNote, setConversionNote] = useState('1 Tấm = 565,2 Kg');
  const [costPrice, setCostPrice] = useState(9150000);
  const [sellPrice, setSellPrice] = useState(10350000);
  const [wholesalePrice, setWholesalePrice] = useState(9950000);
  const [vatPercent, setVatPercent] = useState(10);
  const [processingCost, setProcessingCost] = useState(250000);

  // 5. Quản lý kho (34 - 39)
  const [warehouseName, setWarehouseName] = useState('Kho Trung tâm Bình Dương (VSIP 1)');
  const [storageBin, setStorageBin] = useState('Khu A • Kệ A-01 • Ô 02');
  const [stockQty, setStockQty] = useState(50);
  const [minStockQty, setMinStockQty] = useState(20);
  const [maxStockQty, setMaxStockQty] = useState(300);
  const [warningStockQty, setWarningStockQty] = useState(30);

  // 6. Nhà cung cấp (40 - 43)
  const [supplierOrWorkshop, setSupplierOrWorkshop] = useState('Tập đoàn Hòa Phát');
  const [supplierItemCode, setSupplierItemCode] = useState('HPG-SS400-8X1500X6000');
  const [supplierImportPrice, setSupplierImportPrice] = useState(9050000);
  const [leadTimeDays, setLeadTimeDays] = useState(3);

  // 7. Thông tin sản xuất (44 - 49)
  const [bomLevelData, setBomLevelData] = useState(
    'Cấp 1 (Định mức phôi thép tấm + vật tư phụ)',
  );
  const [productionProcess, setProductionProcess] = useState(
    'Xếp hình Nesting → Cắt Laser Fiber → Chấn gấp CNC → Kiểm định QC',
  );
  const [machiningStages, setMachiningStages] = useState('Cắt Laser CNC, Đột lỗ, Chấn gấp');
  const [productionTime, setProductionTime] = useState('15 phút / sản phẩm');
  const [scrapRatePercent, setScrapRatePercent] = useState(3.5);
  const [relatedProducts, setRelatedProducts] = useState('TP-SS400-T10, PK-BL-M16X60');
  const [aliasesText, setAliasesText] = useState('Chi tiết thép 8 ly, Bản mã cắt Laser');

  useEffect(() => {
    const store = loadProductStore();
    setCategories(store.categories);
    setProductTypes(store.productTypes);
    setBrands(store.brands);
    setProductGroups(store.productGroups);
    setProducts(store.products);

    if (editId) {
      const found = store.products.find((p) => p.id === editId || p.code === editId);
      if (found) {
        setEditingProduct(found);
        // 1. Thông tin cơ bản (1-9)
        setCode(found.code);
        setName(found.name);
        setTypeName(found.typeName);
        setCategoryName(found.categoryName);
        setGroupName(found.groupName);
        setBrandName(found.brandName);
        setManufacturer(found.manufacturer || found.brandName);
        setDescription(found.description || '');
        setProductActiveStatus(found.productActiveStatus || 'Đang kinh doanh');

        // 2. Hình ảnh & tài liệu (10-15)
        setThumbnailUrl(found.thumbnailUrl || '');
        setRealPhotoUrl(found.realPhotoUrl || '');
        setCrossSectionImageUrl(found.crossSectionImageUrl || '');
        setTechnicalDrawingFile(found.technicalDrawingFile || '');
        setManualDocumentFile(found.manualDocumentFile || '');
        setCadPdfFile(found.cadPdfFile || '');

        // 3. Thông số kỹ thuật (16-25)
        setMaterial(found.material || 'Thép cacbon SS400');
        setLengthMm(found.lengthMm);
        setWidthMm(found.widthMm);
        setHeightMm(found.heightMm ?? found.thicknessMm);
        setThicknessMm(found.thicknessMm);
        setDensity(found.density);
        setWeightPerUnitKg(found.weightPerUnitKg);
        setColor(found.color || 'Xám thép tiêu chuẩn');
        setSpecText(found.specText);
        setCrossSectionSize(found.crossSectionSize || found.specText);
        setAdditionalSpecs(found.additionalSpecs || '');

        // 4. Giá & đơn vị tính (26-33)
        setPrimaryUom(found.primaryUom);
        setSecondaryUom(found.secondaryUom);
        setConversionNote(
          found.conversionNote ||
            `1 ${found.primaryUom} = ${found.weightPerUnitKg} ${found.secondaryUom}`,
        );
        setCostPrice(found.costPrice);
        setSellPrice(found.sellPrice);
        setWholesalePrice(found.wholesalePrice || Math.round(found.sellPrice * 0.96));
        setVatPercent(found.vatPercent ?? 10);
        setProcessingCost(found.processingCost ?? 0);

        // 5. Quản lý kho (34-39)
        setWarehouseName(found.warehouseName || 'Kho Trung tâm Bình Dương (VSIP 1)');
        setStorageBin(found.storageBin || 'Khu A • Kệ A-01 • Ô 01');
        setStockQty(found.stockQty);
        setMinStockQty(found.minStockQty);
        setMaxStockQty(found.maxStockQty || found.minStockQty * 10);
        setWarningStockQty(found.warningStockQty || Math.round(found.minStockQty * 1.25));

        // 6. Nhà cung cấp (40-43)
        setSupplierOrWorkshop(found.supplierOrWorkshop);
        setSupplierItemCode(found.supplierItemCode || found.code);
        setSupplierImportPrice(found.supplierImportPrice || found.costPrice);
        setLeadTimeDays(found.leadTimeDays ?? 3);

        // 7. Thông tin sản xuất (44-49)
        setBomLevelData(found.bomLevelData || 'Cấp 1 (Định mức vật tư trực tiếp)');
        setProductionProcess(
          found.productionProcess || 'Xếp phôi Nesting → Cắt CNC → Kiểm tra QC',
        );
        setMachiningStages(found.machiningStages || 'Cắt Laser CNC, Chấn gấp');
        setProductionTime(found.productionTime || '15 phút / đơn vị');
        setScrapRatePercent(found.scrapRatePercent ?? 3.5);
        setRelatedProducts(found.relatedProducts || '');
        setAliasesText((found.aiAliases || []).join(', '));
        return;
      }
    }

    // Nếu thêm mới, thiết lập giá trị mặc định từ danh mục có sẵn
    setCode(`HH-SAGO-${String(store.products.length + 1).padStart(3, '0')}`);
    setCategoryName(store.categories[0]?.name || '');
    setTypeName(store.productTypes[0]?.name || '');
    setBrandName(store.brands[0]?.name || '');
    setGroupName(store.productGroups[0]?.name || '');
    setManufacturer(store.brands[0]?.name || 'Nhà máy Thép Hòa Phát Dung Quất');
  }, [editId]);

  const recalcWeightAndSpec = (
    l: number,
    w: number,
    h: number,
    t: number,
    d: number,
    pUom = primaryUom,
    sUom = secondaryUom,
  ) => {
    setSpecText(`${l} × ${w} × ${t} mm`);
    setCrossSectionSize(`Tiết diện ${w} × ${t} mm (Cao ${h} mm)`);
    if (l > 0 && w > 0 && t > 0 && d > 0) {
      const kg = Number(((l * w * t * d) / 1_000_000).toFixed(2));
      setWeightPerUnitKg(kg);
      setConversionNote(`1 ${pUom} = ${kg.toLocaleString('vi-VN')} ${sUom}`);
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;

    const store = loadProductStore();
    const aliases = aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (aliases.length === 0) aliases.push(name.trim());

    const payload: Omit<ProductItem, 'id' | 'status'> = {
      // 1. Thông tin cơ bản (1-9)
      code: code.trim().toUpperCase(),
      name: name.trim(),
      typeName,
      categoryName,
      groupName,
      brandName,
      manufacturer: manufacturer.trim() || brandName,
      description: description.trim(),
      productActiveStatus,

      // 2. Hình ảnh & tài liệu (10-15)
      thumbnailUrl: thumbnailUrl.trim(),
      realPhotoUrl: realPhotoUrl.trim(),
      crossSectionImageUrl: crossSectionImageUrl.trim(),
      technicalDrawingFile: technicalDrawingFile.trim(),
      manualDocumentFile: manualDocumentFile.trim(),
      cadPdfFile: cadPdfFile.trim(),

      // 3. Thông số kỹ thuật (16-25)
      material: material.trim(),
      lengthMm: Number(lengthMm) || 0,
      widthMm: Number(widthMm) || 0,
      heightMm: Number(heightMm) || 0,
      thicknessMm: Number(thicknessMm) || 0,
      density: Number(density) || 7.85,
      weightPerUnitKg: Number(weightPerUnitKg) || 1,
      color: color.trim(),
      specText: specText.trim() || `${lengthMm} × ${widthMm} × ${thicknessMm} mm`,
      crossSectionSize: crossSectionSize.trim(),
      additionalSpecs: additionalSpecs.trim(),

      // 4. Giá & đơn vị tính (26-33)
      primaryUom: primaryUom.trim() || 'Chiếc',
      secondaryUom: secondaryUom.trim() || 'Kg',
      conversionNote:
        conversionNote.trim() ||
        `1 ${primaryUom.trim() || 'Chiếc'} = ${Number(weightPerUnitKg) || 1} ${
          secondaryUom.trim() || 'Kg'
        }`,
      costPrice: Number(costPrice) || 0,
      sellPrice: Number(sellPrice) || 0,
      wholesalePrice: Number(wholesalePrice) || Number(sellPrice) || 0,
      vatPercent: Number(vatPercent) || 0,
      processingCost: Number(processingCost) || 0,

      // 5. Quản lý kho (34-39)
      warehouseName: warehouseName.trim(),
      storageBin: storageBin.trim(),
      warehouseLocation: `${warehouseName.trim()} • ${storageBin.trim()}`,
      stockQty: Number(stockQty) || 0,
      minStockQty: Number(minStockQty) || 0,
      maxStockQty: Number(maxStockQty) || 0,
      warningStockQty: Number(warningStockQty) || 0,
      reservedQty: editingProduct ? editingProduct.reservedQty : 0,

      // 6. Nhà cung cấp (40-43)
      supplierOrWorkshop: supplierOrWorkshop.trim() || brandName,
      supplierItemCode: supplierItemCode.trim() || code.trim().toUpperCase(),
      supplierImportPrice: Number(supplierImportPrice) || Number(costPrice) || 0,
      leadTimeDays: Number(leadTimeDays) || 1,

      // 7. Thông tin sản xuất (44-49)
      bomLevelData: bomLevelData.trim(),
      productionProcess: productionProcess.trim(),
      machiningStages: machiningStages.trim(),
      productionTime: productionTime.trim(),
      scrapRatePercent: Number(scrapRatePercent) || 0,
      relatedProducts: relatedProducts.trim(),

      aiAliases: aliases,
      createdFromReceiptId: editingProduct?.createdFromReceiptId,
      createdFromReceiptCode: editingProduct?.createdFromReceiptCode,
    };

    const nextProducts = editingProduct
      ? store.products.map((p) =>
          p.id === editingProduct.id
            ? {
                ...p,
                ...payload,
                status: computeStockStatus(payload.stockQty, payload.minStockQty),
              }
            : p,
        )
      : [
          {
            id: `PRD-${Date.now()}`,
            ...payload,
            status: computeStockStatus(payload.stockQty, payload.minStockQty),
          },
          ...store.products,
        ];

    saveProductStore({
      categories: store.categories,
      productTypes: store.productTypes,
      brands: store.brands,
      productGroups: store.productGroups,
      products: nextProducts,
      receipts: store.receipts,
    });

    setToastMsg(
      editingProduct
        ? `Đã cập nhật hàng hóa [${payload.code}] ${payload.name} (đầy đủ 49 mục)!`
        : `Đã thêm hàng hóa mới [${payload.code}] ${payload.name} (đầy đủ 49 mục)!`,
    );

    setTimeout(() => {
      router.push('/products?tab=HANG_HOA');
    }, 500);
  };

  const SECTION_TABS: { id: SectionFilterId; label: string }[] = [
    { id: 'ALL', label: 'Tất cả 7 Nhóm (1–49)' },
    { id: 'SEC_1', label: '1. Cơ bản (1–9)' },
    { id: 'SEC_2', label: '2. Hình ảnh & Tài liệu (10–15)' },
    { id: 'SEC_3', label: '3. Thông số KT (16–25)' },
    { id: 'SEC_4', label: '4. Giá & ĐVT (26–33)' },
    { id: 'SEC_5', label: '5. Quản lý kho (34–39)' },
    { id: 'SEC_6', label: '6. Nhà cung cấp (40–43)' },
    { id: 'SEC_7', label: '7. Sản xuất (44–49)' },
  ];

  const showSection = (id: SectionFilterId) =>
    sectionFilter === 'ALL' || sectionFilter === id;

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto pb-16">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER TRANG RIÊNG & CÁC TAB NHÓM Ở GÓC PHẢI TRÊN CÙNG */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/products?tab=HANG_HOA"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition"
          >
            <ArrowLeft className="w-4 h-4 text-teal-700" />
            <span>Quay lại Danh sách Hàng hóa</span>
          </Link>

          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shadow-md shrink-0">
            <Package className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">
                {editingProduct
                  ? `Chỉnh sửa Hàng hóa: ${editingProduct.code}`
                  : 'Trang Thêm Hàng hóa Mới'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
                Đầy đủ 7 Nhóm • 49 Trường Thông tin Chuẩn
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              1. Thông tin cơ bản (1–9) • 2. Hình ảnh &amp; tài liệu (10–15) • 3. Thông số kỹ thuật (16–25) • 4. Giá &amp; ĐVT (26–33) • 5. Quản lý kho (34–39) • 6. Nhà cung cấp (40–43) • 7. Sản xuất (44–49)
            </p>
          </div>
        </div>

        {/* CÁC TAB PHÂN NHÓM Ở GÓC PHẢI TRÊN CÙNG */}
        <div className="inline-flex items-center gap-1 flex-wrap bg-white/95 backdrop-blur-xl p-1.5 rounded-2xl border border-slate-200/90 shadow-xs ml-auto">
          {SECTION_TABS.map((tab) => {
            const isActive = sectionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0D9488] text-white font-extrabold shadow-xs'
                    : 'bg-transparent text-slate-700 font-semibold hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. FORM ĐẦY ĐỦ 7 NHÓM & 49 MỤC TRÊN TRANG RIÊNG RỘNG RÃI */}
      <form onSubmit={handleSaveProduct} className="space-y-6 text-xs">
        {/* Thanh tác vụ nhanh phía trên */}
        <div className="sago-white-surface rounded-2xl px-5 py-3.5 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
            <Layers className="w-4 h-4 text-teal-700" />
            <span>
              Đang hiển thị:{' '}
              <strong className="text-slate-900">
                {SECTION_TABS.find((t) => t.id === sectionFilter)?.label}
              </strong>{' '}
              • Tổng cộng {products.length} mặt hàng trong hệ thống
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/products?tab=HANG_HOA"
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white font-extrabold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>
                {editingProduct
                  ? 'Lưu Cập nhật Hàng hóa (49 Mục)'
                  : 'Lưu Thêm Hàng hóa Mới (49 Mục)'}
              </span>
            </button>
          </div>
        </div>

        {/* ==================== NHÓM 1: THÔNG TIN CƠ BẢN (MỤC 1 - 9) ==================== */}
        {showSection('SEC_1') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-extrabold">
                1
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-900">
                  1. Thông tin cơ bản (Mục 1 – 9)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Định danh mã hàng, tên gọi, phân lớp 4 cấp (Loại • Danh mục • Nhóm • Thương hiệu), nhà sản xuất và trạng thái
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  1. Mã hàng hóa *
                </label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="VD: TP-SS400-T10"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  2. Tên hàng hóa *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Thép tấm cán nóng SS400 tiêu chuẩn JIS G3101 (10x1500x6000mm)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  3. Loại hàng hóa *
                </label>
                <select
                  value={typeName}
                  onChange={(e) => setTypeName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {productTypes.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  4. Danh mục hàng hóa *
                </label>
                <select
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  5. Nhóm hàng hóa *
                </label>
                <select
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {productGroups.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  6. Thương hiệu *
                </label>
                <select
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  7. Nhà sản xuất
                </label>
                <input
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="VD: Khu liên hợp Gang thép Hòa Phát Dung Quất"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  9. Trạng thái hàng hóa
                </label>
                <select
                  value={productActiveStatus}
                  onChange={(e) => setProductActiveStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-teal-800"
                >
                  <option value="Đang kinh doanh">Đang kinh doanh</option>
                  <option value="Hàng đặt sản xuất theo bản vẽ">
                    Hàng đặt sản xuất theo bản vẽ
                  </option>
                  <option value="Tạm ngừng nhập mới">Tạm ngừng nhập mới</option>
                  <option value="Ngừng kinh doanh">Ngừng kinh doanh</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  8. Mô tả hàng hóa
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả đặc tính kỹ thuật, ứng dụng và tiêu chuẩn nghiệm thu của hàng hóa..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 2: HÌNH ẢNH VÀ TÀI LIỆU (MỤC 10 - 15) ==================== */}
        {showSection('SEC_2') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-blue-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-blue-100">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-extrabold">
                2
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-blue-900">
                  2. Hình ảnh và tài liệu (Mục 10 – 15)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Đính kèm hình ảnh đại diện, ảnh thực tế, ảnh mặt cắt, bản vẽ kỹ thuật, tài liệu hướng dẫn và tệp CAD/PDF
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  10. Hình ảnh sản phẩm đại diện
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="Tên file hoặc URL ảnh đại diện..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Chọn</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setThumbnailUrl(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  11. Ảnh thực tế sản phẩm
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={realPhotoUrl}
                    onChange={(e) => setRealPhotoUrl(e.target.value)}
                    placeholder="Tên file hoặc URL ảnh thực tế..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setRealPhotoUrl(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  12. Hình ảnh mặt cắt sản phẩm
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={crossSectionImageUrl}
                    onChange={(e) => setCrossSectionImageUrl(e.target.value)}
                    placeholder="Ảnh mặt cắt / tiết diện sản phẩm..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setCrossSectionImageUrl(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  13. Bản vẽ kỹ thuật
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={technicalDrawingFile}
                    onChange={(e) => setTechnicalDrawingFile(e.target.value)}
                    placeholder="VD: BV-CHI-TIET-SAN-PHAM.pdf"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Tải lên</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setTechnicalDrawingFile(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  14. Tài liệu hướng dẫn
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={manualDocumentFile}
                    onChange={(e) => setManualDocumentFile(e.target.value)}
                    placeholder="VD: HD-Lap-Dat-Va-Bao-Quan.pdf"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Tải lên</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setManualDocumentFile(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  15. Tệp CAD/PDF (Phục vụ AI Đọc Bản vẽ)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={cadPdfFile}
                    onChange={(e) => setCadPdfFile(e.target.value)}
                    placeholder="VD: Ban-Ve-CNC.dwg / .dxf / .pdf"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tệp CAD</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setCadPdfFile(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 3: THÔNG SỐ KỸ THUẬT (MỤC 16 - 25) ==================== */}
        {showSection('SEC_3') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-teal-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-teal-100">
              <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-extrabold">
                3
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-900">
                  3. Thông số kỹ thuật (Mục 16 – 25)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Chất liệu, kích thước hình học (Dài × Rộng × Cao × Dày), tự động tính trọng lượng theo tỷ trọng vật liệu
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  16. Chất liệu
                </label>
                <input
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="VD: Thép cacbon SS400 / Inox SUS304 / Nhôm 6063-T5"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tỷ trọng chuẩn (g/cm³)
                </label>
                <select
                  value={density}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setDensity(v);
                    recalcWeightAndSpec(
                      lengthMm,
                      widthMm,
                      heightMm,
                      thicknessMm,
                      v,
                      primaryUom,
                      secondaryUom,
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value={7.85}>7,85 (Thép SS400/Q345B)</option>
                  <option value={7.93}>7,93 (Inox SUS304)</option>
                  <option value={2.7}>2,70 (Nhôm 6063)</option>
                  <option value={1.4}>1,40 (Sơn / Hóa chất)</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  22. Màu sắc
                </label>
                <input
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="VD: Xám đen cán nóng, Trắng bạc Inox, Xám ghi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  17. Chiều dài (mm)
                </label>
                <input
                  type="number"
                  value={lengthMm}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setLengthMm(v);
                    recalcWeightAndSpec(
                      v,
                      widthMm,
                      heightMm,
                      thicknessMm,
                      density,
                      primaryUom,
                      secondaryUom,
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  18. Chiều rộng (mm)
                </label>
                <input
                  type="number"
                  value={widthMm}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setWidthMm(v);
                    recalcWeightAndSpec(
                      lengthMm,
                      v,
                      heightMm,
                      thicknessMm,
                      density,
                      primaryUom,
                      secondaryUom,
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  19. Chiều cao (mm)
                </label>
                <input
                  type="number"
                  value={heightMm}
                  onChange={(e) => setHeightMm(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  20. Độ dày (mm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={thicknessMm}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setThicknessMm(v);
                    recalcWeightAndSpec(
                      lengthMm,
                      widthMm,
                      heightMm,
                      v,
                      density,
                      primaryUom,
                      secondaryUom,
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-teal-900 mb-1">
                  21. Trọng lượng (Kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={weightPerUnitKg}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setWeightPerUnitKg(v);
                    setConversionNote(
                      `1 ${primaryUom} = ${v.toLocaleString('vi-VN')} ${secondaryUom}`,
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 bg-teal-50/40 font-extrabold text-teal-800"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  23. Quy cách sản phẩm
                </label>
                <input
                  value={specText}
                  onChange={(e) => setSpecText(e.target.value)}
                  placeholder="VD: 6000 × 1500 × 10 mm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  24. Kích thước mặt cắt
                </label>
                <input
                  value={crossSectionSize}
                  onChange={(e) => setCrossSectionSize(e.target.value)}
                  placeholder="VD: H350×175×7×11mm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  25. Thông số kỹ thuật bổ sung
                </label>
                <input
                  value={additionalSpecs}
                  onChange={(e) => setAdditionalSpecs(e.target.value)}
                  placeholder="VD: Đục 4 lỗ Φ22, Cấp bền 8.8, Siêu âm mối hàn AWS D1.1..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 4: GIÁ VÀ ĐƠN VỊ TÍNH (MỤC 26 - 33) ==================== */}
        {showSection('SEC_4') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-amber-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-amber-100">
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-extrabold">
                4
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-900">
                  4. Giá và đơn vị tính (Mục 26 – 33)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Quản lý song song 2 đơn vị tính (Tấm/Cây/Chiếc ↔ Kg), giá nhập, giá bán lẻ, giá sỉ, thuế VAT và chi phí gia công
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  26. Đơn vị tính chính
                </label>
                <input
                  value={primaryUom}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPrimaryUom(v);
                    setConversionNote(
                      `1 ${v} = ${weightPerUnitKg.toLocaleString('vi-VN')} ${secondaryUom}`,
                    );
                  }}
                  placeholder="VD: Tấm, Cây, Chiếc, Bộ..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  27. Đơn vị tính phụ
                </label>
                <input
                  value={secondaryUom}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSecondaryUom(v);
                    setConversionNote(
                      `1 ${primaryUom} = ${weightPerUnitKg.toLocaleString('vi-VN')} ${v}`,
                    );
                  }}
                  placeholder="VD: Kg, Tấn, Mét..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  28. Quy đổi đơn vị (Song song 2 ĐVT)
                </label>
                <input
                  value={conversionNote}
                  onChange={(e) => setConversionNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 font-extrabold text-amber-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  29. Giá nhập (VNĐ)
                </label>
                <input
                  type="number"
                  value={costPrice}
                  onChange={(e) => setCostPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-teal-900 mb-1">
                  30. Giá bán (VNĐ)
                </label>
                <input
                  type="number"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 bg-teal-50/40 font-extrabold text-teal-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  31. Giá sỉ / Giá đại lý (VNĐ)
                </label>
                <input
                  type="number"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    32. VAT (%)
                  </label>
                  <input
                    type="number"
                    value={vatPercent}
                    onChange={(e) => setVatPercent(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    33. Chi phí gia công
                  </label>
                  <input
                    type="number"
                    value={processingCost}
                    onChange={(e) => setProcessingCost(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 5: QUẢN LÝ KHO (MỤC 34 - 39) ==================== */}
        {showSection('SEC_5') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-emerald-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-emerald-100">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-extrabold">
                5
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-900">
                  5. Quản lý kho (Mục 34 – 39)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Kho lưu trữ, vị trí Kệ/Ô, số lượng tồn hiện tại và các ngưỡng tồn tối thiểu, tối đa, mức cảnh báo đặt hàng
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  34. Kho lưu trữ
                </label>
                <input
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  placeholder="VD: Kho Trung tâm Bình Dương (VSIP 1)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  35. Vị trí lưu trữ (Kệ / Ô)
                </label>
                <input
                  value={storageBin}
                  onChange={(e) => setStorageBin(e.target.value)}
                  placeholder="VD: Khu A • Kệ A-02 • Ô 01"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-emerald-900 mb-1">
                  36. Số lượng tồn kho
                </label>
                <input
                  type="number"
                  value={stockQty}
                  onChange={(e) => setStockQty(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-emerald-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  37. Tồn kho tối thiểu
                </label>
                <input
                  type="number"
                  value={minStockQty}
                  onChange={(e) => setMinStockQty(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  38. Tồn kho tối đa
                </label>
                <input
                  type="number"
                  value={maxStockQty}
                  onChange={(e) => setMaxStockQty(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div className="col-span-3">
                <label className="block font-bold text-amber-800 mb-1">
                  39. Mức lượng tồn kho cảnh báo (Tự động báo mua hàng)
                </label>
                <input
                  type="number"
                  value={warningStockQty}
                  onChange={(e) => setWarningStockQty(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/40 font-bold text-amber-900"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 6: NHÀ CUNG CẤP (MỤC 40 - 43) ==================== */}
        {showSection('SEC_6') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-indigo-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-indigo-100">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-extrabold">
                6
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-indigo-900">
                  6. Nhà cung cấp (Mục 40 – 43)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Thông tin đối tác cung ứng, mã SKU từ nhà cung cấp, đơn giá nhập chuẩn và thời gian giao hàng (Lead time)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  40. Nhà cung cấp
                </label>
                <input
                  value={supplierOrWorkshop}
                  onChange={(e) => setSupplierOrWorkshop(e.target.value)}
                  placeholder="VD: Tập đoàn Hòa Phát"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  41. Mã hàng từ nhà cung cấp
                </label>
                <input
                  value={supplierItemCode}
                  onChange={(e) => setSupplierItemCode(e.target.value)}
                  placeholder="VD: HPG-HRC-SS400-10"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  42. Giá nhập từ nhà cung cấp (VNĐ)
                </label>
                <input
                  type="number"
                  value={supplierImportPrice}
                  onChange={(e) => setSupplierImportPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  43. Thời gian cung ứng (Ngày)
                </label>
                <input
                  type="number"
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== NHÓM 7: THÔNG TIN SẢN XUẤT (MỤC 44 - 49) ==================== */}
        {showSection('SEC_7') && (
          <div className="sago-white-surface p-5 rounded-2xl border border-rose-200/90 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-rose-100">
              <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center font-extrabold">
                7
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-900">
                  7. Thông tin sản xuất (Mục 44 – 49)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Định mức vật tư (Level data / BOM), quy trình sản xuất, công đoạn gia công, thời gian, tỷ lệ hao hụt và sản phẩm liên quan
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  44. Định mức vật tư / Cấp độ cấu trúc (Level data / BOM)
                </label>
                <input
                  value={bomLevelData}
                  onChange={(e) => setBomLevelData(e.target.value)}
                  placeholder="VD: Cấp 1 (Định mức: 6,15 Kg phôi thép tấm SS400 + 0,15 m³ khí Oxy)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  46. Công đoạn gia công
                </label>
                <input
                  value={machiningStages}
                  onChange={(e) => setMachiningStages(e.target.value)}
                  placeholder="VD: Cắt Laser CNC, Chấn gấp, Hàn, Sơn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">
                  45. Quy trình sản xuất
                </label>
                <input
                  value={productionProcess}
                  onChange={(e) => setProductionProcess(e.target.value)}
                  placeholder="VD: Nesting xếp phôi → Cắt Laser Fiber → Mài bavia → Chấn CNC → Kiểm định QC"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  47. Thời gian sản xuất
                </label>
                <input
                  value={productionTime}
                  onChange={(e) => setProductionTime(e.target.value)}
                  placeholder="VD: 15 phút / chiếc (hoặc 3,5 giờ / cây)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  48. Tỷ lệ hao hụt phôi (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={scrapRatePercent}
                  onChange={(e) => setScrapRatePercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  49. Sản phẩm liên quan
                </label>
                <input
                  value={relatedProducts}
                  onChange={(e) => setRelatedProducts(e.target.value)}
                  placeholder="VD: BM-LASER-250X250, PK-BL-M16X60"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block font-bold text-indigo-700 mb-1">
                  Từ khóa tên gọi thường gặp trên Bản vẽ / Đơn hàng (Giúp AI tự động nhận diện)
                </label>
                <input
                  value={aliasesText}
                  onChange={(e) => setAliasesText(e.target.value)}
                  placeholder="Phân cách bằng dấu phẩy: Thép tấm 10 ly SS400, Tôn tấm đen 10mm..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Thanh nút lưu cố định cuối trang */}
        <div className="sago-white-surface rounded-2xl px-6 py-4 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-slate-500">
            Sau khi lưu, hàng hóa sẽ được đồng bộ tức thì vào bảng <strong>Hàng hóa</strong> và trang <strong>Nhập kho hàng hóa</strong>.
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/products?tab=HANG_HOA"
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
            >
              Hủy / Quay lại
            </Link>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white font-extrabold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>
                {editingProduct
                  ? 'Lưu Cập nhật Hàng hóa (49 Mục)'
                  : 'Lưu Thêm Hàng hóa Mới (49 Mục)'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
