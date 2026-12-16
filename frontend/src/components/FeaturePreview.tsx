'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  RotateCcw,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

interface FeaturePreviewProps {
  screenCode: string;
  screenName: string;
  category: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  sprint: string;
  phase: string;
  description: string;
  keyFeatures: string[];
  techStack: string;
  rolesAllowed: string[];
}

interface OperationalRow {
  code: string;
  orderNumber: string;
  partner: string;
  spec: string;
  progress: string;
  status: 'ON_TRACK' | 'WARNING' | 'CRITICAL' | 'COMPLETED';
  statusLabel: string;
  updatedAt: string;
}

const SAMPLE_ROWS: OperationalRow[] = [
  {
    code: 'OP-2610-01',
    orderNumber: 'SO-2610-001',
    partner: 'Công ty CP Xây dựng Coteccons',
    spec: 'Dầm thép tổ hợp H400x200 (18.5 tấn)',
    progress: '85% hoàn thành',
    status: 'ON_TRACK',
    statusLabel: 'Đúng tiến độ',
    updatedAt: '03/11/2026 16:40',
  },
  {
    code: 'OP-2610-02',
    orderNumber: 'SO-2610-002',
    partner: 'Tập đoàn Xây dựng Hòa Bình (HBC)',
    spec: 'Vách kính mặt dựng hệ Stick (140 tấm)',
    progress: '60% • Chờ vật tư phụ',
    status: 'WARNING',
    statusLabel: 'Sắp đến hạn SLA',
    updatedAt: '03/11/2026 15:15',
  },
  {
    code: 'OP-2610-03',
    orderNumber: 'SO-2610-003',
    partner: 'Công ty TNHH Kết cấu Thép ATAD',
    spec: 'Khung kèo thép Zamil 45 tấn (Lô 02)',
    progress: 'Tạm dừng kiểm tra mối hàn',
    status: 'CRITICAL',
    statusLabel: 'Cảnh báo trễ hạn',
    updatedAt: '03/11/2026 14:20',
  },
  {
    code: 'OP-2610-04',
    orderNumber: 'SO-2610-004',
    partner: 'Tổng Công ty Đầu tư UDIC',
    spec: 'Cửa nhôm Xingfa hệ 55 (64 bộ)',
    progress: '100% • Đã bàn giao',
    status: 'COMPLETED',
    statusLabel: 'Đã hoàn tất',
    updatedAt: '03/11/2026 11:05',
  },
  {
    code: 'OP-2610-05',
    orderNumber: 'SO-2610-005',
    partner: 'Công ty CP Cơ khí Đại Dũng',
    spec: 'Bản mã & Bu lông neo M24 cấp bền 8.8',
    progress: '90% • Chuẩn bị xuất',
    status: 'ON_TRACK',
    statusLabel: 'Đúng tiến độ',
    updatedAt: '03/11/2026 09:30',
  },
];

