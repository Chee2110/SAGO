'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Mail,
  PlusCircle,
  Printer,
  Search,
} from 'lucide-react';

interface QuoteItem {
  id: string;
  quoteCode: string;
  createdAt: string;
  customerName: string;
  templateName: string;
  subtotalVnd: number;
  discountPercent: number;
  grossMarginPercent: number;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  validUntil: string;
}

const INITIAL_QUOTES: QuoteItem[] = [
  {
    id: 'Q-01',
    quoteCode: 'QUOTE-202610-089',
    createdAt: '24/10/2026',
    customerName: 'Công ty Cổ phần Xây dựng Coteccons',
    templateName: 'Cơ khí Kết cấu Thép & Bản mã CNC',
    subtotalVnd: 540000000,
    discountPercent: 4.5,
    grossMarginPercent: 18.2,
    status: 'ACCEPTED',
    validUntil: '31/10/2026',
  },
  {
    id: 'Q-02',
    quoteCode: 'QUOTE-202610-088',
    createdAt: '23/10/2026',
    customerName: 'Tập đoàn Cơ điện & Nhôm kính Hòa Phát Window',
    templateName: 'Nhôm kính Định hình Xingfa 55',
    subtotalVnd: 185000000,
    discountPercent: 3.0,
    grossMarginPercent: 21.4,
    status: 'SENT',
    validUntil: '30/10/2026',
  },
  {
    id: 'Q-03',
    quoteCode: 'QUOTE-202610-085',
    createdAt: '21/10/2026',
    customerName: 'Công ty TNHH Cơ Khí An Phát',
    templateName: 'Gia công Cắt Laser Tấm & Chấn CNC',
    subtotalVnd: 92400000,
    discountPercent: 2.0,
    grossMarginPercent: 16.5,
    status: 'DRAFT',
    validUntil: '28/10/2026',
  },
];

export default function QuotesManagementPage() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteItem[]>(INITIAL_QUOTES);
  const [search, setSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: any }>('/pricing-cpq/settings/CPQ_QUOTES_HUB_V2')
      .then((res) => {
        if (Array.isArray(res?.valueJson?.quotes) && res.valueJson.quotes.length > 0) {
          setQuotes(res.valueJson.quotes);
        }
      })
      .catch(() => {});
  }, []);

  const handleConvertToOrder = (q: QuoteItem) => {
    emitDeptActivity({
      roomCode: 'PHONG_KINH_DOANH',
      deptName: 'Phòng Kinh doanh',
      categoryLabel: 'Chốt Báo giá sang Đơn hàng',
      title: `Chuyển báo giá ${q.quoteCode} (${(q.subtotalVnd / 1e6).toFixed(0)} Tr.đ) thành Đơn hàng chính thức!`,
      accentColor: '#10B981',
    });
    setToastMsg(`Đã chuyển Báo giá ${q.quoteCode} sang Đơn hàng chính thức (Khóa Snapshot CPQ)!`);
    setTimeout(() => {
      router.push('/orders');
    }, 1500);
  };

  const filtered = quotes.filter(
    (q) =>
      !search ||
      q.quoteCode.toLowerCase().includes(search.toLowerCase()) ||
      q.customerName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shadow-md shadow-blue-600/20">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Danh sách &amp; Quản lý Báo giá Thương mại (AI-CPQ Quotes Hub)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                Trang 2.2 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Lập báo giá tự động theo định mức phôi thép &amp; công cắt gọt, kiểm soát Gross Margin và chuyển đổi 1 chạm thành Đơn hàng OMS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-CPQ-Quotes',
                ['Mã Báo giá', 'Ngày tạo', 'Khách hàng', 'Mẫu CPQ', 'Tổng trước thuế', 'Chiết khấu (%)', 'Margin (%)', 'Trạng thái'],
                filtered.map((q) => [
                  q.quoteCode,
                  q.createdAt,
                  q.customerName,
                  q.templateName,
                  q.subtotalVnd,
                  q.discountPercent,
                  q.grossMarginPercent,
                  q.status,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600" />
            <span>Xuất CSV</span>
          </button>
          <Link
            href="/crm/quotes/create"
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tạo Báo giá mới &amp; AI Contract OCR</span>
          </Link>
        </div>
      </div>

      {/* 2. BẢNG BÁO GIÁ (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">
            Danh sách Báo giá CPQ ({filtered.length})
          </h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã báo giá, khách hàng..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Số Báo giá &amp; Ngày tạo</th>
                <th className="p-3.5">Khách hàng &amp; Mẫu CPQ</th>
                <th className="p-3.5 text-right">Tổng trước thuế</th>
                <th className="p-3.5 text-center">Chiết khấu</th>
                <th className="p-3.5 text-center">Gross Margin %</th>
                <th className="p-3.5 text-center">Trạng thái</th>
                <th className="p-3.5 text-center">Thao tác Nhanh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-blue-700">{q.quoteCode}</div>
                    <div className="text-[11px] text-slate-400">
                      Tạo: {q.createdAt} • Hạn: {q.validUntil}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{q.customerName}</div>
                    <div className="text-[11px] text-slate-500">{q.templateName}</div>
                  </td>
                  <td className="p-3.5 text-right font-extrabold text-slate-900 tabular-nums">
                    {q.subtotalVnd.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="p-3.5 text-center font-bold text-slate-700">
                    {q.discountPercent}%
                  </td>
                  <td className="p-3.5 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      {q.grossMarginPercent}%
                    </span>
                  </td>
                  <td className="p-3.5 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                        q.status === 'ACCEPTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : q.status === 'SENT'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {q.status === 'ACCEPTED'
                        ? 'Đã chốt đơn'
                        : q.status === 'SENT'
                          ? 'Đã gửi khách'
                          : 'Bản nháp'}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setQuotes((prev) =>
                            prev.map((item) =>
                              item.id === q.id ? { ...item, status: 'SENT' } : item,
                            ),
                          );
                          printA4Document(
                            `BẢNG BÁO GIÁ THƯƠNG MẠI CPQ (${q.quoteCode})`,
                            `<table>
                              <thead><tr><th>Mã Báo giá</th><th>Khách hàng</th><th>Mẫu dự toán</th><th>Thành tiền</th><th>Hiệu lực đến</th></tr></thead>
                              <tbody><tr><td><strong>${q.quoteCode}</strong></td><td>${q.customerName}</td><td>${q.templateName}</td><td><strong>${q.subtotalVnd.toLocaleString('vi-VN')} ₫</strong></td><td>${q.validUntil}</td></tr></tbody>
                            </table>`,
                          );
                          setToastMsg(`Đã xuất & gửi PDF Báo giá ${q.quoteCode} (Đã ẩn giá vốn nội bộ)!`);
                          setTimeout(() => setToastMsg(null), 3500);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Gửi PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleConvertToOrder(q)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Chuyển thành Đơn hàng</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
