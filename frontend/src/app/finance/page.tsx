'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Download,
  Plus,
  Printer,
  Landmark,
  ShieldCheck,
  Receipt,
} from 'lucide-react';
import { emitDeptActivity } from '@/lib/deptActivityBus';

interface InvoiceRecord {
  id: string;
  partner: string;
  type: string;
  amount: string;
  date: string;
  owner: string;
  status: 'VERIFIED' | 'CHECKING' | 'PENDING';
  statusLabel: string;
}

const INITIAL_INVOICES: InvoiceRecord[] = [
  {
    id: 'INV-2026-1089',
    partner: 'Công ty Cổ phần Thép Vinasteel Thăng Long',
    type: 'THU (Bán hàng)',
    amount: '1.450.000.000 đ',
    date: '29/10/2026',
    owner: 'Vũ Thị Mai Anh',
    status: 'VERIFIED',
    statusLabel: 'Đã đối soát GTGT',
  },
  {
    id: 'INV-2026-1088',
    partner: 'Tập đoàn Hòa Phát Window',
    type: 'THU (Bán hàng)',
    amount: '890.400.000 đ',
    date: '29/10/2026',
    owner: 'Nguyễn Văn A',
    status: 'VERIFIED',
    statusLabel: 'Đã hoàn tất',
  },
  {
    id: 'INV-2026-1087',
    partner: 'Nhà máy Nhôm Xingfa Quảng Đông',
    type: 'CHI (Mua vật tư)',
    amount: '620.000.000 đ',
    date: '28/10/2026',
    owner: 'Vũ Thị Mai Anh',
    status: 'CHECKING',
    statusLabel: 'Đang kiểm tra 3 chiều',
  },
  {
    id: 'INV-2026-1086',
    partner: 'Công ty Sơn Tĩnh Điện Jotun Việt Nam',
    type: 'CHI (Mua vật tư)',
    amount: '215.500.000 đ',
    date: '28/10/2026',
    owner: 'Lê Hoàng Nam',
    status: 'VERIFIED',
    statusLabel: 'Đã thanh toán UNC',
  },
  {
    id: 'INV-2026-1085',
    partner: 'Cơ Khí Kết Cấu An Phát',
    type: 'THU (Bán hàng)',
    amount: '540.000.000 đ',
    date: '27/10/2026',
    owner: 'Nguyễn Văn A',
    status: 'PENDING',
    statusLabel: 'Chờ xác nhận POD',
  },
];

const MONTHLY_FINANCE = [
  { month: 'T5/2026', revenue: 19.4, profit: 2.1 },
  { month: 'T6/2026', revenue: 21.8, profit: 2.4 },
  { month: 'T7/2026', revenue: 23.2, profit: 2.5 },
  { month: 'T8/2026', revenue: 24.0, profit: 2.6 },
  { month: 'T9/2026', revenue: 24.8, profit: 2.62 },
  { month: 'T10/2026', revenue: 28.5, profit: 3.2 },
];

