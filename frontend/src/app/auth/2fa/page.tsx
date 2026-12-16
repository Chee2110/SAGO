'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function TwoFactorAuthPage() {
  const router = useRouter();
  const [otp, setOtp] = useState('689241');
  const [verified, setVerified] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setVerified(true);
    setTimeout(() => {
      router.push('/');
    }, 1000);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <div className="w-full max-w-md sago-glass-panel rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900">
              Xác Thực Bảo Mật 2 Lớp 2FA (Trang 1.3)
            </h1>
            <p className="text-xs text-slate-500">
              Nhập mã 6 số từ Google Authenticator hoặc tin nhắn Zalo ZNS OTP
            </p>
          </div>
        </div>

        {verified ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs font-extrabold text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Xác thực 2FA thành công! Đang chuyển vào Trung tâm Điều hành SAGO...</span>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Mã xác thực 6 chữ số (TOTP / Zalo OTP)
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-[#C5B28A] font-mono text-xl font-black tracking-[0.5em] text-center text-[#152C4A]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white font-extrabold shadow-md cursor-pointer"
            >
              Xác Nhận Mã 2FA &amp; Vào Hệ Thống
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
          <Link href="/auth/forgot-password" className="text-[#8C6828] font-bold hover:underline">
            Gửi lại mã OTP
          </Link>
        </div>
      </div>
    </div>
  );
}

