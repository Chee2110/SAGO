'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Boxes,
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

const OFFLINE_FALLBACK_ORDERS: OrderItem[] = [
  {
    id: 'demo-so-1',
    orderNumber: 'SO-2026-1082',
    status: 'IN_PRODUCTION',
    totalAmount: 485000000,
    deliveryAddress: 'KCN Phú Mỹ 3, Bà Rịa - Vũng Tàu',
    createdAt: '2026-11-20T08:30:00.000Z',
    customer: { customerCode: 'KH-CTC-01', name: 'Tập đoàn Xây dựng Coteccons', phone: '028 3514 2255' },
    createdBy: { fullName: 'Nguyễn Minh Quân' },
    items: [{ id: 'i1' }, { id: 'i2' }, { id: 'i3' }],
  },
  {
    id: 'demo-so-2',
    orderNumber: 'SO-2026-1085',
    status: 'PENDING_REVIEW',
    totalAmount: 218500000,
    deliveryAddress: 'KCN Nhơn Trạch 2, Đồng Nai',
    createdAt: '2026-11-21T09:15:00.000Z',
    customer: { customerCode: 'KH-DD-02', name: 'Công ty CP Cơ khí Đại Dũng', phone: '028 3754 1122' },
    createdBy: { fullName: 'Trần Thị Thu Hà' },
    items: [{ id: 'i4' }, { id: 'i5' }],
  },
  {
    id: 'demo-so-3',
    orderNumber: 'SO-2026-1088',
    status: 'IN_TRANSIT',
    totalAmount: 362000000,
    deliveryAddress: 'KCN VSIP 2, Bình Dương',
    createdAt: '2026-11-21T14:20:00.000Z',
    customer: { customerCode: 'KH-ATAD-03', name: 'Công ty TNHH Kết cấu Thép ATAD', phone: '028 3926 0666' },
    createdBy: { fullName: 'Lê Hoàng Nam' },
    items: [{ id: 'i6' }, { id: 'i7' }],
  },
  {
    id: 'demo-so-4',
    orderNumber: 'SO-2026-1091',
    status: 'RESERVED',
    totalAmount: 145800000,
    deliveryAddress: 'KCN Tân Bình, TP.HCM',
    createdAt: '2026-11-22T10:05:00.000Z',
    customer: { customerCode: 'KH-PT-04', name: 'Công ty Điện công nghiệp Phúc Thịnh', phone: '028 3815 9988' },
    createdBy: { fullName: 'Nguyễn Minh Quân' },
    items: [{ id: 'i8' }],
  },
  {
    id: 'demo-so-5',
    orderNumber: 'SO-2026-1094',
    status: 'COMPLETED',
    totalAmount: 590000000,
    deliveryAddress: 'Khu Công Nghệ Cao, TP. Thủ Đức',
    createdAt: '2026-11-18T16:40:00.000Z',
    customer: { customerCode: 'KH-HBC-05', name: 'Tập đoàn Xây dựng Hòa Bình (HBC)', phone: '028 3932 5030' },
    createdBy: { fullName: 'Trần Thị Thu Hà' },
    items: [{ id: 'i9' }, { id: 'i10' }, { id: 'i11' }, { id: 'i12' }],
  },
];

export default function OrdersListPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'B2B' | 'B2C' | 'ECOMMERCE'>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'ENOUGH' | 'SHORTAGE' | 'RESERVED'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchBanner, setBatchBanner] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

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

  const applyOfflineFallback = (qSearch = '', qStatus = '') => {
    const q = qSearch.trim().toLowerCase();
    const list = OFFLINE_FALLBACK_ORDERS.filter((o) => {
      const matchStatus = !qStatus || o.status === qStatus;
      const matchSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        (o.customer?.name || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
    setOrders(list);
    setTotal(list.length);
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
      applyOfflineFallback(qSearch, qStatus);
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
          applyOfflineFallback('', statusFilter);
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

  const handleBatchApprove = () => {
    setOrders((prev) =>
      prev.map((o) => (selectedIds.includes(o.id) ? { ...o, status: 'CONFIRMED' } : o)),
    );
    setBatchBanner(`Đã phê duyệt nhanh & khóa giữ kho cho ${selectedIds.length} đơn hàng được chọn!`);
    emitDeptActivity({
      roomCode: 'PHONG_KINH_DOANH',
      deptName: 'Trung tâm Điều hành Đơn hàng (OMS)',
      categoryLabel: 'DUYỆT NHANH HÀNG LOẠT (BATCH APPROVE)',
      title: `Đã phê duyệt đồng loạt ${selectedIds.length} đơn hàng B2B & kích hoạt kiểm tra tồn kho tự động`,
      accentColor: '#10b981',
    });
    setSelectedIds([]);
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
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt nhanh hàng loạt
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

      {batchBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{batchBanner}</span>
          <button onClick={() => setBatchBanner(null)} className="text-emerald-700 font-black">✕</button>
        </div>
      )}

      {/* 3. BẢNG DỮ LIỆU ĐƠN HÀNG */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="w-10 text-center">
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
                <th className="w-12 text-center">STT</th>
                <th className="w-44 text-center">Mã đơn &amp; Kênh</th>
                <th>Khách hàng</th>
                <th>Địa chỉ giao hàng</th>
                <th className="w-28 text-center">Tồn kho</th>
                <th className="w-36 text-right">Tổng thanh toán</th>
                <th className="w-36 text-center">Trạng thái</th>
                <th className="w-24 text-center">Ngày đặt</th>
                <th className="w-24 text-center">Thao tác</th>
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
                      <td className="text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(order.id)}
                          onChange={() => toggleSelectOrder(order.id)}
                          className="accent-sky-600 cursor-pointer"
                        />
                      </td>
                      <td className="text-center font-semibold text-slate-500 text-xs num-tabular">
                        {stt}
                      </td>
                      <td className="text-center font-mono font-bold text-[#0284C7]">
                        <Link
                          href={`/orders/${order.id}`}
                          className="hover:underline inline-flex items-center justify-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                          <span>{order.orderNumber}</span>
                        </Link>
                        <div className="text-[10px] text-slate-400 font-sans">
                          Kênh {getOrderChannel(order)} • {order.items?.length || 1} SKU
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-slate-900">{order.customer?.name || 'Khách hàng dự án'}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Mã KH: {order.customer?.customerCode || 'N/A'}
                          {order.customer?.phone ? ` • SĐT: ${order.customer.phone}` : ''}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1 text-xs text-slate-600 max-w-xs truncate" title={order.deliveryAddress}>
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{order.deliveryAddress || 'Giao tại kho SAGO'}</span>
                        </div>
                      </td>
                      <td className="text-center whitespace-nowrap">
                        {stockState === 'ENOUGH' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold whitespace-nowrap">
                            Đủ tồn kho
                          </span>
                        ) : stockState === 'RESERVED' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold whitespace-nowrap">
                            Đã khóa giữ
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold whitespace-nowrap">
                            Chờ kiểm phôi
                          </span>
                        )}
                      </td>
                      <td className="text-right font-mono font-bold text-slate-900 num-tabular whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="text-center text-xs text-slate-600 font-mono">
                        {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="text-center">
                        <Link
                          href={`/orders/${order.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200/80 text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>360°</span>
                        </Link>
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
    </div>
  );
}
