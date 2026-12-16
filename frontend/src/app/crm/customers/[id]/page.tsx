'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  MapPin,
  Percent,
  Phone,
  Printer,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';

export default function CustomerDetailPage() {
  const params = useParams();
  const customerId = (params?.id as string) || 'KH-B2B-001';
  const [activeTab, setActiveTab] = useState<'LEGAL' | 'GPS_ADDRESSES' | 'ORDER_HISTORY' | 'TIER_PRICING'>(
    'LEGAL',
  );
  const [customerTitle, setCustomerTitle] = useState('CÔNG TY CỔ PHẦN XÂY DỰNG COTECCONS');

  useEffect(() => {
    apiFetch<any>(`/customers/${customerId}`)
      .then((res) => {
        if (res?.name) setCustomerTitle(res.name);
      })
      .catch(() => {});
  }, [customerId]);

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/crm/customers"
            className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 font-mono text-xs font-bold">
                {customerId}
              </span>
              <h1 className="text-lg font-bold text-slate-900">
                {customerTitle}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                Hạng التín dụng: AAA (Chiến lược)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hồ sơ Khách hàng B2B 360° • Hạn mức công nợ: 5.000.000.000 ₫ • Dư nợ hiện tại: 1.420.000.000 ₫ (28.4%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportToCsv(
                `SAGO-Customer-360-${customerId}`,
                ['Mã KH', 'Tên Pháp nhân', 'Hạn mức tín dụng', 'Dư nợ hiện tại'],
                [[customerId, customerTitle, 5000000000, 1420000000]],
              );
              printA4Document(
                `HỒ SƠ TÍN DỤNG & CÔNG NỢ B2B (${customerId})`,
                `<table><thead><tr><th>Mã KH</th><th>Pháp nhân</th><th>Hạn mức</th><th>Dư nợ</th></tr></thead><tbody><tr><td>${customerId}</td><td><strong>${customerTitle}</strong></td><td>5,000,000,000 ₫</td><td>1,420,000,000 ₫</td></tr></tbody></table>`,
              );
            }}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>In Hồ sơ A4</span>
          </button>
          <Link
            href="/crm/quotes/create"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold"
          >
            + Lập Báo giá CPQ
          </Link>
          <Link
            href="/orders/create"
            className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold"
          >
            + Tạo Đơn hàng Mới
          </Link>
        </div>
      </div>

      {/* 2. 4 TABS CHUẨN SITEMAP TRANG 2.1 */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'LEGAL', label: 'Tab 1: Thông tin Pháp nhân & Đầu mối Liên hệ', icon: Building2 },
          { id: 'GPS_ADDRESSES', label: 'Tab 2: Danh sách Kho / Công trình Nhận hàng (Gắn GPS)', icon: MapPin },
          { id: 'ORDER_HISTORY', label: 'Tab 3: Lịch sử Đơn hàng & Tỷ lệ Thanh toán Đúng hạn', icon: ShoppingCart },
          { id: 'TIER_PRICING', label: 'Tab 4: Chiết khấu Bậc thang & Bảng giá Hợp đồng Riêng', icon: Percent },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
                active
                  ? 'bg-[#0D9488] text-white border-[#0D9488]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. NỘI DUNG TỪNG TAB (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl p-6">
        {activeTab === 'LEGAL' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Hồ sơ Pháp lý &amp; Hạn mức Tín dụng B2B
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50">
                  <div className="text-slate-400">Mã số thuế</div>
                  <div className="font-bold text-slate-900 mt-0.5 font-mono">0303443233</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <div className="text-slate-400">Phân loại đối tác</div>
                  <div className="font-bold text-teal-700 mt-0.5">Tổng thầu Xây dựng &amp; Công trình</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <div className="text-slate-400">Số ngày được nợ (Payment Terms)</div>
                  <div className="font-bold text-slate-900 mt-0.5">Net 45 ngày kể từ khi ký POD</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50">
                  <div className="text-slate-400">Sales Admin phụ trách</div>
                  <div className="font-bold text-slate-900 mt-0.5">Nguyễn Văn A (vana.nguyen@sago.vn)</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Đầu mối Liên hệ Chính (Key Contacts)
              </h3>
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">Ông Hoàng Quốc Việt — Giám đốc Khối Mua hàng</div>
                    <div className="text-slate-500 mt-0.5">Email: viet.hq@coteccons.vn • Duyệt PO &amp; Hợp đồng khung</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 font-bold flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> 0903 881 290
                  </span>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">KS. Lê Minh Đức — Chỉ huy trưởng Công trường</div>
                    <div className="text-slate-500 mt-0.5">Email: duc.lm@coteccons.vn • Nghiệm thu CO/CQ &amp; Ký nhận POD</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 font-bold flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> 0918 442 105
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'GPS_ADDRESSES' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Danh bạ Công trình &amp; Kho Nhận hàng Gắn Tọa độ GPS (Phục vụ Thuật toán Xếp xe Tự động TMS)
            </h3>
            <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">Mã Địa điểm</th>
                  <th className="p-3">Tên Công trình / Kho Nhận hàng</th>
                  <th className="p-3">Địa chỉ Chi tiết</th>
                  <th className="p-3">Tọa độ GPS (Lat, Lng)</th>
                  <th className="p-3">Khung giờ Cấm tải / Cẩu hạ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-mono font-bold text-teal-700">SITE-BD-01</td>
                  <td className="p-3 font-bold text-slate-900">Dự án Nhà máy LEGO VSIP III</td>
                  <td className="p-3 text-slate-600">KCN VSIP III, Tân Uyên, Bình Dương</td>
                  <td className="p-3 font-mono text-indigo-700">11.1245° N, 106.7512° E</td>
                  <td className="p-3 text-emerald-700 font-semibold">Cho phép xe đầu kéo 24/7 (Cẩu 25T)</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-teal-700">SITE-HCM-02</td>
                  <td className="p-3 font-bold text-slate-900">Tổ hợp Lancaster Legacy Quận 1</td>
                  <td className="p-3 text-slate-600">230 Nguyễn Trãi, Quận 1, TP.HCM</td>
                  <td className="p-3 font-mono text-indigo-700">10.7641° N, 106.6879° E</td>
                  <td className="p-3 text-rose-600 font-semibold">Chỉ nhận hàng 22:00 – 05:00 sáng (Cấm tải ngày)</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'ORDER_HISTORY' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Lịch sử Đơn hàng &amp; Uy tín Thanh toán (On-Time Payment Rate: 98.5%)
              </h3>
            </div>
            <table className="w-full text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">Mã Đơn hàng</th>
                  <th className="p-3">Ngày đặt</th>
                  <th className="p-3">Hạng mục Chính</th>
                  <th className="p-3 text-right">Tổng Giá trị</th>
                  <th className="p-3 text-center">Trạng thái Đơn</th>
                  <th className="p-3 text-center">Thanh toán</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-mono font-bold text-sky-700">SO-202610-0018</td>
                  <td className="p-3">22/10/2026</td>
                  <td className="p-3 font-semibold">18 Tấm Thép SS400 T10 + Bản mã đột lỗ</td>
                  <td className="p-3 text-right font-bold tabular-nums">540,000,000 ₫</td>
                  <td className="p-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">CONFIRMED</span>
                  </td>
                  <td className="p-3 text-center text-emerald-700 font-bold">Đã cọc 30%</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-sky-700">SO-202610-0009</td>
                  <td className="p-3">14/10/2026</td>
                  <td className="p-3 font-semibold">40 Cây Dầm chữ I200x100 Q345B</td>
                  <td className="p-3 text-right font-bold tabular-nums">184,000,000 ₫</td>
                  <td className="p-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">COMPLETED</span>
                  </td>
                  <td className="p-3 text-center text-emerald-700 font-bold">Tất toán 100% đúng hạn</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'TIER_PRICING' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Chính sách Chiết khấu Bậc thang theo Sản lượng Tháng &amp; Bảng giá Hợp đồng Khung
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="font-extrabold text-slate-900">Bậc 1: Sản lượng &lt; 20 Tấn / Tháng</div>
                <div className="text-lg font-extrabold text-teal-700 mt-1">Chiết khấu 2.5%</div>
                <p className="text-slate-500 mt-1">Áp dụng tự động trên bảng giá niêm yết Quý 4/2026</p>
              </div>
              <div className="p-4 rounded-xl border border-teal-300 bg-teal-50/50">
                <div className="font-extrabold text-teal-950">Bậc 2: Sản lượng 20 – 50 Tấn / Tháng</div>
                <div className="text-lg font-extrabold text-teal-700 mt-1">Chiết khấu 4.5% (Đang đạt)</div>
                <p className="text-teal-800 mt-1">Miễn phí cước vận chuyển trong bán kính 30 km</p>
              </div>
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50">
                <div className="font-extrabold text-indigo-950">Bậc 3: Sản lượng &gt; 50 Tấn / Tháng</div>
                <div className="text-lg font-extrabold text-indigo-700 mt-1">Chiết khấu 6.5% + Rebate Quý</div>
                <p className="text-indigo-800 mt-1">Ưu tiên giữ phôi tại Kho Trung tâm VSIP</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

