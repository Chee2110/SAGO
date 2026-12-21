import type { Metadata, Viewport } from 'next';
import './globals.css';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import PageTransition3D from '../components/PageTransition3D';
import GlobalAIChatWidget from '../components/GlobalAIChatWidget';
import GlobalTableEnhancer from '../components/GlobalTableEnhancer';
import { Suspense } from 'react';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'SAGO · Hệ Thống Điều Hành Vận Hành & Quản Trị Doanh Nghiệp',
  description:
    'Nền tảng điều hành chuỗi cung ứng, theo dõi luồng đơn hàng và quản trị doanh nghiệp SAGO',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="sago-classic-theme text-[#0F172A] h-dvh overflow-hidden flex antialiased font-sans selection:bg-[#2563EB]/15 selection:text-[#1D4ED8] relative">
        {/* Quầng sáng Bạch Kim & Xanh Dương Công Nghệ (Modern Slate & Cobalt Tech Ambient Glow) */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-blue-500/10 blur-[110px]" />
          <div className="absolute top-12 right-10 w-[420px] h-[420px] rounded-full bg-sky-400/10 blur-[110px]" />
          <div className="absolute -bottom-32 left-1/3 w-[520px] h-[380px] rounded-full bg-indigo-500/8 blur-[120px]" />
        </div>

        <Suspense
          fallback={
            <div className="w-16 bg-white/95 backdrop-blur-xl border-r border-slate-200 z-30" />
          }
        >
          <Sidebar />
        </Suspense>

        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden bg-[#F4F6F9] relative z-10">
          <Suspense fallback={null}>
            <Header />
          </Suspense>

          <main className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden relative bg-[#F4F6F9]">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs font-medium text-slate-500">
                  Đang tải dữ liệu...
                </div>
              }
            >
              <PageTransition3D>{children}</PageTransition3D>
            </Suspense>
          </main>
        </div>

        <Suspense fallback={null}>
          <GlobalAIChatWidget />
        </Suspense>
        <Suspense fallback={null}>
          <GlobalTableEnhancer />
        </Suspense>
      </body>
    </html>
  );
}
