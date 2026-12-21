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
  ProductColorVariant,
  catalogApi,
  notifyCatalogUpdated,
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
  Palette,
  Plus,
  Trash2,
  Sparkles,
} from 'lucide-react';

type SectionFilterId =
  | 'ALL'
  | 'SEC_1'
  | 'SEC_2'
  | 'SEC_3'
  | 'SEC_4'
  | 'SEC_5'
  | 'SEC_6'
  | 'SEC_7'
  | 'SEC_COLOR';

const LABEL_CLS = 'block text-[10.5px] font-bold text-slate-600 mb-0.5 leading-tight truncate';
const INPUT_CLS =
  'w-full h-7.5 px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-900 focus:border-[#0D9488] focus:ring-2 focus:ring-teal-500/15 outline-none transition';
const CARD_CLS = 'bg-white rounded-xl border border-slate-200/90 shadow-2xs p-2.5';
const CARD_HEADER_CLS =
  'flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-100';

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
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // ==================== 1. THÔNG TIN CƠ BẢN (1 - 9) ====================
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [typeName, setTypeName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [description, setDescription] = useState('');
  const [productActiveStatus, setProductActiveStatus] = useState('Đang kinh doanh');

  // ==================== 2. HÌNH ẢNH & TÀI LIỆU (10 - 15) ====================
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [realPhotoUrl, setRealPhotoUrl] = useState('');
  const [crossSectionImageUrl, setCrossSectionImageUrl] = useState('');
  const [technicalDrawingFile, setTechnicalDrawingFile] = useState('');
  const [manualDocumentFile, setManualDocumentFile] = useState('');
  const [cadPdfFile, setCadPdfFile] = useState('');

  // ==================== 3. THÔNG SỐ KỸ THUẬT (16 - 25) ====================
  const [material, setMaterial] = useState('Thép cacbon SS400 (JIS G3101)');
  const [lengthMm, setLengthMm] = useState(6000);
  const [widthMm, setWidthMm] = useState(1500);
  const [heightMm, setHeightMm] = useState(8);
  const [thicknessMm, setThicknessMm] = useState(8);
  const [density, setDensity] = useState(7.85);
  const [weightPerUnitKg, setWeightPerUnitKg] = useState(565.2);
  const [color, setColor] = useState('Tiêu chuẩn');
  const [specText, setSpecText] = useState('6000 × 1500 × 8 mm');
  const [crossSectionSize, setCrossSectionSize] = useState('1500 × 8 mm');
  const [additionalSpecs, setAdditionalSpecs] = useState(
    'Giới hạn chảy ≥ 245 MPa • Dung sai ±0.25mm',
  );

  // ==================== 4. GIÁ & ĐƠN VỊ TÍNH (26 - 33) + 6 GIÁ KHOÁN ====================
  const [primaryUom, setPrimaryUom] = useState('Tấm');
  const [secondaryUom, setSecondaryUom] = useState('Kg');
  const [conversionNote, setConversionNote] = useState('1 Tấm = 565,2 Kg');
  const [costPrice, setCostPrice] = useState(0);
  const [sellPrice, setSellPrice] = useState(0);
  const [wholesalePrice, setWholesalePrice] = useState(0);
  const [vatPercent, setVatPercent] = useState(8);
  const [processingCost, setProcessingCost] = useState(0);

  // 6 mức giá khoán từ cấu trúc Excel
  const [contractProd, setContractProd] = useState(0);
  const [contractFactory, setContractFactory] = useState(0);
  const [contractHod, setContractHod] = useState(0);
  const [contractCfo, setContractCfo] = useState(0);
  const [contractCeo, setContractCeo] = useState(0);
  const [contractSales, setContractSales] = useState(0);

  // ==================== 5. QUẢN LÝ KHO (34 - 39) ====================
  const [warehouseName, setWarehouseName] = useState('Kho Trung tâm SAGO');
  const [storageBin, setStorageBin] = useState('Khu A • Kệ A-01');
  const [stockQty, setStockQty] = useState(0);
  const [minStockQty, setMinStockQty] = useState(10);
  const [maxStockQty, setMaxStockQty] = useState(500);
  const [warningStockQty, setWarningStockQty] = useState(20);

  // ==================== 6. NHÀ CUNG CẤP (40 - 43) ====================
  const [supplierOrWorkshop, setSupplierOrWorkshop] = useState('');
  const [supplierItemCode, setSupplierItemCode] = useState('');
  const [supplierImportPrice, setSupplierImportPrice] = useState(0);
  const [leadTimeDays, setLeadTimeDays] = useState(3);

  // ==================== 7. THÔNG TIN SẢN XUẤT (44 - 49) ====================
  const [bomLevelData, setBomLevelData] = useState('');
  const [productionProcess, setProductionProcess] = useState('');
  const [machiningStages, setMachiningStages] = useState('');
  const [productionTime, setProductionTime] = useState('');
  const [scrapRatePercent, setScrapRatePercent] = useState(3.5);
  const [relatedProducts, setRelatedProducts] = useState('');
  const [aliasesText, setAliasesText] = useState('');

  // ==================== BIẾN THỂ MÀU SẮC (GỘP CÙNG MÃ HÀNG HÓA) ====================
  const [variants, setVariants] = useState<ProductColorVariant[]>([
    {
      id: 'VAR-1',
      colorName: 'Tiêu chuẩn',
      colorCode: 'STD',
      uom: 'Cái',
      costPrice: 0,
      sellPrice: 0,
      stockQty: 0,
      weightKg: 0,
    },
  ]);

  useEffect(() => {
    let alive = true;
    const init = async () => {
      try {
        const [cats, types, brs, grps] = await Promise.all([
          catalogApi.listCategories(),
          catalogApi.listTypes(),
          catalogApi.listBrands(),
          catalogApi.listGroups(),
        ]);
        if (!alive) return;
        setCategories(cats);
        setProductTypes(types);
        setBrands(brs);
        setProductGroups(grps);

        if (editId) {
          try {
            const found = await catalogApi.getProduct(editId);
            if (!alive || !found) return;
            setEditingProduct(found);
            setCode(found.code);
            setName(found.name);
            setTypeName(found.typeName);
            setCategoryName(found.categoryName);
            setGroupName(found.groupName);
            setBrandName(found.brandName);
            setManufacturer(found.manufacturer || found.brandName);
            setDescription(found.description || '');
            setProductActiveStatus(found.productActiveStatus || 'Đang kinh doanh');

            setThumbnailUrl(found.thumbnailUrl || '');
            setRealPhotoUrl(found.realPhotoUrl || '');
            setCrossSectionImageUrl(found.crossSectionImageUrl || '');
            setTechnicalDrawingFile(found.technicalDrawingFile || '');
            setManualDocumentFile(found.manualDocumentFile || '');
            setCadPdfFile(found.cadPdfFile || '');

            setMaterial(found.material || 'Thép cacbon SS400');
            setLengthMm(found.lengthMm);
            setWidthMm(found.widthMm);
            setHeightMm(found.heightMm ?? found.thicknessMm);
            setThicknessMm(found.thicknessMm);
            setDensity(found.density);
            setWeightPerUnitKg(found.weightPerUnitKg);
            setColor(found.color || 'Tiêu chuẩn');
            setSpecText(found.specText);
            setCrossSectionSize(found.crossSectionSize || found.specText);
            setAdditionalSpecs(found.additionalSpecs || '');

            setPrimaryUom(found.primaryUom);
            setSecondaryUom(found.secondaryUom);
            setConversionNote(
              found.conversionNote ||
                `1 ${found.primaryUom} = ${found.weightPerUnitKg} ${found.secondaryUom}`,
            );
            setCostPrice(found.costPrice);
            setSellPrice(found.sellPrice);
            setWholesalePrice(found.wholesalePrice || Math.round(found.sellPrice * 0.96));
            setVatPercent(found.vatPercent ?? 8);
            setProcessingCost(found.processingCost ?? 0);

            setContractProd(found.contractPrices?.production ?? 0);
            setContractFactory(found.contractPrices?.factory ?? 0);
            setContractHod(found.contractPrices?.hod ?? 0);
            setContractCfo(found.contractPrices?.cfo ?? 0);
            setContractCeo(found.contractPrices?.ceo ?? 0);
            setContractSales(found.contractPrices?.sales ?? 0);

            setWarehouseName(found.warehouseName || 'Kho Trung tâm SAGO');
            setStorageBin(found.storageBin || found.warehouseLocation || 'Khu A');
            setStockQty(found.stockQty);
            setMinStockQty(found.minStockQty);
            setMaxStockQty(found.maxStockQty || found.minStockQty * 10);
            setWarningStockQty(found.warningStockQty || Math.round(found.minStockQty * 1.25));

            setSupplierOrWorkshop(found.supplierOrWorkshop);
            setSupplierItemCode(found.supplierItemCode || found.code);
            setSupplierImportPrice(found.supplierImportPrice || found.costPrice);
            setLeadTimeDays(found.leadTimeDays ?? 3);

            setBomLevelData(found.bomLevelData || '');
            setProductionProcess(found.productionProcess || '');
            setMachiningStages(found.machiningStages || '');
            setProductionTime(found.productionTime || '');
            setScrapRatePercent(found.scrapRatePercent ?? 3.5);
            setRelatedProducts(found.relatedProducts || '');
            setAliasesText((found.aiAliases || []).join(', '));

            if (found.colorVariants && found.colorVariants.length > 0) {
              setVariants(found.colorVariants);
            } else {
              setVariants([
                {
                  id: 'VAR-DEFAULT',
                  colorName: found.color || 'Tiêu chuẩn',
                  colorCode: 'STD',
                  uom: found.primaryUom,
                  costPrice: found.costPrice,
                  sellPrice: found.sellPrice,
                  stockQty: found.stockQty,
                  weightKg: found.weightPerUnitKg,
                  imageUrl: found.thumbnailUrl,
                },
              ]);
            }
            return;
          } catch {
            if (alive) setToastMsg(`Không tìm thấy hàng hóa: ${editId}`);
          }
        }

        setCode(`HH-SAGO-${Math.floor(1000 + Math.random() * 8999)}`);
        setCategoryName(cats[0]?.name || '');
        setTypeName(types[0]?.name || '');
        setBrandName(brs[0]?.name || '');
        setGroupName(grps[0]?.name || '');
        setManufacturer(brs[0]?.name || '');
      } catch (err: any) {
        if (alive) setToastMsg(`Lỗi tải phân loại: ${err?.message || 'Thất bại'}`);
      }
    };
    init();
    return () => {
      alive = false;
    };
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
    setCrossSectionSize(`${w} × ${t} mm`);
    if (l > 0 && w > 0 && t > 0 && d > 0) {
      const kg = Number(((l * w * t * d) / 1_000_000).toFixed(2));
      setWeightPerUnitKg(kg);
      setConversionNote(`1 ${pUom} = ${kg.toLocaleString('vi-VN')} ${sUom}`);
    }
  };

  const addColorVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `VAR-${Date.now()}-${prev.length + 1}`,
        colorName: '',
        colorCode: '',
        uom: primaryUom || 'Cái',
        costPrice: Number(costPrice) || 0,
        sellPrice: Number(sellPrice) || 0,
        stockQty: 0,
        weightKg: Number(weightPerUnitKg) || 0,
      },
    ]);
  };

  const updateVariant = (id: string, patch: Partial<ProductColorVariant>) => {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const removeVariant = (id: string) => {
    setVariants((prev) => (prev.length > 1 ? prev.filter((v) => v.id !== id) : prev));
  };

  const totalVariantStock = variants.reduce((sum, v) => sum + (Number(v.stockQty) || 0), 0);
  const effectiveMargin =
    sellPrice > 0 ? Math.round(((sellPrice - costPrice) / sellPrice) * 100) : 0;

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;

    const aliases = aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (aliases.length === 0) aliases.push(name.trim());

    const catObj = categories.find((c) => c.name === categoryName || c.code === categoryName);
    const typObj = productTypes.find((t) => t.name === typeName || t.code === typeName);
    const brObj = brands.find((b) => b.name === brandName || b.code === brandName);
    const grpObj = productGroups.find((g) => g.name === groupName || g.code === groupName);

    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      categoryCode: catObj?.code || editingProduct?.categoryCode || undefined,
      typeCode: typObj?.code || editingProduct?.typeCode || undefined,
      brandCode: brObj?.code || editingProduct?.brandCode || undefined,
      groupCode: grpObj?.code || editingProduct?.groupCode || undefined,
      manufacturer: manufacturer.trim() || brandName,
      description: description.trim(),
      productActiveStatus,

      thumbnailUrl: thumbnailUrl.trim(),
      realPhotoUrl: realPhotoUrl.trim(),
      crossSectionImageUrl: crossSectionImageUrl.trim(),
      technicalDrawingFile: technicalDrawingFile.trim(),
      manualDocumentFile: manualDocumentFile.trim(),
      cadPdfFile: cadPdfFile.trim(),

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

      warehouseName: warehouseName.trim(),
      storageBin: storageBin.trim(),
      stockQty: Number(stockQty) || 0,
      minStockQty: Number(minStockQty) || 0,
      maxStockQty: Number(maxStockQty) || 0,
      warningStockQty: Number(warningStockQty) || 0,

      supplierOrWorkshop: supplierOrWorkshop.trim() || brandName,
      supplierItemCode: supplierItemCode.trim() || code.trim().toUpperCase(),
      supplierImportPrice: Number(supplierImportPrice) || Number(costPrice) || 0,
      leadTimeDays: Number(leadTimeDays) || 1,

      bomLevelData: bomLevelData.trim(),
      productionProcess: productionProcess.trim(),
      machiningStages: machiningStages.trim(),
      productionTime: productionTime.trim(),
      scrapRatePercent: Number(scrapRatePercent) || 0,
      relatedProducts: relatedProducts.trim(),

      colorVariants: variants.filter((v) => v.colorName.trim() !== ''),
      contractPrices: {
        production: Number(contractProd) || 0,
        factory: Number(contractFactory) || 0,
        hod: Number(contractHod) || 0,
        cfo: Number(contractCfo) || 0,
        ceo: Number(contractCeo) || 0,
        sales: Number(contractSales) || 0,
      },
      aiAliases: aliases,
    };

    try {
      if (editingProduct) {
        await catalogApi.updateProduct(editingProduct.id, payload);
        setToastMsg(`Đã cập nhật hàng hóa [${payload.code}] vào PostgreSQL!`);
      } else {
        await catalogApi.createProduct(payload);
        setToastMsg(`Đã thêm mới hàng hóa [${payload.code}] vào PostgreSQL!`);
      }
      notifyCatalogUpdated();
      setTimeout(() => {
        router.push('/products?tab=HANG_HOA');
      }, 450);
    } catch (err: any) {
      setToastMsg(`Lỗi lưu hàng hóa: ${err?.message || 'Thất bại'}`);
    }
  };

  const SECTION_TABS: { id: SectionFilterId; label: string }[] = [
    { id: 'ALL', label: 'Tất cả' },
    { id: 'SEC_1', label: '1. Cơ bản' },
    { id: 'SEC_2', label: '2. Ảnh/TL' },
    { id: 'SEC_3', label: '3. Kỹ thuật' },
    { id: 'SEC_4', label: '4. Giá/Khoán' },
    { id: 'SEC_5', label: '5. Kho' },
    { id: 'SEC_6', label: '6. NCC' },
    { id: 'SEC_7', label: '7. SX' },
    { id: 'SEC_COLOR', label: `Màu (${variants.length})` },
  ];

  const show = (id: SectionFilterId) => sectionFilter === 'ALL' || sectionFilter === id;
  const isSingleView = sectionFilter !== 'ALL';

  return (
    <form
      onSubmit={handleSaveProduct}
      className="px-4 py-2 max-w-[1720px] mx-auto space-y-2.5 pb-6 text-xs"
    >
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

      {/* ==================== THANH TIÊU ĐỀ & LƯU SIÊU GỌN (1 DÒNG DUY NHẤT) ==================== */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/products?tab=HANG_HOA"
            className="h-7.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </Link>

          <div className="w-7.5 h-7.5 rounded-lg bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>

          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h1 className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
              {editingProduct ? `Sửa: ${editingProduct.code}` : 'Thêm Hàng hóa Mới'}
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[10.5px] font-bold whitespace-nowrap">
              49 mục • {variants.length} màu
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-semibold whitespace-nowrap hidden xl:inline-flex">
              Tồn màu: {totalVariantStock.toLocaleString('vi-VN')} • Lãi gộp: {effectiveMargin}%
            </span>
          </div>
        </div>

        {/* Bộ lọc nhanh từng nhóm */}
        <div className="flex items-center gap-1 flex-wrap">
          <div className="inline-flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/70 overflow-x-auto max-w-full">
            {SECTION_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionFilter(t.id)}
                className={`px-2 py-1 rounded-md text-[10.5px] whitespace-nowrap transition cursor-pointer ${
                  sectionFilter === t.id
                    ? 'bg-[#0D9488] text-white font-extrabold shadow-2xs'
                    : 'text-slate-600 font-semibold hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Link
            href="/products?tab=HANG_HOA"
            className="h-7.5 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 font-bold text-slate-700 inline-flex items-center"
          >
            Hủy
          </Link>
          <button
            type="submit"
            className="h-7.5 px-3.5 rounded-lg bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{editingProduct ? 'Lưu cập nhật' : 'Lưu hàng hóa'}</span>
          </button>
        </div>
      </div>

      {/* ==================== BENTO GRID 2 CỘT TỐI ƯU KHÔNG GIAN (8 / 4) ==================== */}
      <div className={isSingleView ? 'space-y-2.5' : 'grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-start'}>
        {/* -------------------- CỘT TRÁI (8 CỘT) -------------------- */}
        <div className={isSingleView ? 'space-y-2.5' : 'xl:col-span-8 space-y-2.5 min-w-0'}>
          {/* 1. THÔNG TIN CƠ BẢN (MỤC 1 - 9) */}
          {show('SEC_1') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-teal-700" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    1. Thông tin cơ bản (1–9)
                  </h2>
                </div>
                <span className="text-[10.5px] font-semibold text-teal-700">
                  Mã trùng = cùng 1 hàng hóa, tách màu bên dưới
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className={LABEL_CLS}>1. Mã hàng hóa *</label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="VD: A010107-01"
                    className={`${INPUT_CLS} font-mono font-bold text-teal-800`}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>2. Tên hàng hóa *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nhập tên đầy đủ của hàng hóa..."
                    className={`${INPUT_CLS} font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>9. Trạng thái hàng hóa</label>
                  <select
                    value={productActiveStatus}
                    onChange={(e) => setProductActiveStatus(e.target.value)}
                    className={`${INPUT_CLS} font-bold text-teal-800`}
                  >
                    <option value="Đang kinh doanh">Đang kinh doanh</option>
                    <option value="Hàng đặt sản xuất theo bản vẽ">Đặt sản xuất</option>
                    <option value="Tạm ngừng nhập mới">Tạm ngừng nhập</option>
                    <option value="Ngừng kinh doanh">Ngừng kinh doanh</option>
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLS}>3. Loại hàng hóa *</label>
                  <select
                    value={typeName}
                    onChange={(e) => setTypeName(e.target.value)}
                    className={`${INPUT_CLS} font-semibold`}
                  >
                    {productTypes.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>4. Danh mục hàng hóa *</label>
                  <select
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className={`${INPUT_CLS} font-semibold`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>5. Nhóm hàng hóa *</label>
                  <select
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className={`${INPUT_CLS} font-semibold`}
                  >
                    {productGroups.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>6. Thương hiệu *</label>
                  <select
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className={`${INPUT_CLS} font-semibold`}
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className={LABEL_CLS}>7. Nhà sản xuất</label>
                  <input
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="VD: Hòa Phát / Kinlong / Cmech..."
                    className={INPUT_CLS}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>8. Mô tả hàng hóa</label>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Đặc tính, ứng dụng, tiêu chuẩn nghiệm thu..."
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 3. THÔNG SỐ KỸ THUẬT (MỤC 16 - 25) */}
          {show('SEC_3') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-700" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    3. Thông số kỹ thuật (16–25)
                  </h2>
                </div>
                <span className="text-[10.5px] text-indigo-700 font-semibold">
                  Tự tính Trọng lượng (Kg) khi đổi Dài / Rộng / Dày / Tỷ trọng
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <div className="col-span-2">
                  <label className={LABEL_CLS}>16. Chất liệu</label>
                  <input
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder="SS400 / SUS304 / Nhôm 6063..."
                    className={`${INPUT_CLS} font-semibold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Tỷ trọng (g/cm³)</label>
                  <select
                    value={density}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setDensity(v);
                      recalcWeightAndSpec(lengthMm, widthMm, heightMm, thicknessMm, v);
                    }}
                    className={`${INPUT_CLS} font-semibold`}
                  >
                    <option value={7.85}>7.85 (Thép)</option>
                    <option value={7.93}>7.93 (Inox)</option>
                    <option value={2.7}>2.70 (Nhôm)</option>
                    <option value={1.4}>1.40 (Sơn/HC)</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>22. Màu sắc chính</label>
                  <input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Bạc / Đen..."
                    className={INPUT_CLS}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>23. Quy cách sản phẩm</label>
                  <input
                    value={specText}
                    onChange={(e) => setSpecText(e.target.value)}
                    placeholder="6000 × 1500 × 10 mm"
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>

                <div>
                  <label className={LABEL_CLS}>17. Chiều dài (mm)</label>
                  <input
                    type="number"
                    value={lengthMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLengthMm(v);
                      recalcWeightAndSpec(v, widthMm, heightMm, thicknessMm, density);
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>18. Rộng (mm)</label>
                  <input
                    type="number"
                    value={widthMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setWidthMm(v);
                      recalcWeightAndSpec(lengthMm, v, heightMm, thicknessMm, density);
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>19. Chiều cao (mm)</label>
                  <input
                    type="number"
                    value={heightMm}
                    onChange={(e) => setHeightMm(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>20. Độ dày (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={thicknessMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setThicknessMm(v);
                      recalcWeightAndSpec(lengthMm, widthMm, heightMm, v, density);
                    }}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-extrabold text-teal-800 mb-0.5 leading-tight whitespace-nowrap">
                    21. Trọng lượng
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
                    className="w-full h-7.5 px-2 rounded-lg border border-teal-400 bg-teal-50/60 text-[11.5px] font-mono font-extrabold text-teal-900 outline-none"
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>24. Mặt cắt</label>
                  <input
                    value={crossSectionSize}
                    onChange={(e) => setCrossSectionSize(e.target.value)}
                    placeholder="H350×175..."
                    className={INPUT_CLS}
                  />
                </div>

                <div className="col-span-full">
                  <label className={LABEL_CLS}>25. Thông số kỹ thuật bổ sung</label>
                  <input
                    value={additionalSpecs}
                    onChange={(e) => setAdditionalSpecs(e.target.value)}
                    placeholder="VD: Đục 4 lỗ Φ22, Cấp bền 8.8, Siêu âm mối hàn AWS D1.1..."
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 4. GIÁ, ĐƠN VỊ TÍNH (26 - 33) & 6 MỨC GIÁ KHOÁN EXCEL */}
          {show('SEC_4') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    4. Giá, Đơn vị tính (26–33) &amp; 6 Mức giá khoán
                  </h2>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  Biên lãi gộp: {effectiveMargin}%
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <div>
                  <label className={LABEL_CLS}>26. ĐVT chính</label>
                  <input
                    value={primaryUom}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPrimaryUom(v);
                      setConversionNote(
                        `1 ${v} = ${weightPerUnitKg.toLocaleString('vi-VN')} ${secondaryUom}`,
                      );
                    }}
                    className={`${INPUT_CLS} font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>27. ĐVT phụ</label>
                  <input
                    value={secondaryUom}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSecondaryUom(v);
                      setConversionNote(
                        `1 ${primaryUom} = ${weightPerUnitKg.toLocaleString('vi-VN')} ${v}`,
                      );
                    }}
                    className={`${INPUT_CLS} font-bold`}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>28. Quy đổi đơn vị</label>
                  <input
                    value={conversionNote}
                    onChange={(e) => setConversionNote(e.target.value)}
                    className={`${INPUT_CLS} bg-amber-50/50 border-amber-300 font-bold text-amber-900`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>32. VAT (%)</label>
                  <input
                    type="number"
                    value={vatPercent}
                    onChange={(e) => setVatPercent(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>33. Chi phí gia công</label>
                  <input
                    type="number"
                    value={processingCost}
                    onChange={(e) => setProcessingCost(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>

                <div className="col-span-2">
                  <label className={LABEL_CLS}>29. Giá nhập (VNĐ)</label>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10.5px] font-extrabold text-teal-800 mb-0.5 leading-tight truncate">
                    30. Giá bán (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(Number(e.target.value))}
                    className="w-full h-7.5 px-2 rounded-lg border border-teal-400 bg-teal-50/50 text-[11.5px] font-mono font-extrabold text-teal-900 outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>31. Giá sỉ / Đại lý (VNĐ)</label>
                  <input
                    type="number"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
              </div>

              {/* Dải 6 mức giá khoán theo đúng cấu trúc Excel */}
              <div className="mt-2 pt-2 border-t border-dashed border-slate-200 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                <div>
                  <label className={LABEL_CLS}>Khoán SX (đ)</label>
                  <input
                    type="number"
                    value={contractProd}
                    onChange={(e) => setContractProd(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Khoán Nhà máy</label>
                  <input
                    type="number"
                    value={contractFactory}
                    onChange={(e) => setContractFactory(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Khoán HOD</label>
                  <input
                    type="number"
                    value={contractHod}
                    onChange={(e) => setContractHod(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Khoán CFO</label>
                  <input
                    type="number"
                    value={contractCfo}
                    onChange={(e) => setContractCfo(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Khoán CEO</label>
                  <input
                    type="number"
                    value={contractCeo}
                    onChange={(e) => setContractCeo(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Khoán KD</label>
                  <input
                    type="number"
                    value={contractSales}
                    onChange={(e) => setContractSales(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BẢNG BIẾN THỂ MÀU SẮC (GỘP CÙNG 1 MÃ HÀNG HÓA, KHÁC MÀU / GIÁ / TỒN) */}
          {show('SEC_COLOR') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-violet-700" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    Biến thể Màu sắc cùng Mã hàng ({variants.length} màu • Tổng tồn:{' '}
                    {totalVariantStock.toLocaleString('vi-VN')})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addColorVariant}
                  className="h-6.5 px-2.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm màu</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th style={{ padding: '5px 6px' }}>Tên màu sắc</th>
                      <th style={{ padding: '5px 6px' }} className="w-24">Mã màu</th>
                      <th style={{ padding: '5px 6px' }} className="w-16">ĐVT</th>
                      <th style={{ padding: '5px 6px' }} className="w-28">Giá nhập (đ)</th>
                      <th style={{ padding: '5px 6px' }} className="w-28">Giá bán (đ)</th>
                      <th style={{ padding: '5px 6px' }} className="w-24">Tồn kho</th>
                      <th style={{ padding: '5px 6px' }} className="w-20">KL (Kg)</th>
                      <th style={{ padding: '5px 4px' }} className="w-8 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {variants.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            value={v.colorName}
                            onChange={(e) => updateVariant(v.id, { colorName: e.target.value })}
                            placeholder="VD: Màu đen mờ..."
                            className="w-full h-7 px-2 rounded border border-slate-200 bg-white font-semibold"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            value={v.colorCode}
                            onChange={(e) => updateVariant(v.id, { colorCode: e.target.value })}
                            placeholder="RAL 9005"
                            className="w-full h-7 px-2 rounded border border-slate-200 bg-white font-mono"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            value={v.uom}
                            onChange={(e) => updateVariant(v.id, { uom: e.target.value })}
                            className="w-full h-7 px-1.5 rounded border border-slate-200 bg-white"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            type="number"
                            value={v.costPrice}
                            onChange={(e) =>
                              updateVariant(v.id, { costPrice: Number(e.target.value) })
                            }
                            className="w-full h-7 px-2 rounded border border-slate-200 bg-white font-mono"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            type="number"
                            value={v.sellPrice}
                            onChange={(e) =>
                              updateVariant(v.id, { sellPrice: Number(e.target.value) })
                            }
                            className="w-full h-7 px-2 rounded border border-teal-300 bg-teal-50/40 font-mono font-bold text-teal-900"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            type="number"
                            value={v.stockQty}
                            onChange={(e) =>
                              updateVariant(v.id, { stockQty: Number(e.target.value) })
                            }
                            className="w-full h-7 px-2 rounded border border-slate-200 bg-white font-mono font-bold"
                          />
                        </td>
                        <td style={{ padding: '4px 4px' }}>
                          <input
                            type="number"
                            step="0.01"
                            value={v.weightKg}
                            onChange={(e) =>
                              updateVariant(v.id, { weightKg: Number(e.target.value) })
                            }
                            className="w-full h-7 px-1.5 rounded border border-slate-200 bg-white font-mono"
                          />
                        </td>
                        <td style={{ padding: '4px 2px' }} className="text-center">
                          <button
                            type="button"
                            onClick={() => removeVariant(v.id)}
                            disabled={variants.length <= 1}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                            title="Xóa màu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* -------------------- CỘT PHẢI (4 CỘT) -------------------- */}
        <div className={isSingleView ? 'space-y-2.5' : 'xl:col-span-4 space-y-2.5 min-w-0'}>
          {/* 2. HÌNH ẢNH & TÀI LIỆU (MỤC 10 - 15) */}
          {show('SEC_2') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    2. Hình ảnh &amp; Tài liệu (10–15)
                  </h2>
                </div>
              </div>

              {/* 3 ô ảnh nhỏ gọn */}
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                {[
                  { label: '10. Ảnh đại diện', val: thumbnailUrl, set: setThumbnailUrl },
                  { label: '11. Ảnh thực tế', val: realPhotoUrl, set: setRealPhotoUrl },
                  { label: '12. Ảnh mặt cắt', val: crossSectionImageUrl, set: setCrossSectionImageUrl },
                ].map((slot) => (
                  <label
                    key={slot.label}
                    className="p-1.5 rounded-lg border border-dashed border-blue-200 bg-blue-50/35 hover:bg-blue-50 cursor-pointer flex flex-col items-center justify-center text-center gap-1 min-h-[62px] transition"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-[9.5px] font-bold text-slate-700 leading-tight">
                      {slot.label}
                    </span>
                    <span className="text-[9px] text-blue-700 font-mono truncate max-w-full">
                      {slot.val ? slot.val : 'Chọn ảnh'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) slot.set(f.name);
                      }}
                    />
                  </label>
                ))}
              </div>

              {/* 3 dòng tài liệu đính kèm */}
              <div className="space-y-1.5">
                {[
                  { label: '13. Bản vẽ kỹ thuật', val: technicalDrawingFile, set: setTechnicalDrawingFile, ph: 'BV-ChiTiet.pdf' },
                  { label: '14. Tài liệu hướng dẫn', val: manualDocumentFile, set: setManualDocumentFile, ph: 'HD-LapDat.pdf' },
                  { label: '15. Tệp CAD/PDF', val: cadPdfFile, set: setCadPdfFile, ph: 'BanVe.dwg / .dxf' },
                ].map((doc) => (
                  <div key={doc.label} className="flex items-center gap-1.5">
                    <div className="flex-1 min-w-0">
                      <label className={LABEL_CLS}>{doc.label}</label>
                      <input
                        value={doc.val}
                        onChange={(e) => doc.set(e.target.value)}
                        placeholder={doc.ph}
                        className={INPUT_CLS}
                      />
                    </div>
                    <label className="mt-3.5 h-7.5 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-[10.5px] cursor-pointer inline-flex items-center gap-1 shrink-0">
                      <FileText className="w-3 h-3" />
                      <span>Tải</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) doc.set(f.name);
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. QUẢN LÝ KHO (MỤC 34 - 39) */}
          {show('SEC_5') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-emerald-700" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    5. Quản lý kho (34–39)
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className={LABEL_CLS}>34. Kho lưu trữ</label>
                  <input
                    value={warehouseName}
                    onChange={(e) => setWarehouseName(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>35. Vị trí (Kệ / Ô)</label>
                  <input
                    value={storageBin}
                    onChange={(e) => setStorageBin(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <div>
                  <label className="block text-[10px] font-extrabold text-emerald-800 mb-0.5 truncate">
                    36. Tồn kho
                  </label>
                  <input
                    type="number"
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className="w-full h-7.5 px-1.5 rounded-lg border border-emerald-400 bg-emerald-50/50 text-[11.5px] font-mono font-extrabold text-emerald-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                    37. Min
                  </label>
                  <input
                    type="number"
                    value={minStockQty}
                    onChange={(e) => setMinStockQty(Number(e.target.value))}
                    className={`${INPUT_CLS} px-1.5 font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                    38. Max
                  </label>
                  <input
                    type="number"
                    value={maxStockQty}
                    onChange={(e) => setMaxStockQty(Number(e.target.value))}
                    className={`${INPUT_CLS} px-1.5 font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-amber-800 mb-0.5 truncate">
                    39. Cảnh báo
                  </label>
                  <input
                    type="number"
                    value={warningStockQty}
                    onChange={(e) => setWarningStockQty(Number(e.target.value))}
                    className="w-full h-7.5 px-1.5 rounded-lg border border-amber-300 bg-amber-50/50 text-[11.5px] font-mono font-bold text-amber-900 outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 6. NHÀ CUNG CẤP (MỤC 40 - 43) */}
          {show('SEC_6') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-sky-700" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    6. Nhà cung cấp (40–43)
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={LABEL_CLS}>40. Nhà cung cấp</label>
                  <input
                    value={supplierOrWorkshop}
                    onChange={(e) => setSupplierOrWorkshop(e.target.value)}
                    placeholder="Tên NCC..."
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>41. Mã hàng NCC</label>
                  <input
                    value={supplierItemCode}
                    onChange={(e) => setSupplierItemCode(e.target.value)}
                    placeholder="SKU NCC..."
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>42. Giá nhập NCC (đ)</label>
                  <input
                    type="number"
                    value={supplierImportPrice}
                    onChange={(e) => setSupplierImportPrice(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>43. TG cung ứng (ngày)</label>
                  <input
                    type="number"
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 7. THÔNG TIN SẢN XUẤT (MỤC 44 - 49) */}
          {show('SEC_7') && (
            <section className={CARD_CLS}>
              <div className={CARD_HEADER_CLS}>
                <div className="flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-rose-600" />
                  <h2 className="text-[11.5px] font-extrabold uppercase tracking-wide text-slate-900">
                    7. Thông tin sản xuất (44–49)
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className={LABEL_CLS}>44. Định mức vật tư (Level data / BOM)</label>
                  <input
                    value={bomLevelData}
                    onChange={(e) => setBomLevelData(e.target.value)}
                    placeholder="VD: Cấp 1 (phôi + vật tư phụ)"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="col-span-2">
                  <label className={LABEL_CLS}>45. Quy trình sản xuất</label>
                  <input
                    value={productionProcess}
                    onChange={(e) => setProductionProcess(e.target.value)}
                    placeholder="Nesting → Cắt Laser → Chấn → QC"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>46. Công đoạn gia công</label>
                  <input
                    value={machiningStages}
                    onChange={(e) => setMachiningStages(e.target.value)}
                    placeholder="Cắt, Đột, Chấn..."
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>47. Thời gian SX</label>
                  <input
                    value={productionTime}
                    onChange={(e) => setProductionTime(e.target.value)}
                    placeholder="15 phút / sp"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>48. Tỷ lệ hao hụt (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={scrapRatePercent}
                    onChange={(e) => setScrapRatePercent(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono font-bold`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>49. Sản phẩm liên quan</label>
                  <input
                    value={relatedProducts}
                    onChange={(e) => setRelatedProducts(e.target.value)}
                    placeholder="Mã SP liên quan..."
                    className={INPUT_CLS}
                  />
                </div>
                <div className="col-span-2">
                  <label className="flex items-center gap-1 text-[10.5px] font-bold text-indigo-700 mb-0.5 leading-tight">
                    <Sparkles className="w-3 h-3" />
                    <span>Từ khóa giúp AI nhận diện trên Bản vẽ / PO</span>
                  </label>
                  <input
                    value={aliasesText}
                    onChange={(e) => setAliasesText(e.target.value)}
                    placeholder="Cách nhau bằng dấu phẩy..."
                    className={`${INPUT_CLS} border-indigo-200 bg-indigo-50/30`}
                  />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </form>
  );
}
