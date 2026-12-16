'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  PackageCheck,
  MapPin,
  Loader2,
  AlertCircle,
  Clock,
  Printer,
  Navigation,
  CheckSquare,
  Square,
  RefreshCw,
} from 'lucide-react';

interface PickItem {
  orderItemId: string;
  sku: string;
  productName: string;
  orderQty: number;
  uom: string;
  suggestedBin: string;
  lotNumber: string;
  availableInLot: number;
}

interface PickOrder {
  orderId: string;
  orderNumber: string;
  customerName: string;
  deliveryAddress: string;
  slaDeliveryDate?: string | null;
  status: string;
  totalItems: number;
  items: PickItem[];
}

export default function InventoryOutboundPage() {
  const [pickOrders, setPickOrders] = useState<PickOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [notes, setNotes] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchPickList = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch<PickOrder[]>('/inventory/pick-list');
      setPickOrders(data);
      if (data.length > 0 && !selectedOrderId) {
        setSelectedOrderId(data[0].orderId);
      }
    } catch (err: unknown) {
      console.error('Lỗi nạp Pick-list:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedOrderId]);

  useEffect(() => {
    let ignore = false;
    apiFetch<PickOrder[]>('/inventory/pick-list')
      .then((data) => {
        if (!ignore) {
          setPickOrders(data);
          if (data.length > 0) {
            setSelectedOrderId((prev) => prev || data[0].orderId);
          }
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        console.error('Lỗi nạp Pick-list:', err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const activeOrder = pickOrders.find((o) => o.orderId === selectedOrderId);

  // Toggle item checked state
  const handleToggleItem = (orderItemId: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [orderItemId]: !prev[orderItemId],
    }));
  };

  // Check all items
  const handleCheckAll = () => {
    if (!activeOrder) return;
    const allChecked = activeOrder.items.every((it) => checkedItems[it.orderItemId]);
    const newState: Record<string, boolean> = { ...checkedItems };
    activeOrder.items.forEach((it) => {
      newState[it.orderItemId] = !allChecked;
    });
    setCheckedItems(newState);
  };

  const allItemsChecked =
    activeOrder &&
    activeOrder.items.length > 0 &&
    activeOrder.items.every((it) => checkedItems[it.orderItemId]);

  const handleConfirmPick = async () => {
    if (!activeOrder) return;
    try {
      setConfirming(true);
      setErrorMessage(null);
      const res = await apiFetch<{ message?: string }>(`/inventory/pick-list/${activeOrder.orderId}/confirm`, {
        method: 'POST',
        body: JSON.stringify({
          orderId: activeOrder.orderId,
          notes: notes || 'Hoàn tất nhặt hàng xuất kho, sẵn sàng xếp xe TMS',
        }),
      });

      setSuccessMessage(res.message || 'Đã xác nhận nhặt hàng xuất kho thành công!');

      // Refresh list
      setTimeout(() => {
        setSuccessMessage(null);
        fetchPickList();
      }, 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Có lỗi xảy ra khi xác nhận nhặt hàng';
      setErrorMessage(message);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-800 pb-10">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 pt-4 space-y-3">
        {/* Thanh tác vụ xuất kho (Không sticky chồng chéo) */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/inventory"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-slate-200/80"
              title="Quay lại tồn kho"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Xuất Kho Vật Tư &amp; Lệnh Nhặt Hàng Điện Tử (Pick-List)
              </div>
              <div className="text-[11px] text-slate-500">
                Kiểm đếm thực xuất theo đơn vị sơ cấp &amp; quy đổi khối lượng thực tế
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchPickList()}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-slate-200 cursor-pointer"
              title="Làm mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0284C7]' : ''}`} />
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              In Phiếu Xuất Kho
            </button>
          </div>
        </div>
        {/* Alerts */}
        {errorMessage && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs font-medium animate-fadeInUp">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-800 text-xs font-medium animate-fadeInUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          {/* LEFT: Danh Sách Đơn Cần Nhặt (1 Col) - Compact */}
          <div className="space-y-2">
            <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Boxes className="w-4 h-4 text-indigo-600" />
                  Lệnh Nhặt Hàng Chờ Xuất
                </h2>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.2 rounded font-mono">
                  {pickOrders.length} đơn
                </span>
              </div>

              {loading ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                  <span>Đang tải danh sách nhặt hàng...</span>
                </div>
              ) : pickOrders.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Hiện không có đơn hàng nào ở trạng thái CONFIRMED cần nhặt hàng.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {pickOrders.map((ord) => {
                    const isSelected = ord.orderId === selectedOrderId;
                    return (
                      <div
                        key={ord.orderId}
                        onClick={() => setSelectedOrderId(ord.orderId)}
                        className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs text-slate-900">
                            {ord.orderNumber}
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded">
                            {ord.status}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700 mt-0.5 truncate">
                          {ord.customerName}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 pt-1 border-t border-slate-100">
                          <span>{ord.totalItems} mặt hàng</span>
                          <span className="text-indigo-600 font-semibold flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3" />
                            {ord.slaDeliveryDate
                              ? new Date(ord.slaDeliveryDate).toLocaleDateString('vi-VN')
                              : 'Tiêu chuẩn'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Chi Tiết Lệnh Nhặt Hàng Điện Tử & Dẫn Đường Ô Kệ (2 Cols) - Compact */}
          <div className="lg:col-span-2 space-y-2">
            {activeOrder ? (
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
                {/* Header Information */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 font-mono">
                        {activeOrder.orderNumber}
                      </h2>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded border border-emerald-200">
                        Pick-List Điện Tử
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Khách hàng: <strong className="text-slate-800">{activeOrder.customerName}</strong>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate mt-0.2">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{activeOrder.deliveryAddress}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckAll}
                    className="px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                  >
                    {allItemsChecked ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        Bỏ chọn tất cả
                      </>
                    ) : (
                      <>
                        <CheckSquare className="w-3.5 h-3.5" />
                        Đánh dấu tất cả
                      </>
                    )}
                  </button>
                </div>

                {/* Items Pick Table - Compact High Density */}
                <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                  <table className="w-full text-left text-xs table-compact">
                    <thead className="bg-slate-50/90 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                      <tr>
                        <th className="py-2 px-2 w-8 text-center">Xong</th>
                        <th className="py-2 px-2.5">Ô Kệ Dẫn Đường</th>
                        <th className="py-2 px-2.5">Số Lô (Lot/Batch)</th>
                        <th className="py-2 px-2.5 min-w-[160px]">Tên Sản Phẩm / SKU</th>
                        <th className="py-2 px-2 text-center w-[85px]">SL Cần Nhặt</th>
                        <th className="py-2 px-2 text-center w-[55px]">ĐVT</th>
                        <th className="py-2 px-2.5 text-right min-w-[90px]">Tồn Khả Dụng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeOrder.items.map((it) => {
                        const isDone = !!checkedItems[it.orderItemId];
                        return (
                          <tr
                            key={it.orderItemId}
                            onClick={() => handleToggleItem(it.orderItemId)}
                            className={`cursor-pointer transition-colors ${
                              isDone ? 'bg-emerald-50/50 text-emerald-950' : 'row-hover-compact'
                            }`}
                          >
                            <td className="py-1 px-2 text-center">
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => handleToggleItem(it.orderItemId)}
                                className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>

                            {/* Bin Location */}
                            <td className="py-1 px-2.5">
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-bold text-[11px] border border-indigo-200/60">
                                <Navigation className="w-3 h-3 text-indigo-600" />
                                {it.suggestedBin}
                              </div>
                            </td>

                            {/* Lot */}
                            <td className="py-1 px-2.5 font-mono text-slate-700 font-semibold text-xs">
                              {it.lotNumber}
                            </td>

                            {/* Product */}
                            <td className="py-1 px-2.5">
                              <div className={`font-bold text-xs ${isDone ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                                {it.productName}
                              </div>
                              <div className="font-mono text-[10px] text-slate-400">
                                SKU: {it.sku}
                              </div>
                            </td>

                            {/* Order Qty */}
                            <td className="py-1 px-2 text-center font-bold text-xs text-slate-900 font-mono">
                              {it.orderQty}
                            </td>

                            {/* UoM */}
                            <td className="py-1 px-2 text-center font-semibold text-slate-600 text-[11px]">
                              {it.uom}
                            </td>

                            {/* Available in Lot */}
                            <td className="py-1 px-2.5 text-right font-mono text-slate-600 text-xs">
                              {it.availableInLot} {it.uom}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Confirm Action Bar - Compact */}
                <div className="p-2.5 bg-slate-50/80 rounded-lg border border-slate-200/70 space-y-2">
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider shrink-0">
                      Ghi chú vị trí:
                    </label>
                    <input
                      type="text"
                      placeholder="Ví dụ: Cửa xuất kho số 2, chờ xe 29C-123.45..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full text-xs text-slate-800 bg-white border border-slate-300 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <div className="text-xs text-slate-500">
                      Tiến độ:{' '}
                      <strong className="text-indigo-600 font-bold font-mono">
                        {
                          activeOrder.items.filter((it) => checkedItems[it.orderItemId]).length
                        }{' '}
                        / {activeOrder.items.length} mặt hàng
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmPick}
                      disabled={confirming || !allItemsChecked}
                      className="w-full sm:w-auto px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      {confirming ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <PackageCheck className="w-3.5 h-3.5" />
                      )}
                      Xác Nhận Xuất Kho (STAGED_FOR_DELIVERY)
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl p-8 border border-slate-200/80 shadow-xs text-center text-slate-400 text-xs">
                Chọn một đơn hàng từ danh sách bên trái để bắt đầu nhặt hàng xuất kho.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
