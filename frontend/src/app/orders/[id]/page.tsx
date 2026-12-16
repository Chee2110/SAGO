'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Phone,
  Calendar,
  RefreshCw,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Building2,
  Split,
  FileCheck,
  Send,
  Boxes,
  CheckCheck,
  Loader2,
  Cpu,
  FileText,
  History,
  Download,
} from 'lucide-react';

interface OrderItemDetail {
  id: string;
  itemId?: string | null;
  productName: string;
  orderQty: number;
  uom: string;
  unitPrice: number;
  lineTotal: number;
  technicalSpecs?: Record<string, unknown> | null;
  item?: {
    sku: string;
    name: string;
    primaryUom: string;
    secondaryUom: string;
    conversionRatio: number;
  } | null;
}

interface PodRecordDetail {
  id: string;
  photoUrl: string;
  signatureUrl?: string | null;
  otpCode?: string | null;
  isOtpVerified: boolean;
  gpsLat?: number | null;
  gpsLng?: number | null;
  submittedAt: string;
  notes?: string | null;
}

interface TripStopDetail {
  id: string;
  stopOrder: number;
  customerName: string;
  address: string;
  status: string;
  trip?: {
    id: string;
    tripNumber: string;
    vehiclePlate?: string;
    driver?: {
      fullName: string;
      phone?: string | null;
    } | null;
  } | null;
  podRecord?: PodRecordDetail | null;
}

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  depositRequired: number;
  depositPaid: number;
  deliveryAddress: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  slaDeliveryDate?: string | null;
  createdAt: string;
  customFields?: Record<string, unknown> | null;
  customer?: {
    id: string;
    customerCode: string;
    name: string;
    phone: string;
    creditLimit?: number;
    currentDebt?: number;
  } | null;
  createdBy?: {
    id: string;
    fullName: string;
    email: string;
    phone?: string | null;
    roleCode: string;
  } | null;
  items: OrderItemDetail[];
  tripStops?: TripStopDetail[];
}

type Order360Tab = 'TAB_BOM' | 'TAB_WMS' | 'TAB_MES' | 'TAB_TMS_POD' | 'TAB_DOCS' | 'TAB_AUDIT';

