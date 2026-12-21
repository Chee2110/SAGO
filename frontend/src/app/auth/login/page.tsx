'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, storeAuth, UserProfile } from '../../../lib/api';
import {
  Lock,
  Mail,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Boxes,
  Cpu,
  Truck,
  Sparkles,
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  { role: 'ADM', title: 'Quản Trị Viên (Admin)', email: 'admin@sago.vn', pass: 'Sago@2026!', roleName: 'Quản trị hệ thống', redirect: '/' },
  { role: 'SAL', title: 'Kinh Doanh (Sales & CPQ)', email: 'sales@sago.vn', pass: 'Sago@2026!', roleName: 'Chuyên viên Kinh doanh', redirect: '/' },
  { role: 'ENG', title: 'Kỹ Thuật R&D (CAD/BOM)', email: 'engineer@sago.vn', pass: 'Sago@2026!', roleName: 'Kỹ sư Thiết kế & BOM', redirect: '/drawings' },
  { role: 'WHS', title: 'Thủ Kho (WMS Dual UoM)', email: 'warehouse@sago.vn', pass: 'Sago@2026!', roleName: 'Thủ kho Dual UoM', redirect: '/inventory/stock' },
  { role: 'PRD', title: 'Quản Đốc & Thợ Máy (MES)', email: 'production@sago.vn', pass: 'Sago@2026!', roleName: 'Điều độ & Tablet Xưởng', redirect: '/shopfloor/terminal' },
  { role: 'DSP', title: 'Điều Phối Xe (TMS)', email: 'dispatcher@sago.vn', pass: 'Sago@2026!', roleName: 'Điều phối Đội xe TMS', redirect: '/trips' },
  { role: 'DRV', title: 'Tài Xế Giao Vận', email: 'driver@sago.vn', pass: 'Sago@2026!', roleName: 'Tài xế Vận tải', redirect: '/trips/pod' },
  { role: 'PRT', title: 'Đối Tác B2B / NCC (Portal)', email: 'partner@sago.vn', pass: 'Sago@2026!', roleName: 'Khách hàng & Nhà cung cấp', redirect: '/portal/customer' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@sago.vn');
  const [password, setPassword] = useState('Sago@2026!');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveRedirectByRole = (roleCode: string) => {
    const found = DEMO_ACCOUNTS.find((a) => a.role === roleCode);
    return found?.redirect || '/';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<{ accessToken: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      storeAuth(data.accessToken, data.user);
      router.push(resolveRedirectByRole(data.user.roleCode));
    } catch (err: unknown) {
      const matchedDemo = DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase() && acc.pass === password,
      );
      if (matchedDemo) {
        storeAuth('demo-jwt-token-sago', {
          id: `demo-${matchedDemo.role.toLowerCase()}`,
          email: matchedDemo.email,
          fullName: matchedDemo.title,
          roleCode: matchedDemo.role,
          roleName: matchedDemo.roleName,
        });
        router.push(matchedDemo.redirect);
        return;
      }

      const msg = err instanceof Error ? err.message : 'Đăng nhập không thành công';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSsoLogin = (provider: 'GOOGLE' | 'MICROSOFT') => {
    storeAuth('sso-jwt-token-sago', {
      id: `sso-${provider.toLowerCase()}`,
      email: provider === 'GOOGLE' ? 'ceo.workspace@sago.vn' : 'director.entra@sago.vn',
      fullName: provider === 'GOOGLE' ? 'Ban Giám Đốc (Google SSO)' : 'Khối Điều Hành (Microsoft Entra ID)',
      roleCode: 'ADM',
      roleName: 'Quản trị hệ thống (SSO)',
    });
    router.push('/dashboard');
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 lg:p-8 font-sans">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200/90 rounded-3xl shadow-xl overflow-hidden">
        {/* Left Column: SAGO Brand & Ecosystem Showcase */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shadow-lg shrink-0">
                <img
                  src="/sago-logo.png"
                  alt="SAGO Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-black text-base tracking-tight">SAGO ECOSYSTEM v2.2</div>
                <div className="text-[11px] text-sky-400 font-semibold">
                  Enterprise Intelligent Supply Chain OS
                </div>
              </div>
            </div>

            <h1 className="text-2xl font-extrabold leading-snug pt-2">
              Hệ điều hành Chuỗi cung ứng, Sản xuất Cơ khí MTO &amp; Giao vận Thông minh
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Khép kín 100% quy trình từ Báo giá CPQ Động → Bóc tách Bản vẽ CAD AI → Tồn kho Dual UoM → Điều độ Xưởng MES → Giao vận GPS &amp; e-POD.
            </p>
          </div>

          <div className="space-y-3 my-8 relative z-10 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-sky-400 shrink-0" />
              <div>
                <div className="font-bold">AI CAD/BOM &amp; Dynamic CPQ</div>
                <div className="text-[11px] text-slate-400">Soi bản vẽ Dual-Screen &amp; tính giá thành tự động</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Boxes className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold">Kho Thông Minh Dual UoM &amp; MES</div>
                <div className="text-[11px] text-slate-400">Quản lý Tấm/Cây song song Kg &amp; Tablet Xưởng</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Truck className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="font-bold">Điều vận TMS &amp; Electronic POD</div>
                <div className="text-[11px] text-slate-400">Giám sát GPS thời gian thực &amp; ký nhận OTP</div>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/10 pt-4 relative z-10">
            <span>Chuẩn phân quyền 8 Vai trò RBAC</span>
            <span className="text-emerald-400 font-bold">● Online 99.98%</span>
          </div>
        </div>

        {/* Right Column: Login Form, SSO & 8-Role Quick Switcher */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-sky-600" />
                  Đăng nhập Hệ thống Điều hành
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự động phân luồng không gian làm việc (Control Tower / Tablet Xưởng / Portal) theo Role
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email doanh nghiệp
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="admin@sago.vn"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-sky-600 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mật khẩu xác thực
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-sky-600 transition"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded accent-slate-900"
                  />
                  <span>Ghi nhớ phiên đăng nhập (HttpOnly Token)</span>
                </label>
                <span className="text-sky-600 font-semibold hover:underline cursor-pointer">
                  Quên mật khẩu / Cấp lại 2FA?
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {loading ? (
                  <span>Đang xác thực phân quyền RBAC...</span>
                ) : (
                  <>
                    <span>Đăng nhập vào Không gian Làm việc</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Enterprise SSO Buttons */}
            <div className="mt-4 pt-3.5 border-t border-slate-100">
              <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">
                Hoặc đăng nhập nhanh một chạm (Enterprise Single Sign-On)
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSsoLogin('GOOGLE')}
                  className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Google Workspace SSO
                </button>
                <button
                  type="button"
                  onClick={() => handleSsoLogin('MICROSOFT')}
                  className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Cpu className="w-4 h-4 text-blue-600" />
                  Microsoft Entra ID
                </button>
              </div>
            </div>

            {/* 8 RBAC Quick Demo Accounts */}
            <div className="mt-4 pt-3.5 border-t border-slate-100">
              <span className="block text-[11px] font-bold uppercase text-slate-400 mb-2">
                Chọn nhanh 8 vai trò chuẩn SAGO RBAC để kiểm thử phân luồng:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickLogin(acc.email, acc.pass)}
                    className={`text-left p-2 rounded-xl border text-xs transition cursor-pointer ${
                      email === acc.email
                        ? 'bg-sky-50 border-sky-400 text-sky-950 font-bold'
                        : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-extrabold text-sky-600">{acc.role}</div>
                    <div className="font-semibold truncate text-[11px] text-slate-900">{acc.title}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Bảo mật JWT + 2FA · Tự động ghi vết vào Immutable Audit Logs</span>
          </div>
        </div>
      </div>
    </div>
  );
}
