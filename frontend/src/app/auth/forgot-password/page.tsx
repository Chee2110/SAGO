'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('admin@sago.vn');
  const [channel, setChannel] = useState<'EMAIL' | 'ZALO_OTP'>('ZALO_OTP');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <div className="w-full max-w-md sago-glass-panel rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900">
              Khôi Phục Mật Khẩu Đa Kênh (Trang 1.2)
            </h1>
            <p className="text-xs text-slate-500">
              Nhận mã xác thực OTP qua Zalo ZNS hoặc Email công vụ SAGO
            </p>
          </div>
        </div>

        {sent ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 font-extrabold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Đã gửi mã OTP khôi phục thành công!</span>
            </div>
            <p className="text-slate-600">
              Mã OTP 6 số đã được gửi tới <strong>{identifier}</strong> qua kênh{' '}
              <strong>{channel === 'ZALO_OTP' ? 'Zalo ZNS Doanh nghiệp' : 'Email nội bộ'}</strong>.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Link
                href="/auth/2fa"
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white text-center font-bold"
              >
                Nhập mã OTP (Trang 1.3) →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Chọn kênh nhận mã OTP khôi phục
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel('ZALO_OTP')}
                  className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer ${
                    channel === 'ZALO_OTP'
                      ? 'bg-[#F7F3E8] border-[#9A7B3E] text-[#152C4A]'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Zalo ZNS OTP (Khuyên dùng)
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('EMAIL')}
                  className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer ${
                    channel === 'EMAIL'
                      ? 'bg-[#F7F3E8] border-[#9A7B3E] text-[#152C4A]'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Email Công vụ
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Email hoặc Số điện thoại nhân sự
              </label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#D6C7A5]">
                <Mail className="w-4 h-4 text-[#8C6828]" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-transparent outline-none font-semibold text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white font-extrabold shadow-md cursor-pointer"
            >
              Gửi Mã Xác Thực OTP
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-[#E8DFC8] flex items-center justify-between text-xs">
          <Link
            href="/auth/login"
            className="text-slate-600 hover:text-[#8C6828] font-semibold flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Đăng nhập
          </Link>
          <Link href="/" className="text-[#8C6828] font-bold hover:underline">
            Về Trang chủ →
          </Link>
        </div>
      </div>
    </div>
  );
}

