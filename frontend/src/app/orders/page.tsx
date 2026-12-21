'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { emitDeptActivity } from '@/lib/deptActivityBus';
import {
  Search,
  Plus,
  Eye,
  RefreshCw,
  FileText,
  Truck,
  Clock,
  Download,
  Layers,
  RotateCcw,
  ShoppingBag,
  DollarSign,
  MapPin,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

interface OrderItem {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  deliveryAddress: string;
  createdAt: string;
  customer?: {
    customerCode: string;
    name: string;
    phone?: string;
  };
  createdBy?: {
    fullName: string;
  };
  items?: Array<{ id: string }>;
}

interface OrdersResponse {
  data: OrderItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Bộ 12 Mã Trạng thái Vòng đời Đơn hàng Chuẩn hóa (100% Tiếng Việt - Hiển thị trên 1 dòng)
const STATUS_BADGES: Record<string, { label: string; className: string; hex: string }> = {
  DRAFT: { label: 'Bản nháp', className: 'bg-slate-100 text-slate-700 border-slate-300', hex: '#94A3B8' },
  PENDING_REVIEW: { label: 'Chờ phê duyệt', className: 'bg-amber-50 text-amber-700 border-amber-300', hex: '#F59E0B' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'bg-blue-50 text-blue-700 border-blue-300', hex: '#3B82F6' },
  STOCK_CHECKING: { label: 'Đang kiểm kho', className: 'bg-purple-50 text-purple-700 border-purple-300', hex: '#8B5CF6' },
  RESERVED: { label: 'Đã khóa giữ kho', className: 'bg-purple-50 text-purple-700 border-purple-300', hex: '#8B5CF6' },
  IN_PRODUCTION: { label: 'Đang sản xuất', className: 'bg-orange-50 text-orange-700 border-orange-300', hex: '#F97316' },
  PRODUCED: { label: 'Đã xong xưởng', className: 'bg-emerald-50 text-emerald-700 border-emerald-300', hex: '#10B981' },
  STAGED: { label: 'Chờ xuất giao', className: 'bg-cyan-50 text-cyan-700 border-cyan-300', hex: '#06B6D4' },
  STAGED_FOR_DELIVERY: { label: 'Chờ xuất giao', className: 'bg-cyan-50 text-cyan-700 border-cyan-300', hex: '#06B6D4' },
  IN_TRANSIT: { label: 'Đang giao hàng', className: 'bg-indigo-50 text-indigo-700 border-indigo-300', hex: '#6366F1' },
  DELIVERED: { label: 'Đã giao hàng', className: 'bg-emerald-50 text-emerald-700 border-emerald-300', hex: '#059669' },
  DELIVERY_FAILED: { label: 'Giao thất bại', className: 'bg-rose-50 text-rose-700 border-rose-300', hex: '#EF4444' },
  COMPLETED: { label: 'Hoàn tất đơn', className: 'bg-blue-950 text-white border-blue-900', hex: '#1E3A8A' },
  CANCELLED: { label: 'Đã hủy đơn', className: 'bg-rose-50 text-rose-700 border-rose-300', hex: '#F43F5E' },
};

const VALID_ORDER_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['PENDING_REVIEW', 'CANCELLED'],
  PENDING_REVIEW: ['CONFIRMED', 'DRAFT', 'CANCELLED'],
  CONFIRMED: ['STOCK_CHECKING', 'IN_PRODUCTION', 'CANCELLED'],
  STOCK_CHECKING: ['IN_PRODUCTION', 'STAGED_FOR_DELIVERY', 'CANCELLED'],
  IN_PRODUCTION: ['PRODUCED', 'CANCELLED'],
  PRODUCED: ['STAGED_FOR_DELIVERY'],
  STAGED_FOR_DELIVERY: ['IN_TRANSIT', 'CANCELLED'],
  IN_TRANSIT: ['DELIVERED', 'DELIVERY_FAILED'],
  DELIVERY_FAILED: ['STAGED_FOR_DELIVERY', 'CANCELLED'],
  DELIVERED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

// Không còn dữ liệu giả offline; luôn hiển thị đúng dữ liệu thật từ PostgreSQL.

function OrdersListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatusParam = searchParams.get('status') || '';

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusParam);
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'B2B' | 'B2C' | 'ECOMMERCE'>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'ENOUGH' | 'SHORTAGE' | 'RESERVED'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchBanner, setBatchBanner] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [reasonModal, setReasonModal] = useState<{
    order: OrderItem;
    targetStatus: string;
    reason: string;
  } | null>(null);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    const urlStatus = searchParams.get('status') || '';
    setStatusFilter((prev) => (prev !== urlStatus ? urlStatus : prev));
  }, [searchParams]);

  const getOrderChannel = (ord: OrderItem): 'B2B' | 'B2C' | 'ECOMMERCE' => {
    const code = ord.orderNumber.toUpperCase();
    if (code.includes('TIKTOK') || code.includes('SHOPEE') || code.includes('EC')) return 'ECOMMERCE';
    if (Number(ord.totalAmount) >= 50000000) return 'B2B';
    return 'B2B';
  };

  const getOrderStockState = (ord: OrderItem): 'ENOUGH' | 'SHORTAGE' | 'RESERVED' => {
    if (ord.status === 'RESERVED' || ord.status === 'IN_PRODUCTION') return 'RESERVED';
    if (ord.status === 'DRAFT' || ord.status === 'PENDING_REVIEW') return 'SHORTAGE';
    return 'ENOUGH';
  };

  const applyEmptyFallback = () => {
    setOrders([]);
    setTotal(0);
  };

  const fetchOrders = async (qSearch = search, qStatus = statusFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (qSearch) params.set('search', qSearch);
      if (qStatus) params.set('status', qStatus);
      params.set('limit', '50');

      const res = await apiFetch<OrdersResponse>(`/orders?${params.toString()}`);
      setOrders(res.data || []);
      setTotal(res.meta?.total || 0);
      setCurrentPage(1);
    } catch {
      applyEmptyFallback();
      setCurrentPage(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    params.set('limit', '50');

    apiFetch<OrdersResponse>(`/orders?${params.toString()}`)
      .then((res) => {
        if (isMounted) {
          setOrders(res.data || []);
          setTotal(res.meta?.total || 0);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          applyEmptyFallback();
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders(search, statusFilter);
  };

  const formatVND = (val: number | string) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);
  };

  const filteredOrders = orders.filter((o) => {
    if (channelFilter !== 'ALL' && getOrderChannel(o) !== channelFilter) return false;
    if (stockFilter !== 'ALL' && getOrderStockState(o) !== stockFilter) return false;
    return true;
  });

  const totalRevenue = filteredOrders.reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
  const inProductionOrTransit = filteredOrders.filter((o) =>
    ['CONFIRMED', 'RESERVED', 'IN_PRODUCTION', 'STAGED', 'STAGED_FOR_DELIVERY', 'IN_TRANSIT'].includes(o.status),
  ).length;
  const completedCount = filteredOrders.filter((o) => o.status === 'DELIVERED' || o.status === 'COMPLETED').length;
  const issueOrPendingCount = filteredOrders.filter((o) =>
    ['DRAFT', 'PENDING_REVIEW', 'CANCELLED', 'DELIVERY_FAILED'].includes(o.status),
  ).length;

  const handleExportCSV = () => {
    if (filteredOrders.length === 0) return;
    const headers = ['STT', 'Mã Đơn Hàng', 'Khách Hàng', 'Mã KH', 'Địa Chỉ Giao', 'Trạng Thái', 'Tổng Tiền (VNĐ)', 'Ngày Tạo'];
    const rows = filteredOrders.map((o, i) => [
      i + 1,
      o.orderNumber,
      `"${(o.customer?.name || '').replace(/"/g, '""')}"`,
      o.customer?.customerCode || '',
      `"${(o.deliveryAddress || '').replace(/"/g, '""')}"`,
      STATUS_BADGES[o.status]?.label || o.status,
      o.totalAmount,
      new Date(o.createdAt).toLocaleDateString('vi-VN'),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SAGO_Danh_Sach_Don_Hang_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSelectOrder = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAllOnPage = () => {
    const pageIds = paginatedOrders.map((o) => o.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const performStatusUpdate = async (order: OrderItem, nextStatus: string, reason?: string) => {
    setUpdatingId(order.id);
    setBatchBanner(null);
    try {
      const updated = await apiFetch<OrderItem>(`/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, reason: reason || undefined }),
      });

      setOrders((prev) => {
        const nextList = prev.map((o) =>
          o.id === order.id ? { ...o, status: updated?.status || nextStatus } : o,
        );
        return statusFilter ? nextList.filter((o) => o.status === statusFilter) : nextList;
      });

      const fromLabel = STATUS_BADGES[order.status]?.label || order.status;
      const toLabel = STATUS_BADGES[nextStatus]?.label || nextStatus;
      setBatchBanner({
        type: 'success',
        text: `Đã cập nhật đơn ${order.orderNumber}: ${fromLabel} → ${toLabel} (đã lưu PostgreSQL).`,
      });
      emitDeptActivity({
        roomCode: 'PHONG_KINH_DOANH',
        deptName: 'Trung tâm Điều hành Đơn hàng (OMS)',
        categoryLabel: 'CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG',
        title: `Đơn ${order.orderNumber}: ${fromLabel} → ${toLabel}`,
        accentColor: STATUS_BADGES[nextStatus]?.hex || '#0284C7',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái đơn hàng.';
      setBatchBanner({
        type: 'error',
        text: `Lỗi đổi trạng thái đơn ${order.orderNumber}: ${msg}`,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const requestStatusChange = (order: OrderItem, nextStatus: string) => {
    if (!nextStatus || nextStatus === order.status) return;
    if (nextStatus === 'CANCELLED' || (order.status === 'PENDING_REVIEW' && nextStatus === 'DRAFT')) {
      setReasonModal({
        order,
        targetStatus: nextStatus,
        reason:
          nextStatus === 'DRAFT'
            ? 'Cần kiểm tra lại giá / chiết khấu trước khi duyệt.'
            : 'Khách hàng yêu cầu hủy đơn.',
      });
      return;
    }
    performStatusUpdate(order, nextStatus);
  };

  const handleBatchApprove = async () => {
    const selectedOrders = orders.filter((o) => selectedIds.includes(o.id));
    const eligible = selectedOrders.filter((o) => o.status === 'PENDING_REVIEW');
    const skippedCount = selectedOrders.length - eligible.length;

    if (eligible.length === 0) {
      setBatchBanner({
        type: 'warning',
        text: `Không có đơn nào ở trạng thái "Chờ phê duyệt" trong ${selectedOrders.length} đơn đã chọn.`,
      });
      return;
    }

    setBatchBusy(true);
    setBatchBanner(null);
    const results = await Promise.allSettled(
      eligible.map((ord) =>
        apiFetch<OrderItem>(`/orders/${ord.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'CONFIRMED',
            reason: 'Phê duyệt nhanh hàng loạt từ bảng danh sách đơn hàng',
          }),
        }),
      ),
    );

    const okCount = results.filter((r) => r.status === 'fulfilled').length;
    const failedResults = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    const failCount = failedResults.length;
    const firstErr =
      failCount > 0 && failedResults[0].reason instanceof Error
        ? failedResults[0].reason.message
        : '';

    setSelectedIds([]);
    setBatchBusy(false);
    await fetchOrders(search, statusFilter);

    if (failCount === 0) {
      setBatchBanner({
        type: 'success',
        text: `Đã phê duyệt thật ${okCount} đơn hàng (đã lưu PostgreSQL)${skippedCount > 0 ? ` • Bỏ qua ${skippedCount} đơn không ở trạng thái Chờ phê duyệt` : ''}.`,
      });
    } else {
      setBatchBanner({
        type: okCount > 0 ? 'warning' : 'error',
        text: `Phê duyệt xong: ${okCount} thành công • ${failCount} lỗi${skippedCount > 0 ? ` • ${skippedCount} bỏ qua` : ''}${firstErr ? ` — ${firstErr}` : ''}.`,
      });
    }

    if (okCount > 0) {
      emitDeptActivity({
        roomCode: 'PHONG_KINH_DOANH',
        deptName: 'Trung tâm Điều hành Đơn hàng (OMS)',
        categoryLabel: 'DUYỆT NHANH HÀNG LOẠT (BATCH APPROVE)',
        title: `Đã phê duyệt ${okCount} đơn hàng & lưu PostgreSQL`,
        accentColor: '#10b981',
      });
    }
  };

  return (
    <div className="p-4 space-y-3.5 max-w-[1650px] mx-auto">
      {/* 1. 4 Ô KPI TỔNG QUAN NGANG */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng số đơn hàng
            </p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight num-tabular">
              {filteredOrders.length} <span className="text-xs font-medium text-slate-500">đơn</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Đang chạy: <strong className="text-[#0284C7]">{inProductionOrTransit}</strong> • Hoàn tất: <strong className="text-emerald-600">{completedCount}</strong>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#0284C7] shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng giá trị đơn hàng
            </p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 leading-tight num-tabular truncate">
              {formatVND(totalRevenue)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Toàn bộ doanh số theo bộ lọc hiện tại
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Đang sản xuất &amp; Giao hàng
            </p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5 leading-tight num-tabular">
              {inProductionOrTransit} <span className="text-xs font-medium text-slate-500">đơn đang chạy</span>
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5 truncate">
              Đồng bộ trực tiếp với Nhà máy &amp; Đội xe TMS
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wide truncate">
              Chờ duyệt &amp; Cần xử lý
            </p>
            <p className="text-xl font-bold text-amber-600 mt-0.5 leading-tight num-tabular">
              {issueOrPendingCount} <span className="text-xs font-medium text-slate-500">đơn</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Bao gồm đơn nháp AI PO, chờ duyệt &amp; sự cố
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. THANH CÔNG CỤ ĐA BỘ LỌC TRÊN CÙNG 1 DÒNG (Single-Row Compact Multi-Filter Bar) */}
      <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto scrollbar-none">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 min-w-0 gap-1.5 items-center flex-nowrap">
          <div className="relative flex-1 min-w-[155px] max-w-[235px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn (#SO-...), tên KH..."
              className="w-full h-[30px] pl-7 pr-2.5 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[30px] w-[162px] px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer truncate shrink-0"
          >
            <option value="">Trạng thái: Tất cả ({total || orders.length})</option>
            <option value="DRAFT">1. Bản nháp</option>
            <option value="PENDING_REVIEW">2. Chờ phê duyệt</option>
            <option value="CONFIRMED">3. Đã xác nhận</option>
            <option value="STOCK_CHECKING">4. Đang kiểm kho</option>
            <option value="IN_PRODUCTION">5. Đang sản xuất</option>
            <option value="PRODUCED">6. Đã xong xưởng</option>
            <option value="STAGED_FOR_DELIVERY">7. Chờ xuất giao</option>
            <option value="IN_TRANSIT">8. Đang giao hàng</option>
            <option value="DELIVERED">9. Đã giao hàng</option>
            <option value="DELIVERY_FAILED">10. Giao thất bại</option>
            <option value="COMPLETED">11. Hoàn tất đơn</option>
            <option value="CANCELLED">12. Đã hủy đơn</option>
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as 'ALL' | 'B2B' | 'B2C' | 'ECOMMERCE')}
            className="h-[30px] w-[132px] px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer truncate shrink-0"
          >
            <option value="ALL">Kênh bán: Tất cả</option>
            <option value="B2B">Dự án &amp; Đại lý B2B</option>
            <option value="B2C">Bán lẻ B2C</option>
            <option value="ECOMMERCE">Sàn thương mại điện tử</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'ALL' | 'ENOUGH' | 'SHORTAGE' | 'RESERVED')}
            className="h-[30px] w-[134px] px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer truncate shrink-0"
          >
            <option value="ALL">Tồn kho: Tất cả</option>
            <option value="ENOUGH">Đủ tồn khả dụng</option>
            <option value="RESERVED">Đã khóa giữ kho</option>
            <option value="SHORTAGE">Chờ kiểm phôi</option>
          </select>

          <button
            type="submit"
            className="h-[30px] px-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11.5px] font-semibold transition cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            Lọc
          </button>

          {(search || statusFilter || channelFilter !== 'ALL' || stockFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setChannelFilter('ALL');
                setStockFilter('ALL');
                fetchOrders('', '');
              }}
              className="h-[30px] px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa</span>
            </button>
          )}
        </form>

        {/* Cụm nút thao tác bên phải */}
        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="h-[30px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-700 flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#2563EB]' : 'text-slate-400'}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="h-[30px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-700 flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          <Link
            href="/orders/split-merge"
            className="h-[30px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-700 flex items-center gap-1 transition shrink-0 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Tách / Gộp đơn</span>
          </Link>

          <Link
            href="/orders/create"
            className="h-[30px] px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11.5px] font-semibold flex items-center gap-1 shadow-2xs transition shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo đơn hàng mới</span>
          </Link>
        </div>
      </div>

      {/* Thanh Batch Actions khi người dùng tích chọn nhiều đơn */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-md">
          <div className="font-bold">
            Đã chọn <span className="text-sky-400 font-mono">{selectedIds.length}</span> đơn hàng để thao tác hàng loạt (Batch Actions):
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBatchApprove}
              disabled={batchBusy}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {batchBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Duyệt nhanh hàng loạt
            </button>
            <button
              type="button"
              onClick={() => router.push('/trips/create')}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" /> Gom vào Chuyến xe vận chuyển (TMS)
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Xuất Excel các đơn đã chọn
            </button>
          </div>
        </div>
      )}

      {statusFilter === 'PENDING_REVIEW' && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Đang lọc danh sách <strong>Duyệt đơn hàng (Chờ phê duyệt)</strong> — bấm nút <strong>Duyệt</strong> / <strong>Từ chối</strong> hoặc đổi trực tiếp ở cột <strong>Trạng thái</strong>.
            </span>
          </div>
          <Link
            href="/orders"
            className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 font-bold transition whitespace-nowrap"
          >
            Xem tất cả đơn
          </Link>
        </div>
      )}

      {batchBanner && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            batchBanner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : batchBanner.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {batchBanner.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{batchBanner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBatchBanner(null)}
            className="font-black px-1.5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. BẢNG DỮ LIỆU ĐƠN HÀNG */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-[11.5px]">
            <thead>
              <tr>
                <th className="w-[34px] text-center !px-1">
                  <input
                    type="checkbox"
                    checked={
                      paginatedOrders.length > 0 &&
                      paginatedOrders.every((o) => selectedIds.includes(o.id))
                    }
                    onChange={toggleSelectAllOnPage}
                    className="accent-sky-600 cursor-pointer"
                  />
                </th>
                <th className="w-[40px] text-center !px-1">STT</th>
                <th className="w-[120px] text-center !px-1">Mã đơn</th>
                <th className="w-[160px] !px-1.5">Khách hàng</th>
                <th className="!px-1.5">Giao đến</th>
                <th className="w-[78px] text-center !px-1">Kho</th>
                <th className="w-[98px] text-right !px-1.5">Giá trị</th>
                <th className="w-[124px] text-center !px-1">Trạng thái</th>
                <th className="w-[80px] text-center !px-1">Ngày</th>
                <th className="w-[144px] text-center !px-1">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 text-xs">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#0284C7] mb-2" />
                    <p>Đang tải danh sách đơn hàng...</p>
                  </td>
                </tr>
              ) : paginatedOrders.length > 0 ? (
                paginatedOrders.map((order, idx) => {
                  const badge = STATUS_BADGES[order.status] || {
                    label: order.status,
                    className: 'bg-slate-100 text-slate-700 border-slate-300',
                  };
                  const stt = (currentPage - 1) * pageSize + idx + 1;
                  const stockState = getOrderStockState(order);

                  return (
                    <tr key={order.id}>
                      <td className="text-center !px-1">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(order.id)}
                          onChange={() => toggleSelectOrder(order.id)}
                          className="accent-sky-600 cursor-pointer"
                        />
                      </td>
                      <td className="text-center font-semibold text-slate-500 text-xs num-tabular !px-1">
                        {stt}
                      </td>
                      <td className="text-center font-mono font-bold text-[#0284C7] !px-1 whitespace-nowrap">
                        <Link
                          href={`/orders/${order.id}`}
                          className="hover:underline inline-flex items-center justify-center gap-0.5 text-[11px] whitespace-nowrap"
                        >
                          <FileText className="w-3 h-3 text-[#0284C7] shrink-0" />
                          <span>{order.orderNumber}</span>
                        </Link>
                        <div className="text-[10px] text-slate-400 font-sans">
                          {getOrderChannel(order)} • {order.items?.length || 1} SKU
                        </div>
                      </td>
                      <td className="!px-2">
                        <div className="font-semibold text-slate-900 text-[11.5px] leading-snug line-clamp-2" title={order.customer?.name}>
                          {order.customer?.name || 'Khách hàng dự án'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {order.customer?.customerCode || 'N/A'}
                          {order.customer?.phone ? ` • ${order.customer.phone}` : ''}
                        </div>
                      </td>
                      <td className="!px-2">
                        <div className="flex items-center gap-1 text-[11px] text-slate-600 truncate" title={order.deliveryAddress}>
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{order.deliveryAddress || 'Giao tại kho SAGO'}</span>
                        </div>
                      </td>
                      <td className="text-center whitespace-nowrap !px-1">
                        {stockState === 'ENOUGH' ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold whitespace-nowrap">
                            Đủ tồn
                          </span>
                        ) : stockState === 'RESERVED' ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold whitespace-nowrap">
                            Giữ kho
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold whitespace-nowrap">
                            Kiểm phôi
                          </span>
                        )}
                      </td>
                      <td className="text-right font-mono font-bold text-slate-900 num-tabular whitespace-nowrap !px-1.5 text-[11px]">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="text-center whitespace-nowrap !px-1">
                        {(() => {
                          const nextOptions = VALID_ORDER_TRANSITIONS[order.status] || [];
                          const isBusy = updatingId === order.id;
                          if (nextOptions.length === 0) {
                            return (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-semibold border whitespace-nowrap ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            );
                          }
                          return (
                            <div className="inline-flex items-center gap-0.5 justify-center max-w-full">
                              <select
                                aria-label={`Đổi trạng thái đơn ${order.orderNumber}`}
                                value={order.status}
                                disabled={isBusy}
                                onChange={(e) => requestStatusChange(order, e.target.value)}
                                className={`h-7 max-w-[122px] px-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400/40 disabled:opacity-60 ${badge.className}`}
                              >
                                <option value={order.status}>{badge.label}</option>
                                {nextOptions.map((st) => (
                                  <option key={st} value={st}>
                                    → {STATUS_BADGES[st]?.label || st}
                                  </option>
                                ))}
                              </select>
                              {isBusy && <Loader2 className="w-3 h-3 animate-spin text-blue-600 shrink-0" />}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="text-center text-[10.5px] text-slate-600 font-mono !px-1 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="text-center whitespace-nowrap !px-1">
                        <div className="inline-flex items-center justify-center gap-1">
                          {order.status === 'PENDING_REVIEW' && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() =>
                                  performStatusUpdate(
                                    order,
                                    'CONFIRMED',
                                    'Phê duyệt đơn nhanh ngay trên bảng /orders',
                                  )
                                }
                                title="Phê duyệt đơn này"
                                className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10.5px] font-bold transition cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Duyệt</span>
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => requestStatusChange(order, 'DRAFT')}
                                title="Từ chối duyệt (trả về Bản nháp)"
                                className="inline-flex items-center px-1.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 disabled:opacity-50 text-amber-900 border border-amber-300 text-[10.5px] font-bold transition cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                              </button>
                            </>
                          )}
                          <Link
                            href={`/orders/${order.id}`}
                            title="Xem chi tiết 360°"
                            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200/80 text-[10.5px] font-semibold transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {order.status !== 'PENDING_REVIEW' && <span>360°</span>}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">Chưa có đơn hàng nào phù hợp</p>
                    <p className="text-xs text-slate-400 mt-1">Bấm &quot;Tạo đơn hàng mới&quot; để lập đơn hoặc tải file PDF PO</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Thanh phân trang cuối bảng */}
        <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            Hiển thị <strong>{paginatedOrders.length}</strong> trên tổng số <strong>{filteredOrders.length}</strong> đơn hàng
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Trước
            </button>
            <span className="px-2.5 py-1 font-semibold text-slate-800">
              Trang {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
      {/* Modal nhập lý do khi Từ chối duyệt hoặc Hủy đơn */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {reasonModal.targetStatus === 'DRAFT'
                  ? `Từ chối duyệt đơn ${reasonModal.order.orderNumber}`
                  : `Hủy đơn hàng ${reasonModal.order.orderNumber}`}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {reasonModal.targetStatus === 'DRAFT'
                  ? 'Đơn sẽ quay về Bản nháp để Kinh doanh chỉnh sửa lại. Vui lòng nhập lý do:'
                  : 'Hệ thống sẽ giải phóng tồn kho giữ (nếu có) và ghi nhật ký. Vui lòng nhập lý do:'}
              </p>
            </div>
            <textarea
              rows={3}
              value={reasonModal.reason}
              onChange={(e) => setReasonModal({ ...reasonModal, reason: e.target.value })}
              placeholder="Nhập lý do..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { order, targetStatus, reason } = reasonModal;
                  setReasonModal(null);
                  await performStatusUpdate(order, targetStatus, reason.trim());
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer ${
                  reasonModal.targetStatus === 'DRAFT'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {reasonModal.targetStatus === 'DRAFT' ? 'Xác nhận từ chối' : 'Xác nhận hủy đơn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersListPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs font-medium text-slate-500">
          Đang tải danh sách đơn hàng...
        </div>
      }
    >
      <OrdersListContent />
    </Suspense>
  );
}