const LIFECYCLE_STAGES: Array<{ code: string; name: string; targetTab: Order360Tab; hex: string }> = [
  { code: 'DRAFT', name: '1. Bản nháp', targetTab: 'TAB_BOM', hex: '#94A3B8' },
  { code: 'PENDING_REVIEW', name: '2. Chờ phê duyệt', targetTab: 'TAB_BOM', hex: '#F59E0B' },
  { code: 'CONFIRMED', name: '3. Đã xác nhận', targetTab: 'TAB_DOCS', hex: '#3B82F6' },
  { code: 'STOCK_CHECKING', name: '4. Đang kiểm kho', targetTab: 'TAB_WMS', hex: '#8B5CF6' },
  { code: 'IN_PRODUCTION', name: '5. Đang sản xuất', targetTab: 'TAB_MES', hex: '#F97316' },
  { code: 'PRODUCED', name: '6. Đã xong xưởng', targetTab: 'TAB_MES', hex: '#10B981' },
  { code: 'STAGED_FOR_DELIVERY', name: '7. Chờ xuất giao', targetTab: 'TAB_WMS', hex: '#06B6D4' },
  { code: 'IN_TRANSIT', name: '8. Đang giao hàng', targetTab: 'TAB_TMS_POD', hex: '#6366F1' },
  { code: 'DELIVERED', name: '9. Đã giao hàng', targetTab: 'TAB_TMS_POD', hex: '#059669' },
  { code: 'DELIVERY_FAILED', name: '10. Giao thất bại', targetTab: 'TAB_TMS_POD', hex: '#EF4444' },
  { code: 'COMPLETED', name: '11. Hoàn tất đơn', targetTab: 'TAB_AUDIT', hex: '#1E3A8A' },
  { code: 'CANCELLED', name: '12. Đã hủy đơn', targetTab: 'TAB_AUDIT', hex: '#F43F5E' },
];

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Order360Tab>('TAB_BOM');

  const fetchOrder = useCallback(async () => {
    const orderId = params?.id;
    if (!orderId) return;
    try {
      setLoading(true);
      const data = await apiFetch<OrderDetail>(`/orders/${orderId}`);
      setOrder(data);
    } catch (err: unknown) {
      console.error('Failed to load order:', err);
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    const orderId = params?.id;
    if (!orderId) return;
    let ignore = false;
    apiFetch<OrderDetail>(`/orders/${orderId}`)
      .then((data) => {
        if (!ignore) {
          setOrder(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        console.error('Failed to load order:', err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [params?.id]);

  const handleUpdateStatus = async (nextStatus: string, reason?: string) => {
    if (!order) return;
    try {
      setUpdatingStatus(true);
      setStatusError(null);
      await apiFetch(`/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          reason: reason || `Chuyển trạng thái sang ${nextStatus}`,
        }),
      });
      setStatusSuccess(`Đã chuyển trạng thái đơn sang ${nextStatus}!`);
      setTimeout(() => setStatusSuccess(null), 3000);
      fetchOrder();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể chuyển trạng thái';
      setStatusError(message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
        <span>Đang tải thông tin chi tiết đơn hàng 360°...</span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="py-20 text-center text-slate-500">
        <p className="text-sm font-semibold">Không tìm thấy đơn hàng này</p>
        <Link
          href="/orders"
          className="text-xs text-indigo-600 font-bold hover:underline mt-2 inline-block"
        >
          ← Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const currentStageIndex = LIFECYCLE_STAGES.findIndex((s) => s.code === order.status);

  return (
    <div className="min-h-screen text-slate-800 pb-10">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-6 pt-4 space-y-3.5">
        {/* Header Summary */}
        <div className="bg-white rounded-xl border border-slate-200/90 px-4 py-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              href="/orders"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-slate-200/80"
              title="Quay lại danh sách đơn hàng"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm text-[#0284C7]">
                {order.orderNumber}
              </span>
              <span className="text-xs text-slate-300">•</span>
              <span className="text-xs text-slate-600 font-semibold">
                Trang 2.6 — Hồ sơ Đơn hàng &amp; Theo dõi Tiến độ 360° (6 Phòng ban)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/orders/split-merge?tab=split&orderId=${order.id}`}
              className="px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-all shadow-2xs flex items-center gap-1.5"
            >
              <Split className="w-3.5 h-3.5 text-[#0284C7]" />
              Tách Đơn
            </Link>

            {order.status === 'DRAFT' && (
              <button
                onClick={() => handleUpdateStatus('PENDING_REVIEW', 'Gửi duyệt')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {updatingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Gửi Duyệt Đơn
              </button>
            )}

            {order.status === 'PENDING_REVIEW' && (
              <>
                <button
                  onClick={() =>
                    handleUpdateStatus(
                      'CONFIRMED',
                      'Phê duyệt đơn & Khóa Snapshot giá (isLocked = TRUE)',
                    )
                  }
                  disabled={updatingStatus}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {updatingStatus ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Phê Duyệt Đơn
                </button>
                <button
                  onClick={() => {
                    const rejectComment = prompt(
                      'Nhập biên bản lý do từ chối duyệt (Đơn sẽ quay về Bản nháp, mở khóa chỉnh sửa & giải phóng hàng giữ kho):',
                      'Biên lợi nhuận thấp hơn 15%, đề nghị Kinh doanh đàm phán lại đơn giá hoặc giảm chiết khấu.',
                    );
                    if (rejectComment !== null) {
                      handleUpdateStatus(
                        'DRAFT',
                        `[TỪ CHỐI DUYỆT]: ${rejectComment} (Đã mở khóa chỉnh sửa & giải phóng tồn giữ kho)`,
                      );
                    }
                  }}
                  disabled={updatingStatus}
                  className="px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  Từ Chối Duyệt (Về Bản nháp)
                </button>
              </>
            )}

            {order.status === 'CONFIRMED' && (
              <button
                onClick={() => handleUpdateStatus('STOCK_CHECKING', 'Tự động kiểm tra tồn kho phôi liệu')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#8B5CF6] hover:bg-purple-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {updatingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Boxes className="w-3.5 h-3.5" />}
                Kiểm Kho &amp; Khóa Tồn
              </button>
            )}

            {order.status === 'STOCK_CHECKING' && (
              <button
                onClick={() => handleUpdateStatus('IN_PRODUCTION', 'Phát hành Lệnh sản xuất cho xưởng')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#F97316] hover:bg-orange-600 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                Phát Hành Lệnh Sản Xuất
              </button>
            )}

            {order.status === 'IN_PRODUCTION' && (
              <button
                onClick={() => handleUpdateStatus('PRODUCED', 'Hoàn thành gia công xưởng & Nghiệm thu đạt chuẩn')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#10B981] hover:bg-emerald-600 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Nghiệm Thu Xong Xưởng
              </button>
            )}

            {order.status === 'PRODUCED' && (
              <button
                onClick={() => handleUpdateStatus('STAGED_FOR_DELIVERY', 'Đã tạo phiếu nhặt hàng & đóng gói chờ xếp xe')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-[#06B6D4] hover:bg-cyan-600 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Sẵn Sàng Xuất Giao
              </button>
            )}

            {order.status === 'STAGED_FOR_DELIVERY' && (
              <button
                onClick={() => handleUpdateStatus('IN_TRANSIT', 'Xếp xe bắt đầu giao')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                Bắt Đầu Vận Chuyển
              </button>
            )}

            {order.status === 'IN_TRANSIT' && (
              <>
                <button
                  onClick={() => handleUpdateStatus('DELIVERED', 'Khách đã nhận đủ và ký biên bản bàn giao')}
                  disabled={updatingStatus}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Xác Nhận Đã Giao
                </button>
                <button
                  onClick={() => handleUpdateStatus('DELIVERY_FAILED', 'Khách vắng mặt / Sai hẹn - Nhập kho tạm xếp chuyến lại')}
                  disabled={updatingStatus}
                  className="px-2.5 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-lg transition-all cursor-pointer"
                >
                  Báo Giao Thất Bại
                </button>
              </>
            )}

            {order.status === 'DELIVERY_FAILED' && (
              <button
                onClick={() => handleUpdateStatus('STAGED_FOR_DELIVERY', 'Đã nhập kho tạm & xếp chuyến giao lại')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 rounded-lg transition-all cursor-pointer"
              >
                Xếp Chuyến Giao Lại
              </button>
            )}

            {order.status === 'DELIVERED' && (
              <button
                onClick={() => handleUpdateStatus('COMPLETED', 'Quyết toán và đóng đơn')}
                disabled={updatingStatus}
                className="px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <FileCheck className="w-3.5 h-3.5" />
                Hoàn Tất &amp; Đóng Đơn
              </button>
            )}

            {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && order.status !== 'DELIVERED' && (
              <button
                onClick={() => {
                  const reason = prompt('Nhập lý do hủy đơn:');
                  if (reason !== null) {
                    handleUpdateStatus('CANCELLED', reason || 'Hủy đơn theo yêu cầu');
                  }
                }}
                disabled={updatingStatus}
                className="px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-lg transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
              >
                <span>Hủy Đơn</span>
              </button>
            )}
          </div>
        </div>

        {statusError && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{statusError}</span>
          </div>
        )}

        {statusSuccess && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-800 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusSuccess}</span>
          </div>
        )}

        {/* Horizontal Lifecycle Stepper (Click step to jump to corresponding Tab) */}
        <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-600 uppercase tracking-wider text-[11px]">
              Dải tiến trình Vòng đời Đơn hàng (Nhấn vào bước bất kỳ để mở Tab chứng từ tương ứng):
            </span>
            <span className="font-bold text-xs px-2.5 py-0.5 rounded-lg border text-indigo-700 bg-indigo-50 border-indigo-200 whitespace-nowrap">
              {LIFECYCLE_STAGES.find((s) => s.code === order.status)?.name.replace(/^\d+\.\s*/, '') || 'Đang xử lý'}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex items-center min-w-[760px] justify-between relative py-1">
              {LIFECYCLE_STAGES.map((stg, idx) => {
                const isPassed = currentStageIndex >= idx;
                const isCurrent = stg.code === order.status;

                return (
                  <button
                    key={stg.code}
                    type="button"
                    onClick={() => setActiveTab(stg.targetTab)}
                    className="flex flex-col items-center relative z-10 flex-1 cursor-pointer group"
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all group-hover:scale-110 ${
                        isCurrent
                          ? 'bg-indigo-600 text-white ring-3 ring-indigo-200 shadow-xs'
                          : isPassed
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isPassed && !isCurrent ? '✓' : idx + 1}
                    </div>
                    <span
                      className={`text-[10px] mt-1 font-semibold text-center truncate max-w-[75px] ${
                        isCurrent
                          ? 'text-indigo-600 font-bold'
                          : isPassed
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {stg.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 360° SUMMARY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              Hồ Sơ Đối Tác &amp; Thương Mại
            </h3>
            <div>
              <div className="text-sm font-bold text-slate-900">{order.customer?.name}</div>
              <div className="text-[11px] text-slate-400 font-mono">
                Mã KH: {order.customer?.customerCode}
              </div>
            </div>
            <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2">
              <div className="flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{order.customer?.phone}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <User className="w-3 h-3 text-slate-400" />
                <span>Phụ trách: <strong>{order.createdBy?.fullName}</strong></span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              Địa Chỉ Giao &amp; Cam Kết SLA
            </h3>
            <div className="text-xs text-slate-700 leading-snug line-clamp-2">
              {order.deliveryAddress}
            </div>
            <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-amber-500" />
                <span>
                  Hạn chót SLA:{' '}
                  <strong className="text-slate-900 font-mono">
                    {order.slaDeliveryDate
                      ? new Date(order.slaDeliveryDate).toLocaleDateString('vi-VN')
                      : '48h tiêu chuẩn'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>Tạo lúc: {new Date(order.createdAt).toLocaleString('vi-VN')}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-indigo-600" />
              Tổng Giá Trị &amp; Thanh Toán
            </h3>
            <div>
              <div className="text-[11px] text-slate-400">Tổng giá trị đơn hàng:</div>
              <div className="text-xl font-black text-indigo-600 font-mono">
                {Number(order.totalAmount).toLocaleString('vi-VN')} đ
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
              <span>Đã thanh toán / cọc:</span>
              <span className="font-bold text-slate-700 font-mono">
                {Number(order.depositPaid).toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>
        </div>

        {/* 6-TAB NAVIGATION BAR (Theo chuẩn Sitemap Trang 2.6) */}
        <div className="bg-white rounded-xl p-1.5 border border-slate-200/90 shadow-2xs flex flex-wrap gap-1.5">
          {[
            { id: 'TAB_BOM', label: 'Tab 1: Dòng hàng & Định mức BOM', icon: Boxes },
            { id: 'TAB_WMS', label: 'Tab 2: Tồn kho & Pick-list Xuất', icon: CheckCheck },
            { id: 'TAB_MES', label: 'Tab 3: Tiến độ Sản xuất (MES)', icon: Cpu },
            { id: 'TAB_TMS_POD', label: 'Tab 4: Vận chuyển & POD Điện tử', icon: Truck },
            { id: 'TAB_DOCS', label: 'Tab 5: Chứng từ, VAT & CO/CQ', icon: FileText },
            { id: 'TAB_AUDIT', label: 'Tab 6: Lịch sử Thay đổi (Audit Trail)', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as Order360Tab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: DÒNG HÀNG & ĐỊNH MỨC BOM */}
        {activeTab === 'TAB_BOM' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Boxes className="w-4 h-4 text-indigo-600" />
                Tab 1 — Bảng Kê Chi Tiết Hàng Hóa &amp; Định Mức BOM ({order.items.length} mặt hàng)
              </h2>
              <Link
                href="/drawings/BV-CK-2026-08/review"
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                Mở Bản vẽ CAD &amp; Dual-Screen BOM →
              </Link>
            </div>

            <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
              <table className="w-full text-left text-xs table-compact">
                <thead className="bg-slate-50/90 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                  <tr>
                    <th className="py-2 px-2.5 w-8">#</th>
                    <th className="py-2 px-2.5 min-w-[200px]">Tên Hàng Hóa / SKU</th>
                    <th className="py-2 px-2 w-[80px] text-center">Số Lượng</th>
                    <th className="py-2 px-2 w-[60px] text-center">ĐVT</th>
                    <th className="py-2 px-2.5 text-center">Trạng Thái Vật Tư</th>
                    <th className="py-2 px-2.5 min-w-[120px] text-right">Đơn Giá</th>
                    <th className="py-2 px-2.5 min-w-[130px] text-right">Thành Tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((it, idx) => (
                    <tr key={it.id} className="row-hover-compact transition-colors">
                      <td className="py-2 px-2.5 text-[11px] text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2 px-2.5">
                        <div className="font-bold text-slate-900 text-xs">{it.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          SKU: {it.item?.sku || `SKU-MTO-0${idx + 1}`} • Bản vẽ: BV-CK-2026-08
                        </div>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800 font-mono">
                        {it.orderQty}
                      </td>
                      <td className="py-2 px-2 text-center font-semibold text-slate-500 text-[11px]">
                        {it.uom}
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          Có sẵn tại Kho Tổng
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono text-slate-700">
                        {Number(it.unitPrice).toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">
                        {Number(it.lineTotal).toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: TỒN KHO & ĐIỀU PHỐI XUẤT HÀNG */}
        {activeTab === 'TAB_WMS' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 uppercase tracking-wider">
                Tab 2 — Tình Trạng Khóa Giữ Kho (Reserved Qty), Vị Trí Ô Kệ &amp; Pick-list
              </h2>
              <Link href="/inventory/outbound" className="text-sky-600 font-bold hover:underline">
                Mở Phiếu Xuất Kho Pick-list →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">Mã Phiếu Nhặt Hàng (Pick-list)</div>
                <div className="font-mono font-black text-sm text-slate-900 mt-1">PICK-2026-0892</div>
                <div className="text-emerald-600 font-bold mt-1">Đã khóa giữ 100% tồn kho (`reserved_qty`)</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">Vị trí Ô kệ Chỉ định (Bin Location)</div>
                <div className="font-mono font-black text-sm text-indigo-700 mt-1">WH-MAIN • Kệ A02-B03</div>
                <div className="text-slate-600 mt-1">Số Lô xuất: LOT-2603-A01 (FIFO)</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-semibold">Đối soát Cân Dual UoM</div>
                <div className="font-mono font-black text-sm text-slate-900 mt-1">4,250 Kg (Dung sai +0.1%)</div>
                <div className="text-slate-600 mt-1">Thủ kho phụ trách: Đặng Quốc Khánh</div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TIẾN ĐỘ SẢN XUẤT MES */}
        {activeTab === 'TAB_MES' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 uppercase tracking-wider">
                Tab 3 — Theo Dõi Lệnh Sản Xuất Xưởng (MES Work Order Tracking)
              </h2>
              <Link href="/manufacturing/orders/MO-2026-0102" className="text-purple-600 font-bold hover:underline">
                Xem Chi tiết Lệnh MO-2026-0102 →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {[
                { step: '10. Cắt Laser CNC 12kW', pct: 100, status: 'Hoàn thành (FAI Đạt)' },
                { step: '20. Chấn Định Hình CNC Amada', pct: 100, status: 'Hoàn thành' },
                { step: '30. Hàn Kết Cấu MIG/TIG', pct: 85, status: 'Đang chạy tại Chuyền Hàn 02' },
                { step: '40. Sơn Tĩnh Điện & OQC', pct: 40, status: 'Đang vào buồng sơn' },
              ].map((st) => (
                <div key={st.step} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="font-bold text-slate-900">{st.step}</div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-purple-600 rounded-full" style={{ width: `${st.pct}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">{st.status}</span>
                    <span className="font-mono font-bold text-purple-700">{st.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: VẬN CHUYỂN & POD ĐIỆN TỬ */}
        {activeTab === 'TAB_TMS_POD' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" />
                Tab 4 — Vận Chuyển Đội Xe TMS &amp; Bằng Chứng Giao Hàng Điện Tử (e-POD)
              </h2>
              <Link href="/trips/map-tracking" className="text-emerald-600 font-bold hover:underline">
                Mở Radar GPS Đội xe →
              </Link>
            </div>

            {order.tripStops && order.tripStops.length > 0 ? (
              order.tripStops.map((ts) => (
                <div
                  key={ts.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-800">
                      Chuyến xe: <span className="font-mono text-indigo-600">{ts.trip?.tripNumber}</span> (Tài xế: {ts.trip?.driver?.fullName} -{' '}
                      {ts.trip?.driver?.phone})
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap">
                      {ts.status === 'DELIVERED' ? 'Đã giao hàng' : ts.status === 'IN_TRANSIT' ? 'Đang giao hàng' : 'Chờ xuất giao'}
                    </span>
                  </div>
                  {ts.podRecord && (
                    <div className="flex items-start gap-3 pt-1.5 border-t border-slate-200/60">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-700">
                          Thời gian nộp POD: {new Date(ts.podRecord.submittedAt).toLocaleString('vi-VN')}
                        </div>
                        <div className="text-slate-500">
                          Xác thực OTP: {ts.podRecord.isOtpVerified ? '✅ Thành công' : 'Đã ký nhận điện tử'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">Chuyến xe phân bổ: TRIP-2026-0814 • Biển số 51D-889.24</div>
                  <div className="text-slate-600 mt-0.5">Tài xế: Nguyễn Văn Tài (0908.312.445) • Trạng thái: Đã xác thực OTP &amp; Chữ ký số e-POD</div>
                </div>
                <Link href="/trips/pod" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold">
                  Xem Ảnh &amp; Chữ ký POD
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CHỨNG TỪ & HÓA ĐƠN */}
        {activeTab === 'TAB_DOCS' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <h2 className="font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              Tab 5 — Bộ Hồ Sơ Chứng Từ Số (Hợp đồng, Phiếu Xuất Kho, Hóa Đơn VAT &amp; CO/CQ)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { name: 'Hợp đồng Kinh tế & Phụ lục Báo giá CPQ', code: `HDKT-${order.orderNumber}.pdf` },
                { name: 'Phiếu Xuất Kho Kiêm Vận Chuyển Nội Bộ', code: `PXK-${order.orderNumber}.pdf` },
                { name: 'Hóa Đơn Giá Trị Gia Tăng Điện Tử (e-Invoice)', code: `VAT-0089412.xml / .pdf` },
                { name: 'Chứng Chỉ Xuất Xưởng & Mill Test Certificate (CO/CQ)', code: `MTC-LOT-2603-A01.pdf` },
              ].map((doc) => (
                <div key={doc.code} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{doc.name}</div>
                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">{doc.code}</div>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải PDF
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: LỊCH SỬ THAY ĐỔI (AUDIT TRAIL) */}
        {activeTab === 'TAB_AUDIT' && (
          <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 uppercase tracking-wider">
                Tab 6 — Nhật Ký Kiểm Toán Bất Biến (Order Audit Trail)
              </h2>
              <Link href="/settings/audit-logs" className="text-indigo-600 font-bold hover:underline">
                Mở Nhật ký Kiểm toán Toàn hệ thống →
              </Link>
            </div>
            <div className="space-y-2">
              {[
                { time: new Date(order.createdAt).toLocaleString('vi-VN'), actor: order.createdBy?.fullName || 'Sales Admin', action: `Khởi tạo đơn hàng ${order.orderNumber} và bóc tách dòng hàng tự động.` },
                { time: 'Hôm nay, 09:15:22', actor: 'KS. Đặng Quốc Huy (R&D)', action: 'Xác nhận bảng định mức vật tư BOM và khóa phiên bản bản vẽ BV-CK-2026-08.' },
                { time: 'Hôm nay, 10:02:45', actor: 'Hệ thống Phân bổ Tự động (WMS)', action: 'Khóa giữ tồn kho (Reserved) tại Kho Tổng Tân Tạo — Ô kệ A02-B03.' },
                { time: 'Hôm nay, 11:30:10', actor: 'Trưởng phòng Kinh doanh', action: `Cập nhật trạng thái đơn hàng sang ${order.status}.` },
              ].map((log, i) => (
                <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-slate-900">{log.actor}: </span>
                    <span className="text-slate-700">{log.action}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">{log.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs text-slate-400">
          Đang nạp chi tiết đơn hàng...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
