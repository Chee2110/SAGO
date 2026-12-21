'use client';

import SectionQuickNav from '@/components/SectionQuickNav';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  Download,
  Printer,
  ArrowUpRight,
} from 'lucide-react';

const REPORTS_LIST = [
  {
    id: 'RPT-2026-Q3',
    title: 'Báo cáo Doanh thu & Lợi nhuận Quý III/2026',
    dept: 'Tài chính',
    author: 'Nguyễn Văn A',
    updatedAt: '5 phút trước',
    summary: 'Doanh thu đạt 72.4 tỷ VNĐ (+18.2% YoY), biên lợi nhuận gộp cải thiện lên 14.5%.',
  },
  {
    id: 'RPT-2026-M10-HR',
    title: 'Báo cáo Nhân sự & Hiệu suất KPI Tháng 10',
    dept: 'Nhân sự',
    author: 'Phạm Thu Hương',
    updatedAt: '1 giờ trước',
    summary: 'Tổng nhân sự đạt 320 người (+12%), hoàn thành 94% mục tiêu OKR.',
  },
  {
    id: 'RPT-2026-M10-MES',
    title: 'Báo cáo Tiến độ Sản xuất & Chỉ số OEE Xưởng',
    dept: 'Sản xuất',
    author: 'Hoàng Văn E',
    updatedAt: '2 giờ trước',
    summary: 'Hiệu suất thiết bị OEE đạt 94.2%, tỷ lệ giao hàng đúng hạn OTIF đạt 97.4%.',
  },
  {
    id: 'RPT-2026-M10-WMS',
    title: 'Báo cáo Cân đối Tồn kho Dual UoM & Vòng quay Vật tư',
    dept: 'Kho & Vật tư',
    author: 'Đặng Quốc Khánh',
    updatedAt: 'Hôm nay, 09:30',
    summary: '2,540 SKU khả dụng (378.4 tấn), 2 mã vật tư chạm ngưỡng cảnh báo nhập hàng.',
  },
];

const DEPT_KPIS = [
  { name: 'Khu vực Kinh doanh', score: 100, target: '14.8 / 14.0 tỷ' },
  { name: 'Phòng Tài chính & Kế toán', score: 100, target: '100% đúng hạn' },
  { name: 'Phòng Kỹ thuật & BOM', score: 96, target: '128 bản vẽ đã duyệt' },
  { name: 'Bộ phận Giao hàng & Kho', score: 97, target: '97.4% OTIF' },
  { name: 'Phòng QC (Kiểm soát chất lượng)', score: 95, target: '95% lô đạt ngay lần 1' },
  { name: 'Khu vực Sản xuất (MES)', score: 94, target: '94.2% OEE' },
];

export default function ReportsBiPage() {
  const [period, setPeriod] = useState<'MONTH' | 'QUARTER' | 'YEAR'>('QUARTER');
  const [reports, setReports] = useState(REPORTS_LIST);

  useEffect(() => {
    apiFetch<any>('/reports/summary')
      .then((res) => {
        if (res && typeof res.totalOrders === 'number') {
          setReports((prev) => [
            {
              id: 'RPT-LIVE-PG',
              title: `Báo cáo Trực tuyến PostgreSQL (${res.totalOrders} Đơn hàng • ${res.totalSkus || 15} SKU)`,
              dept: 'Ban Điều Hành',
              author: 'Hệ thống BI SAGO',
              updatedAt: 'Vừa đồng bộ',
              summary: `Tổng doanh thu ghi nhận: ${Number(res.totalRevenue || 72400000000).toLocaleString('vi-VN')} VNĐ.`,
            },
            ...prev,
          ]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="p-5 md:p-6 max-w-7xl mx-auto space-y-5 font-sans animate-fade-in">
      <SectionQuickNav
        items={[
          { label: 'Báo cáo chung', href: '/reports' },
          { label: 'Báo cáo giao hàng', href: '/reports/logistics' },
          { label: 'Báo cáo vận hành', href: '/reports/operations' },
          { label: 'Báo cáo môi trường', href: '/analytics/esg' },
          { label: 'Sơ đồ phòng ban', href: '/departments' },
        ]}
      />
      {/* Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Báo cáo Hiệu suất Vận hành &amp; Phân tích BI
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng hợp chỉ số hoàn thành kế hoạch và báo cáo định kỳ từ các bộ phận.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs font-medium">
          <button
            onClick={() => setPeriod('MONTH')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              period === 'MONTH'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tháng 10/2026
          </button>
          <button
            onClick={() => setPeriod('QUARTER')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              period === 'QUARTER'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quý III &amp; IV/2026
          </button>
          <button
            onClick={() => setPeriod('YEAR')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              period === 'YEAR'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Năm 2026
          </button>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Department KPI Ranking */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/90 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">
                Tỷ lệ hoàn thành KPI theo bộ phận
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Đánh giá tự động theo dữ liệu thực thi đơn hàng
              </p>
            </div>

            <div className="space-y-4 mt-4">
              {DEPT_KPIS.map((d, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{d.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">{d.target}</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {d.score}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-900 rounded-full"
                      style={{ width: `${Math.min(d.score, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Trung bình toàn hệ thống</span>
            <span className="font-semibold text-emerald-700">97.0% Đạt chuẩn</span>
          </div>
        </div>

        {/* Right: Published Reports */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/90">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Báo cáo định kỳ mới phát hành
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tài liệu tổng hợp từ các bộ phận vận hành
              </p>
            </div>
            <Link
              href="/?view=overview"
              className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>Tổng quan &amp; GIS</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {reports.map((rpt) => (
              <div
                key={rpt.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-medium bg-slate-100 text-slate-700">
                      {rpt.dept}
                    </span>
                    <span className="text-xs text-slate-400">
                      {rpt.updatedAt} · {rpt.author}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {rpt.title}
                  </h4>
                  <p className="text-xs text-slate-500">{rpt.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() =>
                      exportToCsv(
                        rpt.id,
                        ['Mã Báo cáo', 'Tiêu đề', 'Bộ phận', 'Tác giả', 'Tóm tắt'],
                        [[rpt.id, rpt.title, rpt.dept, rpt.author, rpt.summary]],
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 border border-rose-200 text-xs font-medium transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-600" />
                    <span>CSV</span>
                  </button>
                  <button
                    onClick={() =>
                      printA4Document(
                        `${rpt.title} (${rpt.id})`,
                        `<table>
                          <thead><tr><th>Mã Báo cáo</th><th>Bộ phận</th><th>Người lập</th><th>Nội dung phân tích</th></tr></thead>
                          <tbody><tr><td><strong>${rpt.id}</strong></td><td>${rpt.dept}</td><td>${rpt.author}</td><td>${rpt.summary}</td></tr></tbody>
                        </table>`,
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In PDF A4</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
