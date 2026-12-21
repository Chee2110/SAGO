'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Boxes, ExternalLink, RefreshCw } from 'lucide-react';

const BOSOL_UI_URL = process.env.NEXT_PUBLIC_BOSOL_UI_URL || 'http://localhost:8001';

export default function DrawingsBosolWorkspacePage() {
  const router = useRouter();
  const [iframeKey, setIframeKey] = useState(0);
  const [online, setOnline] = useState<boolean | null>(null);

  const checkHealth = () => {
    fetch('/api/bosol/health', { cache: 'no-store' })
      .then((r) => setOnline(r.ok))
      .catch(() => setOnline(false));
  };

  useEffect(() => {
    checkHealth();
  }, []);

  // Lắng nghe nút "Chuyển thành Đơn hàng" / "Chuyển thành Báo giá" từ bên trong giao diện BOSOL
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'SAGO_CONVERT_DRAWING' || !data.payload) return;
      try {
        if (data.target === 'quote') {
          localStorage.setItem('sago_ai_extracted_quote', JSON.stringify(data.payload));
          router.push('/crm/quotes/create?fromAi=1');
        } else {
          localStorage.setItem('sago_ai_extracted_order', JSON.stringify(data.payload));
          router.push('/orders/create?fromAi=1');
        }
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [router]);

  return (
    <div className="relative w-full h-dvh bg-white overflow-hidden">
      {/* Nút nhỏ góc dưới trái vùng BOSOL để chuyển nhanh sang bảng Đối chiếu Kho SAGO (4.798 mã) khi cần */}
      <div className="absolute bottom-3 left-4 z-40 hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md text-[11px]">
        <span
          className={`w-2 h-2 rounded-full ${
            online === true
              ? 'bg-emerald-500'
              : online === false
                ? 'bg-rose-500'
                : 'bg-amber-400 animate-pulse'
          }`}
        />
        <span className="font-bold text-slate-700 whitespace-nowrap">
          BOSOL AI {online === true ? 'Online' : online === false ? 'Offline' : '...'}
        </span>
        <Link
          href="/drawings/upload"
          className="px-2 py-0.5 rounded-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold inline-flex items-center gap-1 whitespace-nowrap transition"
        >
          <Boxes className="w-3 h-3" />
          <span>Đối chiếu Kho SAGO</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            checkHealth();
            setIframeKey((k) => k + 1);
          }}
          title="Tải lại giao diện BOSOL AI"
          className="p-1 rounded-full hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
        <a
          href={BOSOL_UI_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Mở toàn màn hình"
          className="p-1 rounded-full hover:bg-slate-100 text-slate-600"
        >
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {online === false ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-3 bg-slate-50">
          <div className="text-base font-extrabold text-slate-900">
            Chưa kết nối được dịch vụ BOSOL AI ({BOSOL_UI_URL})
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Hãy đảm bảo tiến trình <code>bosol-drawing-engine/server.py</code> đang chạy trên cổng{' '}
            <code>8001</code> và Ollama đang hoạt động.
          </p>
          <button
            type="button"
            onClick={() => {
              checkHealth();
              setIframeKey((k) => k + 1);
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            Thử kết nối lại
          </button>
        </div>
      ) : (
        <iframe
          key={iframeKey}
          src={BOSOL_UI_URL}
          title="BOSOL AI — Đọc & Bóc tách Bản vẽ Kỹ thuật"
          allow="microphone; clipboard-read; clipboard-write"
          className="w-full h-full border-0 block bg-white"
        />
      )}
    </div>
  );
}
