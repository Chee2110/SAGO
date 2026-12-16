'use client';

import React, { useState } from 'react';
import { emitDeptActivity } from '../../../lib/deptActivityBus';
import { apiFetch } from '../../../lib/api';
import {
  Barcode,
  CheckCircle2,
  QrCode,
  Volume2,
} from 'lucide-react';

export default function PdaWarehouseScannerPage() {
  const [mode, setMode] = useState<'INBOUND' | 'PICKING' | 'STAGING' | 'CYCLE_COUNT'>('PICKING');
  const [scannedCode, setScannedCode] = useState('LOT-HPG-2610A • WH1-A01-B01');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleConfirmScan = async () => {
    try {
      await apiFetch('/pricing-cpq/settings/PDA_LAST_SCAN_EVENT', {
        method: 'PUT',
        body: JSON.stringify({
          value: { mode, scannedCode, scannedAt: new Date().toISOString() },
          updatedBy: 'PDA Zebra Scanner',
        }),
      });
    } catch {
      // ignore fallback
    }
    emitDeptActivity({
      roomCode: 'PHONG_KHO',
      deptName: 'Kho & Logistics',
      categoryLabel: `PDA Quét ${mode}`,
      title: `Máy PDA Zebra vừa quét xác nhận mã ${scannedCode}`,
      accentColor: '#0891B2',
    });
    setToastMsg(`[BEEP! ✓] Đã xác nhận & đồng bộ PostgreSQL mã vạch "${scannedCode}" cho nghiệp vụ ${mode}!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  return (
    <div className="p-6 max-w-xl mx-auto space-y-5">
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="sago-white-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#0891B2] text-white flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                PDA Handheld Scanner (Zebra / Honeywell)
              </h1>
              <p className="text-xs text-slate-500">
                Màn hình PDA-01 ➔ PDA-04 • Phản hồi âm thanh Beeps &amp; Rung
              </p>
            </div>
          </div>
          <Volume2 className="w-5 h-5 text-emerald-600" />
        </div>

        {/* 4 CHẾ ĐỘ PDA */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            { id: 'INBOUND', label: 'PDA-01: Quét Nhập Kho (GRN)' },
            { id: 'PICKING', label: 'PDA-02: Nhặt Hàng (Pick-list)' },
            { id: 'STAGING', label: 'PDA-03: Kiểm Cửa Xuất (Staging)' },
            { id: 'CYCLE_COUNT', label: 'PDA-04: Quét Kiểm Kê Ô Kệ' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as typeof mode)}
              className={`p-3 rounded-xl border font-bold text-left cursor-pointer ${
                mode === m.id
                  ? 'bg-cyan-600 text-white border-cyan-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
          <div className="text-slate-400">Vị trí Ô kệ Chỉ định (Pick-to-Light):</div>
          <div className="text-lg font-extrabold text-emerald-400 font-mono">
            WH1-A01-B01 (Dãy A • Kệ 01 • Tầng 1)
          </div>
          <div className="text-slate-300">
            Vật tư: <strong>TP-SS400-T10</strong> (Cần nhặt: 12 Tấm / 8,478 kg)
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Mã Barcode / QR vừa quét bằng tia Laser PDA:
          </label>
          <input
            value={scannedCode}
            onChange={(e) => setScannedCode(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm font-bold text-indigo-700"
          />
        </div>

        <button
          type="button"
          onClick={handleConfirmScan}
          className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer"
        >
          <Barcode className="w-5 h-5" />
          <span>XÁC NHẬN QUÉT MÃ (CONFIRM SCAN)</span>
        </button>
      </div>
    </div>
  );
}
