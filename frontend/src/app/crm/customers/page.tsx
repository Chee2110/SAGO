'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv } from '@/lib/exportUtils';
import {
  Users,
  Search,
  Plus,
  Download,
  Building2,
  Phone,
  Mail,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  Eye,
  X,
  RotateCcw,
} from 'lucide-react';

interface CustomerRecord {
  id: string;
  code: string;
  name: string;
  taxCode: string;
  contactPerson: string;
  phone: string;
  email: string;
  creditLimit: number;
  creditUsed: number;
  status: 'ACTIVE' | 'CREDIT_HOLD';
  totalOrders: number;
}

export default function CustomersCrmPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newTaxCode, setNewTaxCode] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCreditLimit, setNewCreditLimit] = useState('2000000000');

  const loadCustomers = () => {
    setLoading(true);
    apiFetch<any>('/customers')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data;
        if (Array.isArray(list)) {
          const mapped: CustomerRecord[] = list.map((c: any) => {
            const limit = Number(c.creditLimit || 0);
            const debt = Number(c.currentDebt || 0);
            return {
              id: c.id,
              code: c.customerCode || c.code || '-',
              name: c.name || 'Khách hàng',
              taxCode: c.taxId || '-',
              contactPerson: c.address || 'Chưa cập nhật địa chỉ',
              phone: c.phone || '-',
              email: c.email || '-',
              creditLimit: limit,
              creditUsed: debt,
              status: limit > 0 && debt / limit >= 0.9 ? 'CREDIT_HOLD' : 'ACTIVE',
              totalOrders: c._count?.orders ?? 0,
            };
          });
          setCustomers(mapped);
        } else {
          setCustomers([]);
        }
      })
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const formatVND = (val: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch =
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.taxCode.includes(q) ||
        c.contactPerson.toLowerCase().includes(q);
      const matchStatus = !statusFilter || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [customers, search, statusFilter]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const customerCode = `KH-B2B-${String(customers.length + 1).padStart(3, '0')}`;
    try {
      await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify({
          customerCode,
          name: newName.trim(),
          taxId: newTaxCode.trim() || undefined,
          phone: newPhone.trim() || '0909000111',
          email: newEmail.trim() || undefined,
          address: newContact.trim() || 'Chưa cập nhật địa chỉ',
          creditLimit: Number(newCreditLimit) || 0,
        }),
      });
      setShowCreateModal(false);
      setNewName('');
      setNewTaxCode('');
      setNewContact('');
      setNewPhone('');
      setNewEmail('');
      loadCustomers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể lưu khách hàng vào PostgreSQL.');
    }
  };

  const totalCreditLimit = customers.reduce((s, c) => s + c.creditLimit, 0);
  const totalCreditUsed = customers.reduce((s, c) => s + c.creditUsed, 0);
  const holdCount = customers.filter((c) => c.status === 'CREDIT_HOLD').length;

  return (
    <div className="p-4 space-y-3.5 max-w-[1650px] mx-auto">
      {/* 1. 4 Ô KPI TỔNG QUAN NGANG (Chuẩn NKNamKhanh & AnPhuCRM) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng đối tác B2B
            </p>
            <p className="text-xl font-bold text-slate-900 mt-0.5 leading-tight num-tabular">
              {customers.length} <span className="text-xs font-medium text-slate-500">doanh nghiệp</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Đang giao dịch: <strong className="text-emerald-600">{customers.length - holdCount}</strong>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0D9488] shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Tổng hạn mức tín dụng
            </p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 leading-tight num-tabular truncate">
              {formatVND(totalCreditLimit)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Hạn mức cấp phát toàn hệ thống
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Dư nợ phải thu hiện tại
            </p>
            <p className="text-lg font-bold text-[#0284C7] mt-0.5 leading-tight num-tabular truncate">
              {formatVND(totalCreditUsed)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Chiếm {totalCreditLimit > 0 ? Math.round((totalCreditUsed / totalCreditLimit) * 100) : 0}% tổng hạn mức
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-[#0284C7] shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white px-4 py-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wide truncate">
              Cảnh báo chạm trần nợ
            </p>
            <p className="text-xl font-bold text-rose-600 mt-0.5 leading-tight num-tabular">
              {holdCount} <span className="text-xs font-medium text-slate-500">khách hàng</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Tạm khóa duyệt đơn tự động
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. THANH CÔNG CỤ LỌC & THAO TÁC TRÊN CÙNG 1 DÒNG */}
      <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2 flex-nowrap overflow-x-auto scrollbar-none">
        <div className="flex flex-1 min-w-0 gap-1.5 items-center flex-nowrap">
          <div className="relative flex-1 min-w-[200px] max-w-[360px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên doanh nghiệp, mã KH, MST, người liên hệ..."
              className="w-full h-[30px] pl-7 pr-2.5 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[30px] w-[165px] px-2 rounded-lg border border-slate-200 bg-white text-[11.5px] text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer truncate shrink-0"
          >
            <option value="">Tín dụng: Tất cả ({customers.length})</option>
            <option value="ACTIVE">Đang mở tín dụng</option>
            <option value="CREDIT_HOLD">Cảnh báo chạm trần nợ</option>
          </select>

          {(search || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
              }}
              className="h-[30px] px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-[11.5px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="h-[30px] px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11.5px] font-semibold flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm khách hàng mới</span>
        </button>
      </div>

      {/* 3. BẢNG DANH SÁCH KHÁCH HÀNG */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="w-12 text-center">STT</th>
                <th className="w-32 text-center">Mã KH</th>
                <th>Doanh nghiệp &amp; Mã số thuế</th>
                <th>Người liên hệ</th>
                <th className="w-64 text-center">Công nợ / Hạn mức tín dụng</th>
                <th className="w-24 text-center">Số đơn</th>
                <th className="w-36 text-center">Trạng thái</th>
                <th className="w-28 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((c, idx) => {
                const ratio = c.creditLimit > 0 ? Math.min(100, Math.round((c.creditUsed / c.creditLimit) * 100)) : 0;
                return (
                  <tr key={c.id}>
                    <td className="text-center font-semibold text-slate-500 text-xs num-tabular">
                      {idx + 1}
                    </td>
                    <td className="text-center font-mono font-bold text-[#0284C7] text-xs">
                      {c.code}
                    </td>
                    <td>
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">MST: {c.taxCode}</div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-800 text-xs">{c.contactPerson}</div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" /> {c.phone}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-bold text-slate-900">{formatVND(c.creditUsed)}</span>
                        <span className="text-[11px] font-semibold text-slate-500">{ratio}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            ratio > 90 ? 'bg-rose-500' : ratio > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5 font-mono">
                        Hạn mức: {formatVND(c.creditLimit)}
                      </div>
                    </td>
                    <td className="text-center font-bold text-slate-800 num-tabular">
                      {c.totalOrders}
                    </td>
                    <td className="text-center whitespace-nowrap">
                      {c.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300 whitespace-nowrap">
                          <ShieldCheck className="w-3 h-3" /> Đang mở tín dụng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-300 whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3" /> Chạm trần nợ
                        </span>
                      )}
                    </td>
                    <td className="text-center">
                      <Link
                        href="/orders"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200/80 text-xs font-semibold transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Đơn hàng
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM KHÁCH HÀNG */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Thêm Khách Hàng Doanh Nghiệp</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên doanh nghiệp *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Công ty CP Tập đoàn Xây dựng..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã số thuế</label>
                  <input
                    type="text"
                    value={newTaxCode}
                    onChange={(e) => setNewTaxCode(e.target.value)}
                    placeholder="010xxxxxxx"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hạn mức tín dụng (VNĐ)</label>
                  <input
                    type="number"
                    value={newCreditLimit}
                    onChange={(e) => setNewCreditLimit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Người đại diện liên hệ</label>
                <input
                  type="text"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  placeholder="Họ tên & chức vụ"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="090xxxxxxx"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="contact@company.vn"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold cursor-pointer"
                >
                  Lưu khách hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