export default function FinancePage() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(INITIAL_INVOICES);
  const [filterType, setFilterType] = useState<'ALL' | 'THU' | 'CHI'>('ALL');
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [voucherType, setVoucherType] = useState<'THU (Bán hàng)' | 'CHI (Mua vật tư)'>('THU (Bán hàng)');
  const [partnerName, setPartnerName] = useState('Tập đoàn Xây dựng Coteccons');
  const [voucherAmount, setVoucherAmount] = useState('485.000.000 đ');

  useEffect(() => {
    apiFetch<any>('/reports/summary')
      .then(() => {
        // Kết nối dữ liệu tổng hợp tài chính từ PostgreSQL
      })
      .catch(() => {});
  }, []);

  const filteredInvoices = invoices.filter((inv) => {
    if (filterType === 'ALL') return true;
    return inv.type.startsWith(filterType);
  });

  const handleVerifyInvoice = (inv: InvoiceRecord) => {
    setInvoices((prev) =>
      prev.map((item) =>
        item.id === inv.id
          ? { ...item, status: 'VERIFIED', statusLabel: 'Đã duyệt đối soát GTGT' }
          : item
      )
    );

    emitDeptActivity({
      roomCode: 'PHONG_KE_TOAN',
      deptName: 'Phòng Tài chính & Kế toán',
      categoryLabel: 'ĐỐI SOÁT HÓA ĐƠN GTGT & GIẢI NGÂN',
      title: `Kế toán trưởng đã duyệt đối soát chứng từ ${inv.id} (${inv.partner} — ${inv.amount})`,
      accentColor: '#10b981',
    });
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const newInv: InvoiceRecord = {
      id: `INV-2026-${Math.floor(1090 + Math.random() * 90)}`,
      partner: partnerName,
      type: voucherType,
      amount: voucherAmount,
      date: 'Vừa xong',
      owner: 'Kế toán trưởng Vũ Thị Mai Anh',
      status: 'VERIFIED',
      statusLabel: 'Đã hạch toán sổ cái',
    };
    setInvoices([newInv, ...invoices]);
    setShowVoucherModal(false);

    emitDeptActivity({
      roomCode: 'PHONG_KE_TOAN',
      deptName: 'Phòng Tài chính & Kế toán',
      categoryLabel: voucherType.startsWith('THU') ? 'LẬP PHIẾU THU TIỀN HÀNG' : 'LẬP ỦY NHIỆM CHI NCC',
      title: `Đã lập chứng từ ${newInv.id} (${partnerName}): ${voucherAmount}`,
      accentColor: '#e11d48',
    });
  };

  return (
    <div className="p-5 md:p-6 max-w-7xl mx-auto space-y-5 font-sans animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Tài chính, Dòng tiền &amp; Đối soát Hóa đơn Điện tử GTGT
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi doanh thu, công nợ phải thu/phải trả, đối soát 3 chiều và kết nối Cổng Tài chính Chuỗi cung ứng (SCF).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/finance/scf"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-700 transition"
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Tài chính Chuỗi cung ứng SCF (11.3)</span>
          </Link>
          <Link
            href="/procurement/ocr-matching"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Đối soát 3 Chiều OCR (7.6)</span>
          </Link>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-So-Cai-Hoa-Don-GTGT',
                ['Mã Chứng từ', 'Đối tác', 'Loại', 'Số tiền', 'Ngày', 'Phụ trách', 'Trạng thái'],
                filteredInvoices.map((i) => [
                  i.id,
                  i.partner,
                  i.type,
                  i.amount,
                  i.date,
                  i.owner,
                  i.statusLabel,
                ]),
              )
            }
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-xs font-bold text-slate-700 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV</span>
          </button>
          <button
            onClick={() => setShowVoucherModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lập Phiếu Thu / Ủy Nhiệm Chi</span>
          </button>
        </div>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500">Doanh thu tháng</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            28.5 tỷ
          </div>
          <div className="text-xs text-emerald-600 font-medium mt-1">
            +15% so với tháng trước
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500">Lợi nhuận ròng</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            3.2 tỷ
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Biên lợi nhuận 11.2%
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500">Hóa đơn GTGT đã đối soát</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            {invoices.filter((i) => i.status === 'VERIFIED').length} / {invoices.length}
          </div>
          <div className="text-xs text-amber-700 font-medium mt-1">
            {invoices.filter((i) => i.status !== 'VERIFIED').length} hóa đơn chờ duyệt
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500">Dòng tiền khả dụng</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            12.4 tỷ
          </div>
          <div className="text-xs text-emerald-600 font-medium mt-1">
            Thanh khoản an toàn
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 6-Month Revenue & Profit */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/90 flex flex-col justify-between shadow-2xs">
          <div>
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">
                Doanh thu &amp; Lợi nhuận (T5 – T10/2026)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Đơn vị: Tỷ VNĐ</p>
            </div>

            <div className="space-y-3.5 mt-4">
              {MONTHLY_FINANCE.map((m, idx) => {
                const revPct = Math.round((m.revenue / 30) * 100);
                const profPct = Math.round((m.profit / 30) * 100);
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{m.month}</span>
                      <div className="flex items-center gap-3 font-mono text-xs">
                        <span className="text-slate-800 font-medium">
                          DT: {m.revenue} tỷ
                        </span>
                        <span className="text-emerald-700 font-medium">
                          Lãi: {m.profit} tỷ
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
                      <div
                        className="h-full bg-slate-800 rounded-l-full"
                        style={{ width: `${revPct}%` }}
                      />
                      <div
                        className="h-full bg-emerald-500 rounded-r-full"
                        style={{ width: `${profPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Kế hoạch năm 2026</span>
            <span className="font-medium text-emerald-700">Đạt 114% chỉ tiêu</span>
          </div>
        </div>

        {/* Right: Invoice Verification List */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Chứng từ, Hóa đơn GTGT &amp; Phê duyệt Thanh toán
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Đồng bộ tức thời giữa Kế toán, Kinh doanh, Kho và Bản đồ 3D
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-medium">
              {(['ALL', 'THU', 'CHI'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterType(tab)}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    filterType === tab
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL'
                    ? 'Tất cả'
                    : tab === 'THU'
                      ? 'Khoản thu'
                      : 'Khoản chi'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {filteredInvoices.map((inv) => (
              <div
                key={inv.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {inv.id}
                    </span>
                    <span
                      className={`text-[10.5px] font-medium px-2 py-0.5 rounded-md ${
                        inv.type.startsWith('THU')
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {inv.type}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-800 truncate mt-0.5">
                    {inv.partner}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Phụ trách: {inv.owner} · {inv.date}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                  <span className="text-xs font-semibold font-mono text-slate-900 num-tabular">
                    {inv.amount}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium ${
                        inv.status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : inv.status === 'CHECKING'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {inv.status === 'VERIFIED' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {inv.statusLabel}
                    </span>
                    {inv.status !== 'VERIFIED' && (
                      <button
                        onClick={() => handleVerifyInvoice(inv)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white text-[11px] font-bold transition cursor-pointer"
                      >
                        Duyệt Đối Soát
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Lập Phiếu Thu / Chi */}
      {showVoucherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-600" />
                Lập Chứng từ Kế toán (Phiếu Thu / Ủy Nhiệm Chi)
              </h3>
              <button
                onClick={() => setShowVoucherModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateVoucher} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Loại chứng từ</label>
                <select
                  value={voucherType}
                  onChange={(e) => setVoucherType(e.target.value as 'THU (Bán hàng)' | 'CHI (Mua vật tư)')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                >
                  <option value="THU (Bán hàng)">Phiếu Thu Tiền Hàng / Thu Công Nợ B2B</option>
                  <option value="CHI (Mua vật tư)">Ủy Nhiệm Chi Thanh Toán Nhà Cung Cấp</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Đối tác / Khách hàng / Nhà cung cấp</label>
                <input
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Số tiền thanh toán</label>
                <input
                  value={voucherAmount}
                  onChange={(e) => setVoucherAmount(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVoucherModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Hạch toán &amp; Phát sóng Bản đồ 3D
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
