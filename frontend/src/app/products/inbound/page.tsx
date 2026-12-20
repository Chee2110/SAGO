'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CategoryRecord,
  ProductTypeRecord,
  BrandRecord,
  ProductGroupRecord,
  ProductItem,
  InboundReceipt,
  InboundReceiptLine,
  catalogApi,
  notifyCatalogUpdated,
} from '@/lib/productStore';
import {
  ArrowDownToLine,
  Package,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Search,
  Layers,
  FileText,
  ArrowLeft,
  Loader2,
  Palette,
  AlertTriangle,
} from 'lucide-react';

interface DraftLine extends InboundReceiptLine {
  localId: string;
  availableVariants?: Array<{
    id: string;
    colorName: string;
    uom: string;
    costPrice: number;
    sellPrice: number;
    weightKg: number;
    stockQty: number;
  }>;
  skuSearchText?: string;
}

export default function ProductsInboundReceiptPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeRecord[]>([]);
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupRecord[]>([]);
  const [receipts, setReceipts] = useState<InboundReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal Tạo / Sửa Phiếu nhập kho
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [receiptCode, setReceiptCode] = useState('');
  const [warehouseName, setWarehouseName] = useState('Kho Trung tâm SAGO');
  const [supplierName, setSupplierName] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);

  // Live SKU search dropdown per line
  const [activeSearchLineId, setActiveSearchLineId] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<ProductItem[]>([]);
  const [searchingSku, setSearchingSku] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, types, brs, grps, recs] = await Promise.all([
        catalogApi.listCategories(),
        catalogApi.listTypes(),
        catalogApi.listBrands(),
        catalogApi.listGroups(),
        catalogApi.listInboundReceipts(),
      ]);
      setCategories(cats);
      setProductTypes(types);
      setBrands(brs);
      setProductGroups(grps);
      setReceipts(recs);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tải dữ liệu phiếu nhập kho từ PostgreSQL.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runSkuSearch = async (query: string) => {
    setSearchingSku(true);
    try {
      const res = await catalogApi.listProducts({ search: query, limit: 15, page: 1 });
      setSearchResults(res.data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearchingSku(false);
    }
  };

  const createBlankExistingLine = (): DraftLine => ({
    localId: `L-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    mode: 'EXISTING',
    itemId: null,
    itemSku: '',
    itemName: '',
    variantId: null,
    colorName: '',
    uom: 'Chiếc',
    qty: 1,
    costPrice: 0,
    sellPrice: 0,
    weightKg: 0,
    availableVariants: [],
    skuSearchText: '',
  });

  const createBlankNewLine = (): DraftLine => ({
    localId: `L-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    mode: 'NEW',
    itemId: null,
    itemSku: `HH-MOI-${Math.floor(100 + Math.random() * 899)}`,
    itemName: '',
    variantId: null,
    colorName: 'Tiêu chuẩn',
    uom: 'Chiếc',
    qty: 10,
    costPrice: 0,
    sellPrice: 0,
    weightKg: 0,
    categoryCode: categories[0]?.code || null,
    typeCode: productTypes[0]?.code || null,
    brandCode: brands[0]?.code || null,
    groupCode: productGroups[0]?.code || null,
  });

  const openCreateModal = () => {
    setEditingReceiptId(null);
    setReceiptCode(`PNK-${new Date().getFullYear()}-${String(receipts.length + 1).padStart(3, '0')}`);
    setWarehouseName('Kho Trung tâm SAGO');
    setSupplierName(brands[0]?.name || '');
    setNote('Nhập kho hàng hóa bổ sung');
    setLines([createBlankExistingLine()]);
    setActiveSearchLineId(null);
    setSearchResults([]);
    setIsModalOpen(true);
  };

  const openEditModal = async (receipt: InboundReceipt) => {
    setEditingReceiptId(receipt.id);
    setReceiptCode(receipt.receiptCode);
    setWarehouseName(receipt.warehouseName);
    setSupplierName(receipt.supplierName || '');
    setNote(receipt.note || '');
    const draftLines: DraftLine[] = await Promise.all(
      (receipt.lines || []).map(async (l, idx) => {
        let availableVariants: DraftLine['availableVariants'] = [];
        if (l.mode === 'EXISTING' && l.itemSku) {
          try {
            const p = await catalogApi.getProduct(l.itemSku);
            availableVariants = (p.colorVariants || []).map((v) => ({
              id: v.id,
              colorName: v.colorName,
              uom: v.uom,
              costPrice: v.costPrice,
              sellPrice: v.sellPrice,
              weightKg: v.weightKg,
              stockQty: v.stockQty,
            }));
          } catch {
            availableVariants = [];
          }
        }
        return {
          ...l,
          localId: l.id || `EDIT-${idx}-${Date.now()}`,
          skuSearchText: l.itemSku,
          availableVariants,
        };
      }),
    );
    setLines(draftLines.length > 0 ? draftLines : [createBlankExistingLine()]);
    setIsModalOpen(true);
  };

  const pickProductForLine = (localId: string, item: ProductItem) => {
    const vars = (item.colorVariants || []).map((v) => ({
      id: v.id,
      colorName: v.colorName,
      uom: v.uom || item.primaryUom,
      costPrice: v.costPrice || item.costPrice,
      sellPrice: v.sellPrice || item.sellPrice,
      weightKg: v.weightKg || 0,
      stockQty: v.stockQty || 0,
    }));
    const firstVar = vars[0];
    setLines((prev) =>
      prev.map((l) =>
        l.localId === localId
          ? {
              ...l,
              mode: 'EXISTING',
              itemId: item.id,
              itemSku: item.code,
              itemName: item.name,
              skuSearchText: item.code,
              variantId: firstVar?.id || null,
              colorName: firstVar?.colorName || item.color || 'Tiêu chuẩn',
              uom: firstVar?.uom || item.primaryUom,
              costPrice: firstVar?.costPrice ?? item.costPrice,
              sellPrice: firstVar?.sellPrice ?? item.sellPrice,
              weightKg: firstVar?.weightKg ?? item.weightPerUnitKg,
              categoryCode: item.categoryCode || null,
              typeCode: item.typeCode || null,
              brandCode: item.brandCode || null,
              groupCode: item.groupCode || null,
              availableVariants: vars,
            }
          : l,
      ),
    );
    setActiveSearchLineId(null);
    setSearchResults([]);
  };

  const handleSelectVariant = (localId: string, variantId: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.localId !== localId) return l;
        const v = l.availableVariants?.find((x) => x.id === variantId);
        if (!v) return l;
        return {
          ...l,
          variantId: v.id,
          colorName: v.colorName,
          uom: v.uom,
          costPrice: v.costPrice,
          sellPrice: v.sellPrice,
          weightKg: v.weightKg,
        };
      }),
    );
  };

  const updateLine = (localId: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.localId === localId ? { ...l, ...patch } : l)));
  };

  const removeLine = (localId: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.localId !== localId) : prev));
  };

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalidExisting = lines.find((l) => l.mode === 'EXISTING' && !l.itemSku.trim());
    if (invalidExisting) {
      showToast('Vui lòng chọn mã hàng hóa có sẵn cho tất cả các dòng EXISTING.');
      return;
    }
    const invalidNew = lines.find(
      (l) => l.mode === 'NEW' && (!l.itemSku.trim() || !l.itemName.trim()),
    );
    if (invalidNew) {
      showToast('Vui lòng nhập đầy đủ Mã và Tên cho dòng hàng hóa MỚI.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        receiptCode: receiptCode.trim().toUpperCase(),
        warehouseName: warehouseName.trim() || 'Kho Trung tâm SAGO',
        supplierName: supplierName.trim(),
        note: note.trim(),
        lines: lines.map((l) => ({
          mode: l.mode,
          itemId: l.itemId || undefined,
          itemSku: l.itemSku.trim().toUpperCase(),
          itemName: l.itemName.trim(),
          variantId: l.variantId || undefined,
          colorName: l.colorName.trim() || 'Tiêu chuẩn',
          uom: l.uom.trim() || 'Chiếc',
          qty: Number(l.qty) || 0,
          costPrice: Number(l.costPrice) || 0,
          sellPrice: Number(l.sellPrice) || 0,
          weightKg: Number(l.weightKg) || 0,
          categoryCode: l.categoryCode || undefined,
          typeCode: l.typeCode || undefined,
          brandCode: l.brandCode || undefined,
          groupCode: l.groupCode || undefined,
        })),
      };

      if (editingReceiptId) {
        await catalogApi.updateInboundReceipt(editingReceiptId, payload);
        showToast(`Đã cập nhật chênh lệch phiếu nhập ${payload.receiptCode} trên PostgreSQL!`);
      } else {
        await catalogApi.createInboundReceipt(payload);
        showToast(`Đã lưu phiếu nhập ${payload.receiptCode} và đồng bộ tồn kho theo màu!`);
      }
      setIsModalOpen(false);
      await loadAll();
      notifyCatalogUpdated();
    } catch (err: any) {
      showToast(`Lỗi lưu phiếu nhập: ${err?.message || 'Thất bại'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReceipt = async (receipt: InboundReceipt) => {
    if (
      !window.confirm(
        `Xóa phiếu nhập ${receipt.receiptCode}? Hệ thống sẽ trừ hoàn trả tồn kho các mặt hàng có sẵn và XÓA các hàng hóa tạo mới bởi phiếu này.`,
      )
    ) {
      return;
    }
    try {
      await catalogApi.deleteInboundReceipt(receipt.id);
      showToast(`Đã xóa phiếu nhập ${receipt.receiptCode} và hoàn trả tồn kho!`);
      await loadAll();
      notifyCatalogUpdated();
    } catch (err: any) {
      showToast(`Lỗi xóa phiếu nhập: ${err?.message || 'Thất bại'}`);
    }
  };

  const filteredReceipts = receipts.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.receiptCode.toLowerCase().includes(q) ||
      (r.supplierName || '').toLowerCase().includes(q) ||
      (r.lines || []).some(
        (l) =>
          l.itemSku.toLowerCase().includes(q) ||
          l.itemName.toLowerCase().includes(q) ||
          l.colorName.toLowerCase().includes(q),
      )
    );
  });

  const totalReceiptLines = receipts.reduce((s, r) => s + (r.lines?.length || 0), 0);
  const totalQtyIn = receipts.reduce(
    (s, r) => s + (r.lines || []).reduce((ls, l) => ls + Number(l.qty || 0), 0),
    0,
  );
  const totalValueIn = receipts.reduce(
    (s, r) =>
      s + (r.lines || []).reduce((ls, l) => ls + Number(l.qty || 0) * Number(l.costPrice || 0), 0),
    0,
  );

  return (
    <div className="p-6 space-y-5 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#059669] text-white flex items-center justify-center shadow-md shrink-0">
            <ArrowDownToLine className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-extrabold text-slate-900">Nhập kho Hàng hóa</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200 whitespace-nowrap">
                Đồng bộ 2 Chiều PostgreSQL • Theo từng biến thể màu
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Cộng tồn trực tiếp vào đúng màu sắc có sẵn, tự thêm mới hàng hóa nếu là SKU mới, sửa tự tính chênh lệch và xóa tự hoàn trả tồn kho
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/products?tab=HANG_HOA"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Về Hàng hóa
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#059669] hover:from-[#0F766E] hover:to-[#047857] text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Lập Phiếu Nhập Kho
          </button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng số Phiếu nhập</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {receipts.length} phiếu
          </div>
        </div>
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng dòng hàng nhập</div>
          <div className="text-2xl font-extrabold text-teal-700 mt-1 tabular-nums">
            {totalReceiptLines} dòng
          </div>
        </div>
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng số lượng nhập</div>
          <div className="text-2xl font-extrabold text-indigo-700 mt-1 tabular-nums">
            {totalQtyIn.toLocaleString('vi-VN')} đơn vị
          </div>
        </div>
        <div className="sago-card rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng giá trị nhập</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {totalValueIn.toLocaleString('vi-VN')} ₫
          </div>
        </div>
      </div>

      {/* DANH SÁCH PHIẾU */}
      <div className="sago-white-surface rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
            <FileText className="w-4 h-4 text-teal-700" />
            <span>Lịch sử Phiếu nhập kho ({filteredReceipts.length})</span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã phiếu, NCC, SKU, màu..."
              className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs w-64 outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500 text-xs font-semibold">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal-600" />
            Đang tải phiếu nhập từ PostgreSQL...
          </div>
        ) : filteredReceipts.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-600">Chưa có phiếu nhập kho nào</p>
            <p className="text-xs text-slate-400">
              Nhấn “Lập Phiếu Nhập Kho” để cộng tồn kho theo từng màu sắc hoặc thêm mã hàng mới.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredReceipts.map((r) => (
              <div key={r.id} className="p-4 space-y-2.5 hover:bg-slate-50/60 transition">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-extrabold text-teal-700 text-sm">
                      {r.receiptCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {r.warehouseName}
                    </span>
                    {r.supplierName && (
                      <span className="text-xs text-slate-600 font-semibold">
                        NCC: {r.supplierName}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {new Date(r.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(r)}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Sửa chênh lệch
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReceipt(r)}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa &amp; Hoàn kho
                    </button>
                  </div>
                </div>
                {r.note && <p className="text-xs text-slate-500">Ghi chú: {r.note}</p>}

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-[11.5px]">
                    <thead className="bg-slate-50 text-slate-600 font-bold">
                      <tr>
                        <th className="p-2">Loại</th>
                        <th className="p-2">Mã hàng</th>
                        <th className="p-2">Tên hàng hóa</th>
                        <th className="p-2">Màu sắc</th>
                        <th className="p-2 text-right">Số lượng</th>
                        <th className="p-2 text-right">Đơn giá nhập</th>
                        <th className="p-2 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {(r.lines || []).map((l, idx) => (
                        <tr key={l.id || idx}>
                          <td className="p-2 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                                l.mode === 'NEW'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {l.mode === 'NEW' ? 'Hàng mới' : 'Có sẵn'}
                            </span>
                          </td>
                          <td className="p-2 font-mono font-bold text-teal-700">{l.itemSku}</td>
                          <td className="p-2 font-semibold text-slate-900">{l.itemName}</td>
                          <td className="p-2">
                            <span className="inline-flex items-center gap-1 text-purple-800 font-semibold">
                              <Palette className="w-3 h-3" /> {l.colorName}
                            </span>
                          </td>
                          <td className="p-2 text-right font-extrabold tabular-nums">
                            {Number(l.qty).toLocaleString('vi-VN')} {l.uom}
                          </td>
                          <td className="p-2 text-right tabular-nums">
                            {Number(l.costPrice).toLocaleString('vi-VN')} ₫
                          </td>
                          <td className="p-2 text-right font-bold tabular-nums">
                            {(Number(l.qty) * Number(l.costPrice)).toLocaleString('vi-VN')} ₫
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL TẠO / SỬA PHIẾU NHẬP KHO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-teal-700" />
                <h2 className="text-base font-extrabold text-slate-900">
                  {editingReceiptId
                    ? `Chỉnh sửa Phiếu nhập ${receiptCode} (Tự cộng/trừ chênh lệch)`
                    : 'Lập Phiếu nhập kho mới (Đồng bộ PostgreSQL)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveReceipt}
              className="p-5 overflow-y-auto space-y-4 text-xs flex-1"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mã phiếu nhập *</label>
                  <input
                    required
                    value={receiptCode}
                    onChange={(e) => setReceiptCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kho nhận</label>
                  <input
                    value={warehouseName}
                    onChange={(e) => setWarehouseName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nhà cung cấp</label>
                  <input
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ghi chú</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <h3 className="font-extrabold text-slate-800">
                  Danh sách dòng hàng ({lines.length})
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLines((prev) => [...prev, createBlankExistingLine()])}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold cursor-pointer"
                  >
                    + Thêm hàng có sẵn
                  </button>
                  <button
                    type="button"
                    onClick={() => setLines((prev) => [...prev, createBlankNewLine()])}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold cursor-pointer"
                  >
                    + Thêm hàng MỚI
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {lines.map((line, idx) => (
                  <div
                    key={line.localId}
                    className={`rounded-xl border p-3 space-y-2.5 ${
                      line.mode === 'NEW'
                        ? 'border-blue-200 bg-blue-50/30'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          line.mode === 'NEW'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Dòng #{idx + 1} •{' '}
                        {line.mode === 'NEW' ? 'TẠO HÀNG MỚI' : 'CỘNG TỒN HÀNG CÓ SẴN'}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeLine(line.localId)}
                        className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                      >
                        Xóa dòng
                      </button>
                    </div>

                    {line.mode === 'EXISTING' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-4 relative">
                          <label className="block font-bold text-slate-600 mb-1">
                            Tìm mã/tên hàng (4.798 mã) *
                          </label>
                          <div className="flex gap-1">
                            <input
                              value={line.skuSearchText ?? line.itemSku}
                              onFocus={() => {
                                setActiveSearchLineId(line.localId);
                                if ((line.skuSearchText ?? '').trim().length >= 1) {
                                  runSkuSearch(line.skuSearchText ?? '');
                                }
                              }}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateLine(line.localId, { skuSearchText: val });
                                setActiveSearchLineId(line.localId);
                                runSkuSearch(val);
                              }}
                              placeholder="Gõ VD: A010107-01..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
                            />
                          </div>
                          {activeSearchLineId === line.localId &&
                            (searchingSku || searchResults.length > 0) && (
                              <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                                {searchingSku && (
                                  <div className="p-3 text-slate-500 text-center">
                                    <Loader2 className="w-4 h-4 animate-spin inline mr-1" />
                                    Đang tìm...
                                  </div>
                                )}
                                {!searchingSku &&
                                  searchResults.map((p) => (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => pickProductForLine(line.localId, p)}
                                      className="w-full text-left px-3 py-2 hover:bg-teal-50 flex items-center justify-between gap-2 cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div className="font-mono font-bold text-teal-700">
                                          {p.code}
                                        </div>
                                        <div className="text-[11px] text-slate-700 truncate">
                                          {p.name}
                                        </div>
                                      </div>
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 shrink-0">
                                        {p.variantCount || 1} màu
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            )}
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">
                            Biến thể màu sắc
                          </label>
                          <select
                            value={line.variantId || ''}
                            onChange={(e) => handleSelectVariant(line.localId, e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                          >
                            {(line.availableVariants || []).length === 0 ? (
                              <option value="">{line.colorName || 'Chọn mã hàng trước'}</option>
                            ) : (
                              (line.availableVariants || []).map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.colorName} (Tồn: {v.stockQty.toLocaleString('vi-VN')})
                                </option>
                              ))
                            )}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-600 mb-1">
                            Số lượng nhập ({line.uom})
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={line.qty}
                            onChange={(e) =>
                              updateLine(line.localId, { qty: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-extrabold text-right"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">
                            Giá nhập (₫)
                          </label>
                          <input
                            type="number"
                            value={line.costPrice}
                            onChange={(e) =>
                              updateLine(line.localId, { costPrice: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-right"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">Mã SKU mới *</label>
                          <input
                            required
                            value={line.itemSku}
                            onChange={(e) =>
                              updateLine(line.localId, { itemSku: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block font-bold text-slate-600 mb-1">
                            Tên hàng hóa mới *
                          </label>
                          <input
                            required
                            value={line.itemName}
                            onChange={(e) =>
                              updateLine(line.localId, { itemName: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-600 mb-1">Màu sắc</label>
                          <input
                            value={line.colorName}
                            onChange={(e) =>
                              updateLine(line.localId, { colorName: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block font-bold text-slate-600 mb-1">ĐVT</label>
                          <input
                            value={line.uom}
                            onChange={(e) => updateLine(line.localId, { uom: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-600 mb-1">Số lượng</label>
                          <input
                            type="number"
                            min={1}
                            value={line.qty}
                            onChange={(e) =>
                              updateLine(line.localId, { qty: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-right"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">Danh mục</label>
                          <select
                            value={line.categoryCode || ''}
                            onChange={(e) =>
                              updateLine(line.localId, { categoryCode: e.target.value })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.code}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">Thương hiệu</label>
                          <select
                            value={line.brandCode || ''}
                            onChange={(e) =>
                              updateLine(line.localId, { brandCode: e.target.value })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            {brands.map((b) => (
                              <option key={b.id} value={b.code}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">Giá nhập</label>
                          <input
                            type="number"
                            value={line.costPrice}
                            onChange={(e) =>
                              updateLine(line.localId, { costPrice: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-right font-bold"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block font-bold text-slate-600 mb-1">Giá bán</label>
                          <input
                            type="number"
                            value={line.sellPrice}
                            onChange={(e) =>
                              updateLine(line.localId, { sellPrice: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-right font-bold"
                          />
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
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : editingReceiptId ? 'Lưu chênh lệch' : 'Lưu phiếu nhập kho'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
