'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import {
  Bell,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Check,
  Trash2,
  ChevronRight,
} from 'lucide-react';

interface NotificationItem {
  id: string;
  type: 'URGENT' | 'WARNING' | 'INFO';
  category: 'SLA' | 'INVENTORY' | 'ORDER' | 'FLEET';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  link?: string;
  linkText?: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'URGENT',
    category: 'SLA',
    title: 'Cảnh báo trễ hạn 6 giờ tại Khu vực Sản xuất (#SO-2026-409)',
    message:
      'Lệnh sản xuất #LSX-2026-089 của đơn hàng Vinasteel đang chậm 6 giờ tại tổ Hàn kết cấu số 2. Cần phê duyệt tăng ca bù tiến độ.',
    timestamp: '5 phút trước',
    isRead: false,
    link: '/',
    linkText: 'Xem trên Bản đồ Điều hành',
  },
  {
    id: 'notif-2',
    type: 'URGENT',
    category: 'SLA',
    title: 'Cảnh báo Lô #QC-204 không đạt kiểm định chất lượng (#SO-2026-412)',
    message:
      'Phòng QC phát hiện 8 thanh khung nhôm thuộc đơn Hòa Phát Tower lệch dung sai 1.8mm và xước sơn. Đã chuyển trả xưởng gia công lại.',
    timestamp: '12 phút trước',
    isRead: false,
    link: '/quality',
    linkText: 'Mở Kiểm soát Chất lượng',
  },
  {
    id: 'notif-3',
    type: 'WARNING',
    category: 'INVENTORY',
    title: 'Cảnh báo tồn kho chạm ngưỡng an toàn (Min Stock Alert)',
    message:
      'Thép tấm cán nóng SS400 tại Kho Tổng chỉ còn 20 tấm khả dụng (ngưỡng tối thiểu 50 tấm). Đề xuất tạo yêu cầu mua vật tư.',
    timestamp: '25 phút trước',
    isRead: false,
    link: '/inventory',
    linkText: 'Kiểm tra Tồn kho',
  },
  {
    id: 'notif-4',
    type: 'INFO',
    category: 'ORDER',
    title: 'Đơn hàng mới đã được bóc tách từ AI PO Reader',
    message:
      'Đơn hàng từ Khách hàng Cơ khí An Phát (PO-AP-2026-088) trị giá 82.800.000 đ vừa được tạo nháp và sẵn sàng gửi phê duyệt.',
    timestamp: '1 giờ trước',
    isRead: true,
    link: '/orders',
    linkText: 'Xem Đơn hàng',
  },
  {
    id: 'notif-5',
    type: 'INFO',
    category: 'FLEET',
    title: 'Biên bản giao hàng điện tử (e-POD) đã ghi nhận',
    message:
      'Đã hoàn tất bàn giao 320 tấm sàn Grating cho Nhà máy Samsung SEVT (#SO-2026-398) và chuyển sang trạng thái Hoàn thành.',
    timestamp: '3 giờ trước',
    isRead: true,
    link: '/orders',
    linkText: 'Xem Biên bản POD',
  },
];

export default function NotificationsCenterPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [activeTab, setActiveTab] = useState<
    'all' | 'urgent' | 'inventory' | 'orders'
  >('all');

  useEffect(() => {
    apiFetch<any[]>('/notifications')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          const mapped: NotificationItem[] = res.slice(0, 5).map((n, i) => ({
            id: n.id || `notif-db-${i}`,
            type: n.severity === 'CRITICAL' ? 'URGENT' : 'INFO',
            category: 'ORDER',
            title: n.title || 'Thông báo vận hành từ hệ thống SAGO',
            message: n.message || n.body || 'Đã đồng bộ dữ liệu thời gian thực.',
            timestamp: 'Đồng bộ DB',
            isRead: Boolean(n.isRead),
            link: '/orders',
            linkText: 'Xem chi tiết',
          }));
          setNotifications([...mapped, ...INITIAL_NOTIFICATIONS]);
        }
      })
      .catch(() => {});
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    } catch {}
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleDeleteRead = () => {
    setNotifications((prev) => prev.filter((n) => !n.isRead));
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'urgent')
      return n.type === 'URGENT' || n.category === 'SLA';
    if (activeTab === 'inventory') return n.category === 'INVENTORY';
    if (activeTab === 'orders') return n.category === 'ORDER';
    return true;
  });

  return (
    <div className="p-5 md:p-6 max-w-4xl mx-auto space-y-5 text-slate-800 animate-fade-in">
      {/* Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">
              Thông báo &amp; Cảnh báo Vận hành
            </h1>
            {unreadCount > 0 && (
              <span className="text-xs font-medium bg-rose-500 text-white px-2 py-0.5 rounded-full">
                {unreadCount} mới
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi các cảnh báo trễ hạn SLA, lỗi chất lượng QC và biến động tồn kho.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleMarkAllAsRead}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>Đánh dấu đã đọc</span>
          </button>
          <button
            onClick={handleDeleteRead}
            className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa đã đọc</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200/80 pb-3 text-xs">
        {[
          { id: 'all', label: `Tất cả (${notifications.length})` },
          { id: 'urgent', label: 'Khẩn cấp & SLA' },
          { id: 'inventory', label: 'Tồn kho' },
          { id: 'orders', label: 'Đơn hàng' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() =>
              setActiveTab(t.id as 'all' | 'urgent' | 'inventory' | 'orders')
            }
            className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="space-y-2.5">
        {filteredNotifications.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200/80 text-center text-slate-400 text-xs">
            <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
            Không có thông báo nào trong mục này.
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const isUrgent = n.type === 'URGENT';
            const isWarning = n.type === 'WARNING';

            return (
              <div
                key={n.id}
                onClick={() => handleMarkAsRead(n.id)}
                className={`p-4 rounded-2xl bg-white border transition cursor-pointer flex flex-col sm:flex-row items-start justify-between gap-4 ${
                  !n.isRead
                    ? isUrgent
                      ? 'border-l-4 border-l-rose-500 border-slate-200'
                      : isWarning
                        ? 'border-l-4 border-l-amber-500 border-slate-200'
                        : 'border-l-4 border-l-blue-500 border-slate-200'
                    : 'border-slate-200/80 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isUrgent
                        ? 'bg-rose-50 text-rose-600'
                        : isWarning
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isUrgent ? (
                      <ShieldAlert className="w-4 h-4" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {n.category}
                      </span>
                      <span className="text-xs text-slate-400">
                        {n.timestamp}
                      </span>
                      {!n.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      )}
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900">
                      {n.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                      {n.message}
                    </p>
                  </div>
                </div>

                {n.link && (
                  <Link
                    href={n.link}
                    className="sm:self-center shrink-0 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-xl transition border border-slate-200/80 flex items-center gap-1"
                  >
                    <span>{n.linkText || 'Chi tiết'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
