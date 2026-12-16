'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import {
  ArrowLeft,
  GitMerge,
  Split,
  CheckCircle2,
  AlertTriangle,
  Truck,
  MapPin,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface OrderItem {
  id: string;
  itemId?: string | null;
  productName: string;
  orderQty: number;
  uom: string;
  unitPrice: number;
  lineTotal: number;
  technicalSpecs?: Record<string, unknown> | null;
}

interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customer?: {
    name: string;
    customerCode: string;
  };
  status: string;
  totalAmount: number;
  deliveryAddress: string;
  slaDeliveryDate?: string | null;
  items: OrderItem[];
}

export default function SplitMergeOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get('tab') === 'split' ? 'split' : 'merge';
  const initialOrderId = searchParams.get('orderId');

  const [activeTab, setActiveTab] = useState<'merge' | 'split'>(defaultTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Merge states
  const [selectedMergeIds, setSelectedMergeIds] = useState<string[]>([]);
  const [mergeNotes, setMergeNotes] = useState('');
  const [merging, setMerging] = useState(false);

  // Split states
  const [selectedSplitOrderId, setSelectedSplitOrderId] = useState<string>(initialOrderId || '');
  const [splitItemsState, setSplitItemsState] = useState<Record<string, number>>({});
  const [newDeliveryAddress, setNewDeliveryAddress] = useState('');
  const [newSlaDate, setNewSlaDate] = useState('');
  const [splitting, setSplitting] = useState(false);

  // Feedback states
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load orders
  useEffect(() => {
    let ignore = false;
    apiFetch<{ data: Order[] }>('/orders?limit=50')
      .then((res) => {
        if (!ignore) {
          const activeOrders = (res.data || []).filter(
            (o) => o.status !== 'CANCELLED' && o.status !== 'COMPLETED'
          );
          setOrders(activeOrders);

          const defaultOrder =
            (initialOrderId && activeOrders.find((o) => o.id === initialOrderId)) ||
            activeOrders[0];

          if (defaultOrder) {
            setSelectedSplitOrderId(defaultOrder.id);
            const initialQtys: Record<string, number> = {};
            defaultOrder.items.forEach((it) => {
              initialQtys[it.id] = 0;
            });
            setSplitItemsState(initialQtys);
            setNewDeliveryAddress(defaultOrder.deliveryAddress);
          }
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        console.error('Lỗi tải danh sách đơn:', err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [initialOrderId]);

  // Selected Order for Split
  const currentSplitOrder = orders.find((o) => o.id === selectedSplitOrderId);

  const handleSelectSplitOrder = (orderId: string) => {
    setSelectedSplitOrderId(orderId);
    const target = orders.find((o) => o.id === orderId);
    if (target) {
      const initialQtys: Record<string, number> = {};
      target.items.forEach((it) => {
        initialQtys[it.id] = 0;
      });
      setSplitItemsState(initialQtys);
      setNewDeliveryAddress(target.deliveryAddress);
    }
  };

  // Merge Toggle handler
  const handleToggleMergeOrder = (id: string) => {
    setSelectedMergeIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  // Selected orders for merge
  const selectedMergeOrders = orders.filter((o) => selectedMergeIds.includes(o.id));
  const mergeTotalAmount = selectedMergeOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount || 0),
    0
  );

  // Validate merge: must have same customer
  const mergeSameCustomer =
    selectedMergeOrders.length <= 1 ||
    selectedMergeOrders.every((o) => o.customerId === selectedMergeOrders[0].customerId);

  // Execute Merge Order
  const handleExecuteMerge = async () => {
    if (selectedMergeIds.length < 2) {
      setErrorMessage('Vui lòng chọn ít nhất 2 đơn hàng để gộp.');
      return;
    }
    if (!mergeSameCustomer) {
      setErrorMessage('Các đơn hàng gộp phải thuộc cùng một khách hàng.');
      return;
    }

    try {
      setMerging(true);
      setErrorMessage(null);
      const res = await apiFetch<{ id: string; orderNumber: string }>('/orders/merge', {
        method: 'POST',
        body: JSON.stringify({
          orderIds: selectedMergeIds,
          notes: mergeNotes || 'Gộp đơn hàng thông minh theo chuyến xe TMS',
        }),
      });

      setSuccessMessage(
        `Gộp thành công ${selectedMergeIds.length} đơn hàng thành đơn mới: ${res.orderNumber}! Đang làm mới...`
      );

      setTimeout(() => {
        router.push(`/orders/${res.id}`);
      }, 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi khi thực hiện gộp đơn';
      setErrorMessage(message);
    } finally {
      setMerging(false);
    }
  };

  // Execute Split Order
  const handleExecuteSplit = async () => {
    if (!currentSplitOrder) {
      setErrorMessage('Vui lòng chọn đơn hàng gốc cần tách.');
      return;
    }

    const itemsToSplit = Object.entries(splitItemsState)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, splitQty]) => ({ orderItemId, splitQty }));

    if (itemsToSplit.length === 0) {
      setErrorMessage('Vui lòng nhập số lượng cần tách lớn hơn 0 cho ít nhất một mặt hàng.');
      return;
    }

    try {
      setSplitting(true);
      setErrorMessage(null);

      const res = await apiFetch<{ childOrder: { id: string; orderNumber: string } }>('/orders/split', {
        method: 'POST',
        body: JSON.stringify({
          originalOrderId: currentSplitOrder.id,
          itemsToSplit,
          newDeliveryAddress: newDeliveryAddress.trim() || undefined,
          newSlaDeliveryDate: newSlaDate ? new Date(newSlaDate).toISOString() : undefined,
        }),
      });

      setSuccessMessage(
        `Tách đơn thành công! Đã tạo chuyến đơn con: ${res.childOrder.orderNumber}. Đang chuyển hướng...`
      );

      setTimeout(() => {
        router.push(`/orders/${res.childOrder.id}`);
      }, 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi khi thực hiện tách đơn';
      setErrorMessage(message);
    } finally {
      setSplitting(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-800 pb-10">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 pt-4 space-y-3">
        {/* Thanh công cụ chuyển chế độ Gộp / Tách đơn (Không sticky chồng chéo) */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/orders"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-slate-200/80"
              title="Quay lại danh sách đơn hàng"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Gộp &amp; Tách Đơn Hàng Theo Chuyến Xe TMS
              </div>
              <div className="text-[11px] text-slate-500">
                Tối ưu tải trọng xe giao hàng hoặc tách nhỏ đơn vượt tải trọng cho phép
              </div>
            </div>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            <button
              onClick={() => setActiveTab('merge')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'merge'
                  ? 'bg-white text-[#0284C7] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              Gộp Đơn (Merge)
            </button>
            <button
              onClick={() => setActiveTab('split')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'split'
                  ? 'bg-white text-[#0284C7] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              Tách Đơn (Split)
            </button>
          </div>
        </div>
        {/* Alerts */}
        {errorMessage && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs font-medium animate-fadeInUp">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-800 text-xs font-medium animate-fadeInUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* TAB 1: GỘP ĐƠN HÀNG (MERGE ORDERS) */}
        {activeTab === 'merge' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
            {/* Orders Selection List (2 Cols) */}
            <div className="lg:col-span-2 space-y-2">
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <div>
                    <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <GitMerge className="w-4 h-4 text-indigo-600" />
                      Chọn Các Đơn Hàng Cần Gom Gộp
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Gom các đơn cùng một khách hàng để tối ưu chi phí vận chuyển 1 chuyến xe TMS.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-mono">
                    Đã chọn: {selectedMergeIds.length} đơn
                  </span>
                </div>

                {loading ? (
                  <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    <span>Đang tải danh sách đơn hàng...</span>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    Không có đơn hàng khả dụng để gộp.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {orders.map((order) => {
                      const isSelected = selectedMergeIds.includes(order.id);
                      return (
                        <div
                          key={order.id}
                          onClick={() => handleToggleMergeOrder(order.id)}
                          className={`p-2.5 rounded-lg border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                              : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="mt-0.5 w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-xs text-slate-900">
                                  {order.orderNumber}
                                </span>
                                <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md whitespace-nowrap">
                                  {order.status === 'CONFIRMED'
                                    ? 'Đã xác nhận'
                                    : order.status === 'PENDING_REVIEW'
                                    ? 'Chờ phê duyệt'
                                    : order.status === 'IN_PRODUCTION'
                                    ? 'Đang sản xuất'
                                    : order.status === 'STAGED' || order.status === 'STAGED_FOR_DELIVERY'
                                    ? 'Chờ xuất giao'
                                    : order.status === 'IN_TRANSIT'
                                    ? 'Đang giao hàng'
                                    : order.status === 'DELIVERED'
                                    ? 'Đã giao hàng'
                                    : 'Bản nháp'}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-slate-700 mt-0.5">
                                {order.customer?.name} ({order.customer?.customerCode})
                              </div>
                              <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate max-w-sm">{order.deliveryAddress}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right sm:self-center shrink-0">
                            <div className="text-xs font-bold text-indigo-600 font-mono">
                              {Number(order.totalAmount).toLocaleString('vi-VN')} đ
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {order.items.length} mặt hàng
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Merge Summary & Action Card (1 Col) */}
            <div className="space-y-2">
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-3 sticky top-18">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Tổng Hợp Đơn Hàng Gộp
                </h3>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-0.5 border-b border-slate-100">
                    <span className="text-slate-500">Số đơn gộp:</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {selectedMergeIds.length} đơn
                    </span>
                  </div>

                  <div className="flex justify-between py-0.5 border-b border-slate-100">
                    <span className="text-slate-500">Khách hàng chung:</span>
                    <span
                      className={`font-bold truncate max-w-[140px] text-right ${
                        mergeSameCustomer ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {selectedMergeOrders.length > 0
                        ? selectedMergeOrders[0].customer?.name
                        : 'Chưa chọn'}
                    </span>
                  </div>

                  <div className="flex justify-between py-0.5 border-b border-slate-100">
                    <span className="text-slate-500">Tổng giá trị:</span>
                    <span className="font-bold text-indigo-600 text-xs font-mono">
                      {mergeTotalAmount.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                </div>

                {!mergeSameCustomer && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-[11px] font-semibold">
                    ⚠️ Các đơn đã chọn không thuộc cùng một khách hàng!
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Ghi chú gộp đơn / Chỉ dẫn xe:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ví dụ: Gom giao cùng xe 15 tấn chuyến sáng..."
                    value={mergeNotes}
                    onChange={(e) => setMergeNotes(e.target.value)}
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExecuteMerge}
                  disabled={merging || selectedMergeIds.length < 2 || !mergeSameCustomer}
                  className="w-full py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  {merging ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <GitMerge className="w-3.5 h-3.5" />
                  )}
                  Tạo Đơn Gộp ({selectedMergeIds.length} Đơn)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TÁCH ĐƠN HÀNG (SPLIT ORDER) */}
        {activeTab === 'split' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
            {/* Split Item Configuration (2 Cols) */}
            <div className="lg:col-span-2 space-y-2">
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <div>
                    <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Split className="w-4 h-4 text-indigo-600" />
                      Chọn Đơn Hàng Gốc Để Tách Chuyến
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Chia nhỏ đơn hàng vượt tải trọng xe hoặc phân tách giao thành nhiều đợt độc lập.
                    </p>
                  </div>
                </div>

                {/* Dropdown choose original order */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Đơn hàng gốc cần tách *
                  </label>
                  <select
                    value={selectedSplitOrderId}
                    onChange={(e) => handleSelectSplitOrder(e.target.value)}
                    className="w-full text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  >
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} - {o.customer?.name} ({Number(o.totalAmount).toLocaleString('vi-VN')} đ)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Original Items & Split Quantities Table */}
                {currentSplitOrder && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                        Hàng Hóa &amp; Số Lượng Muốn Tách Sang Đơn Con:
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {currentSplitOrder.items.length} mặt hàng
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                      <table className="w-full text-left text-xs table-compact">
                        <thead className="bg-slate-50/90 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                          <tr>
                            <th className="py-2 px-2.5">Tên Sản Phẩm</th>
                            <th className="py-2 px-2 w-20 text-center">Tồn Gốc</th>
                            <th className="py-2 px-2 w-16 text-center">ĐVT</th>
                            <th className="py-2 px-2 w-28 text-center">SL Tách Ra</th>
                            <th className="py-2 px-2.5 w-24 text-right">Còn Lại</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {currentSplitOrder.items.map((it) => {
                            const origQty = Number(it.orderQty);
                            const splitQty = splitItemsState[it.id] || 0;
                            const remainQty = Math.max(0, origQty - splitQty);

                            return (
                              <tr key={it.id} className="row-hover-compact transition-colors">
                                <td className="py-1 px-2.5">
                                  <div className="font-bold text-slate-800 text-xs">{it.productName}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {Number(it.unitPrice).toLocaleString('vi-VN')} đ
                                  </div>
                                </td>
                                <td className="py-1 px-2 text-center font-bold text-slate-700 font-mono text-xs">
                                  {origQty}
                                </td>
                                <td className="py-1 px-2 text-center font-semibold text-slate-500 text-[11px]">
                                  {it.uom}
                                </td>
                                <td className="py-1 px-2 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    max={origQty}
                                    step="any"
                                    value={splitQty}
                                    onChange={(e) => {
                                      const val = Math.min(
                                        origQty,
                                        Math.max(0, parseFloat(e.target.value) || 0)
                                      );
                                      setSplitItemsState((prev) => ({
                                        ...prev,
                                        [it.id]: val,
                                      }));
                                    }}
                                    className={`w-20 text-center font-bold text-xs p-1 rounded border font-mono focus:ring-1 focus:outline-hidden ${
                                      splitQty > 0
                                        ? 'bg-indigo-50 border-indigo-400 text-indigo-700 font-extrabold'
                                        : 'bg-white border-slate-300 text-slate-600'
                                    }`}
                                  />
                                </td>
                                <td className="py-1 px-2.5 text-right font-mono font-semibold text-slate-600 text-xs">
                                  {remainQty} {it.uom}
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
            </div>

            {/* Split Destination & Action Card (1 Col) */}
            <div className="space-y-2">
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2.5 sticky top-18">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-indigo-600" />
                  Thông Tin Đơn Con Mới Tách
                </h3>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Địa chỉ giao đơn mới (Nếu khác):
                  </label>
                  <input
                    type="text"
                    value={newDeliveryAddress}
                    onChange={(e) => setNewDeliveryAddress(e.target.value)}
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Ngày SLA mới (Đợt 2):
                  </label>
                  <input
                    type="date"
                    value={newSlaDate}
                    onChange={(e) => setNewSlaDate(e.target.value)}
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1 text-xs">
                  <div className="text-[11px] text-slate-500">Mã đơn con dự kiến:</div>
                  <div className="font-mono font-bold text-indigo-600">
                    {currentSplitOrder?.orderNumber}-B
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExecuteSplit}
                  disabled={splitting || !currentSplitOrder}
                  className="w-full py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  {splitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Split className="w-3.5 h-3.5" />
                  )}
                  Tạo Đơn Hàng Con Mới
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
