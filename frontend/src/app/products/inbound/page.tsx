'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CategoryRecord,
  ProductTypeRecord,
  BrandRecord,
  ProductGroupRecord,
  ProductItem,
  InboundReceipt,
  InboundReceiptLine,
  loadProductStore,
  createInboundReceiptInStore,
  updateInboundReceiptInStore,
  deleteInboundReceiptFromStore,
} from '@/lib/productStore';
import {
  ArrowDownToLine,
  Package,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  Scale,
  X,
  Search,
  Layers,
  Sparkles,
  FileText,
  ArrowLeft,
} from 'lucide-react';

export default function ProductsInboundReceiptPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeRecord[]>([]);
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [receipts, setReceipts] = useState<InboundReceipt[]>([]);

  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal Tạo / Sửa Phiếu nhập kho
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [receiptCode, setReceiptCode] = useState('');
  const [warehouseName, setWarehouseName] = useState('Kho Trung tâm Bình Dương (VSIP 1)');
  const [supplierName, setSupplierName] = useState('Tập đoàn Hòa Phát');
  const [receiverName, setReceiverName] = useState('Đặng Quốc Khánh');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<InboundReceiptLine[]>([]);

  const syncFromStore = () => {
    const data = loadProductStore();
    setCategories(data.categories);
    setProductTypes(data.productTypes);
    setBrands(data.brands);
    setProductGroups(data.productGroups);
    setProducts(data.products);
    setReceipts(data.inboundReceipts);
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
    setTimeout(() => setToastMsg(null), 4500);
  };

  const createDefaultExistingLine = (allProds: ProductItem[]): InboundReceiptLine => {
    const first = allProds[0];
    return {
      lineId: `LINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      mode: 'EXISTING',
      productId: first?.id || '',
      productCode: first?.code || 'TP-SS400-T10',
      productName: first?.name || 'Thép tấm cán nóng SS400',
      categoryName: first?.categoryName || categories[0]?.name || 'Kim loại Tấm & Cuộn',
      typeName: first?.typeName || productTypes[0]?.name || 'Nguyên vật liệu chính',
      brandName: first?.brandName || brands[0]?.name || 'Tập đoàn Hòa Phát',
      groupName: first?.groupName || productGroups[0]?.name || 'Thép tấm cán nóng SS400',
      lengthMm: first?.lengthMm || 6000,
      widthMm: first?.widthMm || 1500,
      thicknessMm: first?.thicknessMm || 10,
      density: first?.density || 7.85,
      primaryUom: first?.primaryUom || 'Tấm',
      secondaryUom: first?.secondaryUom || 'Kg',
      weightPerUnitKg: first?.weightPerUnitKg || 706.5,
      qty: 10,
      costPrice: first?.costPrice || 13800000,
      sellPrice: first?.sellPrice || 15200000,
      minStockQty: first?.minStockQty || 15,
      warehouseLocation: first?.warehouseLocation || 'Kho Bình Dương • Kệ A-02',
      aiAliases: first?.aiAliases || ['Thép tấm 10 ly'],
    };
  };

  const createDefaultNewLine = (): InboundReceiptLine => {
    return {
      lineId: `LINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      mode: 'NEW',
      productId: '',
      productCode: `HH-MOI-${Math.floor(100 + Math.random() * 900)}`,
      productName: '',
      categoryName: categories[0]?.name || 'Kim loại Tấm & Cuộn',
      typeName: productTypes[0]?.name || 'Nguyên vật liệu chính',
      brandName: brands[0]?.name || 'Tập đoàn Hòa Phát',
      groupName: productGroups[0]?.name || 'Thép tấm cán nóng SS400',
      lengthMm: 2000,
      widthMm: 1000,
      thicknessMm: 10,
      density: 7.85,
      primaryUom: 'Tấm',
      secondaryUom: 'Kg',
      weightPerUnitKg: Number(((2000 * 1000 * 10 * 7.85) / 1000000).toFixed(2)),
      qty: 25,
      costPrice: 3200000,
      sellPrice: 3850000,
      minStockQty: 10,
      warehouseLocation: 'Kho Bình Dương • Kệ A-05',
      aiAliases: [],
    };
  };

  const openCreateReceiptModal = () => {
    setEditingReceiptId(null);
    setReceiptCode(`PNK-2026-00${receipts.length + 1}`);
    setWarehouseName('Kho Trung tâm Bình Dương (VSIP 1)');
    setSupplierName(brands[0]?.name || 'Tập đoàn Hòa Phát');
    setReceiverName('Đặng Quốc Khánh');
    setNote('Nhập kho hàng hóa bổ sung');
    setLines([createDefaultExistingLine(products)]);
    setIsModalOpen(true);
  };

  const openEditReceiptModal = (receipt: InboundReceipt) => {
    setEditingReceiptId(receipt.id);
    setReceiptCode(receipt.receiptCode);
    setWarehouseName(receipt.warehouseName);
    setSupplierName(receipt.supplierName);
    setReceiverName(receipt.receiverName);
    setNote(receipt.note);
    setLines(receipt.lines.map((l) => ({ ...l })));
    setIsModalOpen(true);
  };

  const updateLine = (lineId: string, patch: Partial<InboundReceiptLine>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.lineId !== lineId) return l;
        const merged = { ...l, ...patch };
        // Nếu người dùng đổi kích thước/tỷ trọng của hàng hóa mới, tự động tính lại số Kg
        if (
          patch.lengthMm !== undefined ||
          patch.widthMm !== undefined ||
          patch.thicknessMm !== undefined ||
          patch.density !== undefined
        ) {
          merged.weightPerUnitKg = Number(
            (
              (merged.lengthMm * merged.widthMm * merged.thicknessMm * merged.density) /
              1000000
            ).toFixed(2),
          );
        }
        return merged;
      }),
    );
  };

  const handleSelectExistingProductOnLine = (lineId: string, prodId: string) => {
    const found = products.find((p) => p.id === prodId);
    if (!found) return;
    updateLine(lineId, {
      mode: 'EXISTING',
      productId: found.id,
      productCode: found.code,
      productName: found.name,
      categoryName: found.categoryName,
      typeName: found.typeName,
      brandName: found.brandName,
      groupName: found.groupName,
      lengthMm: found.lengthMm,
      widthMm: found.widthMm,
      thicknessMm: found.thicknessMm,
      density: found.density,
      primaryUom: found.primaryUom,
      secondaryUom: found.secondaryUom,
      weightPerUnitKg: found.weightPerUnitKg,
      costPrice: found.costPrice,
      sellPrice: found.sellPrice,
      minStockQty: found.minStockQty,
      warehouseLocation: found.warehouseLocation,
      aiAliases: found.aiAliases,
    });
  };

  const handleRemoveLine = (lineId: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.lineId !== lineId));
  };

  const handleSaveReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const payload = {
      receiptCode: receiptCode.trim().toUpperCase(),
      createdAt: nowStr,
      warehouseName,
      supplierName,
      receiverName,
      note,
      lines,
    };

    if (editingReceiptId) {
      const res = updateInboundReceiptInStore(editingReceiptId, payload);
      showToast(res.summary);
    } else {
      const res = createInboundReceiptInStore(payload);
      showToast(res.summary);
    }
    syncFromStore();
    setIsModalOpen(false);
  };

  const handleDeleteReceipt = (receipt: InboundReceipt) => {
    const res = deleteInboundReceiptFromStore(receipt.id);
    syncFromStore();
    showToast(res.summary);
  };

  const filteredReceipts = receipts.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.receiptCode.toLowerCase().includes(q) ||
      r.supplierName.toLowerCase().includes(q) ||
      r.lines.some(
        (l) =>
          l.productCode.toLowerCase().includes(q) || l.productName.toLowerCase().includes(q),
      )
    );
  });

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 max-w-xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/products"
            className="w-10 h-10 rounded-xl bg-white border border-teal-200 flex items-center justify-center text-slate-700 hover:bg-teal-50"
            title="Quay lại Quản lý hàng hóa"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F766E] text-white flex items-center justify-center shadow-md">
            <ArrowDownToLine className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">
                Nhập kho Hàng hóa (Cộng tồn Hàng có sẵn • Thêm Hàng hóa mới • Đồng bộ Sửa/Xóa)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
                Liên kết trực tiếp với Tab Hàng hóa
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hàng có sẵn sẽ được cộng tồn; hàng mới sẽ được tự động thêm vào trang Quản lý hàng hóa; khi sửa phiếu sẽ cộng/trừ chênh lệch; khi xóa phiếu sẽ trừ hoàn tác hoặc xóa hẳn hàng mới của phiếu đó
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/products"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5"
          >
            <Package className="w-4 h-4 text-teal-700" />
            <span>Xem Bảng Hàng hóa ({products.length} mã)</span>
          </Link>

          <button
            type="button"
            onClick={openCreateReceiptModal}
            className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Lập Phiếu Nhập kho Mới</span>
          </button>
        </div>
      </div>

      {/* 2. THẺ TÓM TẮT QUY TẮC ĐỒNG BỘ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="sago-card rounded-2xl p-4 border-l-4 border-l-teal-600">
          <div className="font-extrabold text-slate-900 text-sm">
            1. Nhập Hàng có sẵn hoặc Hàng mới
          </div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Nếu chọn <strong>Hàng hóa có sẵn</strong>, số lượng nhập sẽ cộng trực tiếp vào tồn kho. Nếu chọn <strong>Hàng hóa mới</strong>, hệ thống tự động tạo mặt hàng mới bên Tab Hàng hóa.
          </p>
        </div>

        <div className="sago-card rounded-2xl p-4 border-l-4 border-l-blue-600">
          <div className="font-extrabold text-slate-900 text-sm">
            2. Chỉnh sửa Phiếu → Cộng / Trừ Chênh lệch
          </div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Khi sửa số lượng trên phiếu nhập đã lưu, hệ thống tự tính <strong>Chênh lệch = Số lượng mới − Số lượng cũ</strong> để cộng thêm hoặc trừ bớt tồn kho tương ứng.
          </p>
        </div>

        <div className="sago-card rounded-2xl p-4 border-l-4 border-l-rose-600">
          <div className="font-extrabold text-slate-900 text-sm">
            3. Xóa Phiếu → Thu hồi tồn &amp; Xóa Hàng mới
          </div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Khi xóa một phiếu nhập kho, toàn bộ số lượng đã cộng vào hàng có sẵn sẽ bị trừ ngược lại, và <strong>các mặt hàng mới do phiếu đó tạo ra sẽ bị xóa luôn</strong> khỏi trang Hàng hóa.
          </p>
        </div>
      </div>

      {/* 3. DANH SÁCH CÁC PHIẾU NHẬP KHO */}
      <div className="sago-white-surface rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Danh sách Phiếu Nhập kho Hàng hóa ({filteredReceipts.length} phiếu)
            </h2>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã phiếu, nhà cung cấp, mã hàng..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {filteredReceipts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Chưa có phiếu nhập kho nào. Hãy bấm <strong>&ldquo;Lập Phiếu Nhập kho Mới&rdquo;</strong> ở góc phải phía trên.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReceipts.map((rcp) => {
              const totalValue = rcp.lines.reduce((s, l) => s + l.qty * l.costPrice, 0);
              const totalKg = rcp.lines.reduce((s, l) => s + l.qty * l.weightPerUnitKg, 0);

              return (
                <div
                  key={rcp.id}
                  className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs"
                >
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono font-extrabold text-teal-800 text-sm px-2.5 py-0.5 rounded-lg bg-teal-100 border border-teal-200">
                        {rcp.receiptCode}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        Kho nhập: {rcp.warehouseName}
                      </span>
                      <span className="text-xs text-slate-500">
                        • Nhà cung cấp: <strong>{rcp.supplierName}</strong>
                      </span>
                      <span className="text-xs text-slate-500">
                        • Thời gian: {rcp.createdAt}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditReceiptModal(rcp)}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa Phiếu (Cộng/Trừ chênh lệch)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReceipt(rcp)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa Phiếu nhập</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    {rcp.note && (
                      <div className="text-xs text-slate-600">
                        Ghi chú phiếu: <span className="font-semibold text-slate-800">{rcp.note}</span>
                      </div>
                    )}

                    <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold">
                          <tr>
                            <th className="p-3 whitespace-nowrap">Mã hàng hóa</th>
                            <th className="p-3">Tên hàng hóa</th>
                            <th className="p-3 whitespace-nowrap">Danh mục</th>
                            <th className="p-3 whitespace-nowrap">Loại hàng hóa</th>
                            <th className="p-3 whitespace-nowrap">Thương hiệu</th>
                            <th className="p-3 whitespace-nowrap">Nhóm hàng hóa</th>
                            <th className="p-3 whitespace-nowrap">Loại tác động</th>
                            <th className="p-3 text-right whitespace-nowrap">Số lượng Nhập</th>
                            <th className="p-3 text-right whitespace-nowrap">Tổng Trọng lượng</th>
                            <th className="p-3 text-right whitespace-nowrap">Đơn giá vốn / Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rcp.lines.map((line) => (
                            <tr key={line.lineId} className="hover:bg-slate-50/60">
                              <td className="p-3 font-mono font-extrabold text-teal-700 whitespace-nowrap">
                                {line.productCode}
                              </td>
                              <td className="p-3 font-bold text-slate-900 min-w-[200px]">
                                {line.productName}
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px]">
                                  {line.categoryName}
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px]">
                                  {line.typeName}
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px]">
                                  {line.brandName}
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                                  {line.groupName}
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                {line.mode === 'NEW' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200 whitespace-nowrap">
                                    <Sparkles className="w-3 h-3" />
                                    <span>Hàng hóa mới</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                                    <Layers className="w-3 h-3" />
                                    <span>Hàng có sẵn</span>
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                                +{line.qty.toLocaleString('vi-VN')} {line.primaryUom}
                              </td>
                              <td className="p-3 text-right font-bold text-slate-700 whitespace-nowrap">
                                {(line.qty * line.weightPerUnitKg).toLocaleString('vi-VN')}{' '}
                                {line.secondaryUom}
                              </td>
                              <td className="p-3 text-right whitespace-nowrap">
                                <div className="font-extrabold text-slate-900">
                                  {(line.qty * line.costPrice).toLocaleString('vi-VN')} ₫
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Đơn giá: {line.costPrice.toLocaleString('vi-VN')} ₫ /{' '}
                                  {line.primaryUom}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-6 pt-1 text-xs">
                      <div className="text-slate-600">
                        Tổng khối lượng phiếu:{' '}
                        <strong className="text-slate-900">
                          {totalKg.toLocaleString('vi-VN')} Kg
                        </strong>
                      </div>
                      <div className="text-slate-600">
                        Tổng giá trị nhập kho:{' '}
                        <strong className="text-teal-800 text-sm">
                          {totalValue.toLocaleString('vi-VN')} ₫
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. MODAL LẬP / CHỈNH SỬA PHIẾU NHẬP KHO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingReceiptId
                    ? `Chỉnh sửa Phiếu Nhập kho: ${receiptCode} (Tự động cập nhật Cộng/Trừ chênh lệch)`
                    : 'Lập Phiếu Nhập kho Hàng hóa Mới'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReceipt} className="space-y-5 text-xs">
              {/* Thông tin chung của phiếu nhập */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã Phiếu nhập *</label>
                  <input
                    required
                    value={receiptCode}
                    onChange={(e) => setReceiptCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kho nhận hàng *</label>
                  <input
                    required
                    value={warehouseName}
                    onChange={(e) => setWarehouseName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nhà cung cấp / Nguồn nhập</label>
                  <input
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ghi chú phiếu nhập</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              {/* Danh sách các dòng hàng hóa trong phiếu */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-slate-900 text-sm">
                    Danh sách Hàng hóa trong Phiếu nhập ({lines.length} dòng)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLines((prev) => [...prev, createDefaultExistingLine(products)])
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>+ Thêm dòng Hàng có sẵn</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLines((prev) => [...prev, createDefaultNewLine()])}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>+ Khai báo Hàng hóa Mới</span>
                    </button>
                  </div>
                </div>

                {lines.map((line, idx) => (
                  <div
                    key={line.lineId}
                    className={`p-4 rounded-2xl border space-y-3 ${
                      line.mode === 'NEW'
                        ? 'bg-blue-50/40 border-blue-200'
                        : 'bg-emerald-50/30 border-emerald-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">
                          Dòng #{idx + 1}:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectExistingProductOnLine(
                              line.lineId,
                              products[0]?.id || '',
                            )
                          }
                          className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                            line.mode === 'EXISTING'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-slate-600 border border-slate-200'
                          }`}
                        >
                          Chọn Hàng hóa có sẵn (Cộng tồn)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateLine(line.lineId, {
                              mode: 'NEW',
                              productId: '',
                              productCode: `HH-MOI-${Math.floor(100 + Math.random() * 900)}`,
                              productName: '',
                            })
                          }
                          className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                            line.mode === 'NEW'
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-slate-600 border border-slate-200'
                          }`}
                        >
                          Hàng hóa mới (Tự động thêm vào Tab Hàng hóa)
                        </button>
                      </div>

                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(line.lineId)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Bỏ dòng này</span>
                        </button>
                      )}
                    </div>

                    {line.mode === 'EXISTING' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">
                            Chọn Hàng hóa có sẵn trong trang Hàng hóa *
                          </label>
                          <select
                            value={line.productId}
                            onChange={(e) =>
                              handleSelectExistingProductOnLine(line.lineId, e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-900"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                [{p.code}] {p.name} (Tồn hiện tại: {p.stockQty} {p.primaryUom})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-emerald-800 mb-1">
                            Số lượng Nhập ({line.primaryUom}) *
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={line.qty}
                            onChange={(e) =>
                              updateLine(line.lineId, { qty: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white font-extrabold text-emerald-800"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Đơn giá nhập (VNĐ / {line.primaryUom})
                          </label>
                          <input
                            type="number"
                            value={line.costPrice}
                            onChange={(e) =>
                              updateLine(line.lineId, { costPrice: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-bold text-blue-900 mb-1">
                              Mã Hàng hóa Mới *
                            </label>
                            <input
                              required
                              value={line.productCode}
                              onChange={(e) =>
                                updateLine(line.lineId, { productCode: e.target.value })
                              }
                              placeholder="VD: TP-Q345B-T16"
                              className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white font-mono font-bold"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-bold text-blue-900 mb-1">
                              Tên Hàng hóa Mới *
                            </label>
                            <input
                              required
                              value={line.productName}
                              onChange={(e) =>
                                updateLine(line.lineId, { productName: e.target.value })
                              }
                              placeholder="VD: Thép tấm cường độ cao Q345B (16x1500x6000mm)"
                              className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white font-bold"
                            />
                          </div>
                        </div>

                        {/* Chọn Danh mục - Loại hàng hóa - Thương hiệu - Nhóm hàng hóa */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Danh mục</label>
                            <select
                              value={line.categoryName}
                              onChange={(e) =>
                                updateLine(line.lineId, { categoryName: e.target.value })
                              }
                              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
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
                              Loại hàng hóa
                            </label>
                            <select
                              value={line.typeName}
                              onChange={(e) =>
                                updateLine(line.lineId, { typeName: e.target.value })
                              }
                              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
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
                              Thương hiệu
                            </label>
                            <select
                              value={line.brandName}
                              onChange={(e) =>
                                updateLine(line.lineId, { brandName: e.target.value })
                              }
                              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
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
                              Nhóm hàng hóa
                            </label>
                            <select
                              value={line.groupName}
                              onChange={(e) =>
                                updateLine(line.lineId, { groupName: e.target.value })
                              }
                              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                            >
                              {productGroups.map((g) => (
                                <option key={g.id} value={g.name}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              Đơn vị Đếm
                            </label>
                            <input
                              value={line.primaryUom}
                              onChange={(e) =>
                                updateLine(line.lineId, { primaryUom: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              Số Kg / 1 ĐV
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={line.weightPerUnitKg}
                              onChange={(e) =>
                                updateLine(line.lineId, {
                                  weightPerUnitKg: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-blue-900 mb-1">
                              Số lượng Nhập *
                            </label>
                            <input
                              type="number"
                              required
                              min={1}
                              value={line.qty}
                              onChange={(e) =>
                                updateLine(line.lineId, { qty: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-blue-400 bg-white font-extrabold text-blue-800"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              Giá vốn (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={line.costPrice}
                              onChange={(e) =>
                                updateLine(line.lineId, { costPrice: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              Giá bán (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={line.sellPrice}
                              onChange={(e) =>
                                updateLine(line.lineId, { sellPrice: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">
                              Tồn tối thiểu
                            </label>
                            <input
                              type="number"
                              value={line.minStockQty}
                              onChange={(e) =>
                                updateLine(line.lineId, { minStockQty: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold cursor-pointer shadow-xs"
                >
                  {editingReceiptId
                    ? 'Lưu Chỉnh sửa Phiếu & Cập nhật Chênh lệch Tồn kho'
                    : 'Lưu Phiếu Nhập kho & Đồng bộ sang Trang Hàng hóa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