export default function FeaturePreview({
  screenName,
  category,
  description,
  keyFeatures,
  rolesAllowed,
}: FeaturePreviewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filteredRows = SAMPLE_ROWS.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch =
      r.code.toLowerCase().includes(q) ||
      r.orderNumber.toLowerCase().includes(q) ||
      r.partner.toLowerCase().includes(q) ||
      r.spec.toLowerCase().includes(q);
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-4 space-y-3.5 max-w-[1650px] mx-auto">
      {/* 1. 4 Ô KPI TỔNG QUAN NGANG (Chuẩn NKNamKhanh & AnPhuCRM) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng lệnh đang xử lý
            </p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight num-tabular">
              14 <span className="text-xs font-medium text-slate-500">phiếu / lệnh</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Phân hệ: <strong className="text-[#0284C7]">{category}</strong>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#0284C7] shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Đúng tiến độ SLA
            </p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5 leading-tight num-tabular">
              11 <span className="text-xs font-medium text-slate-500">lệnh (94.2%)</span>
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5 truncate">
              Đạt chuẩn cam kết bàn giao liên phòng ban
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wide truncate">
              Sắp chạm hạn / Chờ duyệt
            </p>
            <p className="text-xl font-bold text-amber-600 mt-0.5 leading-tight num-tabular">
              2 <span className="text-xs font-medium text-slate-500">lệnh</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Cần ưu tiên xử lý trong ca làm việc
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wide truncate">
              Cảnh báo trễ / Lỗi kỹ thuật
            </p>
            <p className="text-xl font-bold text-rose-600 mt-0.5 leading-tight num-tabular">
              1 <span className="text-xs font-medium text-slate-500">lô hàng</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Đã đồng bộ cảnh báo đỏ lên Bản đồ Điều hành
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. THANH CÔNG CỤ LỌC & ĐIỀU HƯỚNG */}
      <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-2.5 justify-between items-center">
        <div className="flex flex-1 w-full sm:w-auto gap-2 items-center flex-wrap">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm mã lệnh, mã đơn hàng, tên dự án trong ${screenName}...`}
              className="w-full h-[34px] pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:border-[#0284C7] cursor-pointer"
          >
            <option value="">Trạng thái SLA: Tất cả</option>
            <option value="ON_TRACK">Đúng tiến độ (Xanh)</option>
            <option value="WARNING">Sắp đến hạn (Vàng)</option>
            <option value="CRITICAL">Cảnh báo trễ / Lỗi (Đỏ)</option>
            <option value="COMPLETED">Đã hoàn tất</option>
          </select>

          {(search || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
              }}
              className="h-[34px] px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa bộ lọc</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            className="h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition"
          >
            <span>Về Bản đồ Điều hành</span>
          </Link>
          <Link
            href="/orders"
            className="h-[34px] px-3.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition"
          >
            <span>Quản lý Đơn hàng OMS</span>
          </Link>
        </div>
      </div>

      {/* 3. BẢNG TÁC NGHIỆP TRỰC TIẾP */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="w-12 text-center">STT</th>
                <th className="w-36 text-center">Mã phiếu / Lệnh</th>
                <th className="w-36 text-center">Mã đơn hàng</th>
                <th>Khách hàng / Dự án</th>
                <th>Hạng mục &amp; Quy cách kỹ thuật</th>
                <th className="w-48">Tiến độ thực hiện</th>
                <th className="w-36 text-center">Trạng thái SLA</th>
                <th className="w-36 text-center">Cập nhật</th>
                <th className="w-28 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={row.code}>
                  <td className="text-center font-semibold text-slate-500 text-xs num-tabular">
                    {idx + 1}
                  </td>
                  <td className="text-center font-mono font-bold text-slate-800 text-xs">
                    {row.code}
                  </td>
                  <td className="text-center font-mono font-bold text-[#0284C7] text-xs">
                    <Link href="/orders" className="hover:underline">
                      {row.orderNumber}
                    </Link>
                  </td>
                  <td className="font-semibold text-slate-900">{row.partner}</td>
                  <td className="text-xs text-slate-700">{row.spec}</td>
                  <td className="text-xs font-medium text-slate-700">{row.progress}</td>
                  <td className="text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        row.status === 'ON_TRACK' || row.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : row.status === 'WARNING'
                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                            : 'bg-rose-50 text-rose-700 border-rose-300'
                      }`}
                    >
                      {row.statusLabel}
                    </span>
                  </td>
                  <td className="text-center text-xs text-slate-500 font-mono">{row.updatedAt}</td>
                  <td className="text-center">
                    <Link
                      href="/orders"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200/80 text-xs font-semibold transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> Chi tiết
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. THÔNG TIN NGHIỆP VỤ & PHÂN QUYỀN (Gọn gàng phía dưới bảng) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#0284C7]" />
            Quy trình &amp; Chức năng trọng tâm ({screenName})
          </h3>
          <p className="text-xs text-slate-500 mb-3">{description}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {keyFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50/80 border border-slate-200/70 text-xs text-slate-700"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
              Vai trò được phép thao tác (RBAC)
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Các bộ phận được phân quyền xem và cập nhật trạng thái tại trạm nghiệp vụ này:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {rolesAllowed.map((r) => (
                <span
                  key={r}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-[#0284C7] border border-sky-200"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Đồng bộ trạng thái thời gian thực</span>
            <Link href="/" className="font-semibold text-[#0284C7] hover:underline">
              Xem trên Bản đồ →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
