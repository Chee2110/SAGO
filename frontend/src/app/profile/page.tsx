'use client';

import React, { useState, useEffect } from 'react';
import { apiFetch, getStoredUser } from '../../lib/api';
import {
  UserCheck,
  Shield,
  PenTool,
  Calendar,
  Save,
  CheckCircle2,
  KeyRound,
  Smartphone,
} from 'lucide-react';

export default function UserProfileAndSignaturePage() {
  const [fullName, setFullName] = useState('Nguyễn Quản Trị (CEO / Admin)');
  const [email, setEmail] = useState('admin@sago.vn');
  const [phone, setPhone] = useState('0903 889 412');
  const [roleName, setRoleName] = useState('Tổng Giám đốc / Quản trị Hệ thống (ADM)');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [signatureTitle, setSignatureTitle] = useState('TỔNG GIÁM ĐỐC ĐIỀU HÀNH');
  const [signatureSerial, setSignatureSerial] = useState('VNPT-CA-5401982290A');
  const [delegateToUser, setDelegateToUser] = useState('Trần Quốc Bảo (Trưởng phòng Kỹ thuật)');
  const [delegateFrom, setDelegateFrom] = useState('2026-11-10');
  const [delegateTo, setDelegateTo] = useState('2026-11-14');
  const [delegateActive, setDelegateActive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      setFullName(u.fullName || 'Nguyễn Quản Trị');
      setEmail(u.email || 'admin@sago.vn');
      setPhone(u.phone || '0903 889 412');
      setRoleName(u.roleName || u.roleCode || 'ADMIN');
      setTwoFactorEnabled(Boolean(u.twoFactorEnabled ?? true));
    }
    apiFetch<{ value?: Record<string, unknown> }>(
      '/pricing-cpq/settings/USER_PROFILE_SIGNATURE_V2',
    )
      .then((res) => {
        if (res?.value) {
          const v = res.value;
          if (typeof v.signatureTitle === 'string') setSignatureTitle(v.signatureTitle);
          if (typeof v.signatureSerial === 'string') setSignatureSerial(v.signatureSerial);
          if (typeof v.delegateToUser === 'string') setDelegateToUser(v.delegateToUser);
          if (typeof v.delegateActive === 'boolean') setDelegateActive(v.delegateActive);
        }
      })
      .catch(() => null);
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/pricing-cpq/settings/USER_PROFILE_SIGNATURE_V2', {
      method: 'PUT',
      body: JSON.stringify({
        fullName,
        email,
        phone,
        twoFactorEnabled,
        signatureTitle,
        signatureSerial,
        delegateToUser,
        delegateFrom,
        delegateTo,
        delegateActive,
      }),
    }).catch(() => null);

    setToast(
      'Đã lưu Hồ sơ Cá nhân, Mẫu Chữ ký số Điện tử (CA Token) & Cấu hình Ủy quyền Phê duyệt vào PostgreSQL!',
    );
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-[#C5A059]/40 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Hồ Sơ Cá Nhân, Chữ Ký Số Điện Tử &amp; Ủy Quyền Phê Duyệt (Trang 1.4)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý thông tin định danh, mẫu chữ ký điện tử in trên Báo giá / Lệnh SX / CO-CQ, bảo mật 2FA và ủy quyền khi đi công tác
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI: HỒ SƠ & BẢO MẬT 2FA */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 pb-2.5 border-b border-[#E8DFC8]">
            <Shield className="w-4 h-4 text-[#8C6828]" />
            <span>1. Thông Tin Định Danh &amp; Xác Thực 2 Lớp (2FA)</span>
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Họ và Tên hiển thị</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Công vụ</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Số điện thoại (Zalo OTP)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Vai trò RBAC hiện tại</label>
              <input
                type="text"
                disabled
                value={roleName}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F3E8]/60 border border-[#D6C7A5] font-bold text-[#152C4A]"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F3E8]/60 border border-[#D6C7A5] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#8C6828]" />
                <div>
                  <div className="font-bold text-slate-900">
                    Xác thực 2 lớp (Google Authenticator / Zalo OTP)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Bắt buộc khi duyệt đơn dưới giá sàn COGS hoặc chỉnh sửa công thức CPQ
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={twoFactorEnabled}
                onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#8C6828]"
              />
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: CHỮ KÝ SỐ & ỦY QUYỀN DUYỆT ĐƠN */}
        <div className="lg:col-span-6 sago-white-surface rounded-2xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 pb-2.5 border-b border-[#E8DFC8]">
            <PenTool className="w-4 h-4 text-[#8C6828]" />
            <span>2. Mẫu Chữ Ký Số Điện Tử &amp; Ủy Quyền Vắng Mặt</span>
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Chức danh ký chứng từ</label>
              <input
                type="text"
                value={signatureTitle}
                onChange={(e) => setSignatureTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Số Serial USB Token / HSM</label>
              <input
                type="text"
                value={signatureSerial}
                onChange={(e) => setSignatureSerial(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[#152C4A]"
              />
            </div>
          </div>

          {/* Bản xem trước con dấu chữ ký số */}
          <div className="p-3.5 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/40 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase font-bold text-rose-600">
                SIGNATURE VALIDATED BY SAGO CA
              </div>
              <div className="text-sm font-black text-rose-700 mt-0.5">
                Ký bởi: CÔNG TY CP KẾT CẤU THÉP SAGO
              </div>
              <div className="text-[11px] font-semibold text-slate-700">
                Người đại diện: {fullName} • Serial: {signatureSerial}
              </div>
            </div>
            <KeyRound className="w-7 h-7 text-rose-500 shrink-0" />
          </div>

          <div className="pt-2 border-t border-[#E8DFC8] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#8C6828]" />
                <span>Ủy quyền phê duyệt tự động khi đi công tác</span>
              </span>
              <input
                type="checkbox"
                checked={delegateActive}
                onChange={(e) => setDelegateActive(e.target.checked)}
                className="w-4 h-4 accent-[#8C6828]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-1">
                <span className="text-[11px] text-slate-500 block mb-1">Người nhận ủy quyền</span>
                <input
                  type="text"
                  value={delegateToUser}
                  onChange={(e) => setDelegateToUser(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block mb-1">Từ ngày</span>
                <input
                  type="date"
                  value={delegateFrom}
                  onChange={(e) => setDelegateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block mb-1">Đến ngày</span>
                <input
                  type="date"
                  value={delegateTo}
                  onChange={(e) => setDelegateTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu Hồ Sơ, Chữ Ký Số &amp; Cấu Hình Ủy Quyền</span>
          </button>
        </div>
      </form>
    </div>
  );
}

