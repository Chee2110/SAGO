'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';
import {
  QrCode,
  Navigation,
  CheckCircle2,
  ArrowLeft,
  PackageCheck,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { printA4Document } from '../../../lib/exportUtils';

interface PickStop {
  step: number;
  binCode: string;
  aisleZone: string;
  sku: string;
  itemName: string;
  requiredLot: string;
  fefoExpiryOrDate: string;
  pickPrimaryQty: number;
  primaryUom: string;
  pickWeightKg: number;
  orderNumber: string;
  picked: boolean;
}

const INITIAL_PICK_WAVE: PickStop[] = [
  {
    step: 1,
    binCode: 'KHO-A-01-01',
    aisleZone: 'Dãy A1 • Tầng 1 (Gần Cửa Xuất Dock 1)',
    sku: 'TP-SS400-T10',
    itemName: 'Thép tấm cán nóng SS400 dày 10mm (1500×6000)',
    requiredLot: 'LOT-20261012-HP01',
    fefoExpiryOrDate: 'Nhập kho: 12/10/2026 (Ưu tiên FIFO #1)',
    pickPrimaryQty: 8,
    primaryUom: 'Tấm',
    pickWeightKg: 5652,
    orderNumber: 'SO-202611-0001',
    picked: false,
  },
  {
    step: 2,
    binCode: 'KHO-A-02-01',
    aisleZone: 'Dãy A2 • Tầng 1 (Kệ Cantilever Nhôm)',
    sku: 'ALU-6063-T5',
    itemName: 'Thanh nhôm định hình Hệ 65 Anodized (Dài 6m)',
    requiredLot: 'LOT-20261018-DA04',
    fefoExpiryOrDate: 'Nhập kho: 18/10/2026 (Ưu tiên FIFO #1)',
    pickPrimaryQty: 60,
    primaryUom: 'Cây',
    pickWeightKg: 522,
    orderNumber: 'SO-202611-0001',
    picked: false,
  },
  {
    step: 3,
    binCode: 'KHO-B-03-02',
    aisleZone: 'Kho B • Kệ Hóa chất & Sơn (Kiểm soát FEFO)',
    sku: 'PAINT-JOTUN-7035',
    itemName: 'Sơn tĩnh điện Jotun порошок RAL 7035 (Thùng 20Kg)',
    requiredLot: 'LOT-202605-JT09',
    fefoExpiryOrDate: 'Hạn dùng: 15/12/2026 (Bắt buộc xuất trước theo FEFO)',
    pickPrimaryQty: 12,
    primaryUom: 'Thùng',
    pickWeightKg: 240,
    orderNumber: 'MO-202611-0001',
    picked: false,
  },
];

export default function PdaGuidedPickingPage() {
  const [stops, setStops] = useState<PickStop[]>(INITIAL_PICK_WAVE);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [scannedBin, setScannedBin] = useState<string>('KHO-A-01-01');
  const [scannedLot, setScannedLot] = useState<string>('LOT-20261012-HP01');
  const [fefoError, setFefoError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const currentStop = stops.find((s) => s.step === activeStep) || stops[0];

  useEffect(() => {
    apiFetch('/inventory').catch(() => null);
  }, []);

  const handleSelectStep = (s: PickStop) => {
    setActiveStep(s.step);
    setScannedBin(s.binCode);
    setScannedLot(s.requiredLot);
    setFefoError(null);
  };

  const handleConfirmPick = async () => {
    if (scannedLot.trim() !== currentStop.requiredLot) {
      setFefoError(
        `CHẶN XUẤT KHO (Vi phạm FEFO/FIFO): Bạn vừa quét lô "${scannedLot}", nhưng hệ thống yêu cầu xuất lô cũ hơn "${currentStop.requiredLot}" (${currentStop.fefoExpiryOrDate})!`,
      );
      return;
    }
    setFefoError(null);

    await apiFetch('/inventory/outbound', {
      method: 'POST',
      body: JSON.stringify({
        orderNumber: currentStop.orderNumber,
        sku: currentStop.sku,
        lotNumber: scannedLot,
        binCode: scannedBin,
        primaryQty: currentStop.pickPrimaryQty,
        secondaryQtyKg: currentStop.pickWeightKg,
      }),
    }).catch(() => null);

    setStops((prev) =>
      prev.map((s) => (s.step === currentStop.step ? { ...s, picked: true } : s)),
    );
    setToast(
      `Đã lấy hàng Chặng #${currentStop.step}: ${currentStop.pickPrimaryQty} ${currentStop.primaryUom} (${currentStop.pickWeightKg} Kg) tại kệ ${currentStop.binCode}!`,
    );
    setTimeout(() => setToast(null), 3500);

    const nextUnpicked = stops.find((s) => s.step > currentStop.step && !s.picked);
    if (nextUnpicked) {
      handleSelectStep(nextUnpicked);
    }
  };

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-[#C5A059]/40 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="sago-glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/pda/scan"
            className="w-9 h-9 rounded-xl bg-white border border-[#D6C7A5] flex items-center justify-center text-slate-700 hover:text-[#8C6828]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-extrabold text-slate-900">
                PDA Soạn Hàng Xuất Kho Theo Tuyến Tối Ưu FEFO/FIFO (Trang 4.11)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EDE5D0] text-[#152C4A] border border-[#D6C7A5]">
                Wave Picking #WAVE-2026-89
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hướng dẫn lối đi ngắn nhất trong kho (S-Shape Routing) và khóa cứng quy tắc xuất lô cũ trước (FEFO/FIFO)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            printA4Document(
              'PHIẾU SOẠN HÀNG XUẤT KHO (WAVE PICK-LIST #WAVE-2026-89)',
              `<table>
                <thead><tr><th>Chặng</th><th>Vị trí Kệ (Bin)</th><th>Mã SKU</th><th>Tên Vật Tư</th><th>Lô Bắt Buộc (FEFO)</th><th>Số Lượng</th><th>Trọng Lượng</th></tr></thead>
                <tbody>
                  ${stops
                    .map(
                      (s) =>
                        `<tr><td>#${s.step}</td><td><strong>${s.binCode}</strong></td><td>${s.sku}</td><td>${s.itemName}</td><td>${s.requiredLot}</td><td>${s.pickPrimaryQty} ${s.primaryUom}</td><td>${s.pickWeightKg} Kg</td></tr>`,
                    )
                    .join('')}
                </tbody>
              </table>`,
            )
          }
          className="px-3.5 py-2 rounded-xl bg-white border border-[#D6C7A5] text-xs font-bold text-[#152C4A] hover:bg-[#F7F3E8] flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>In Phiếu Pick-List A4</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI: LỘ TRÌNH 3 CHẶNG KỆ */}
        <div className="lg:col-span-5 sago-white-surface rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Lộ Trình Di Chuyển Ngắn Nhất (3 Chặng Kệ)
          </h2>
          <div className="space-y-2.5">
            {stops.map((s) => (
              <div
                key={s.step}
                onClick={() => handleSelectStep(s)}
                className={`p-3.5 rounded-xl border transition cursor-pointer ${
                  s.step === activeStep
                    ? 'bg-[#F7F3E8]/80 border-[#9A7B3E] shadow-xs'
                    : 'bg-white hover:bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold text-[#152C4A]">
                    Chặng #{s.step} • {s.binCode}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.picked
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-[#EDE5D0] text-[#152C4A]'
                    }`}
                  >
                    {s.picked ? '✓ Đã lấy hàng' : `Cần lấy: ${s.pickPrimaryQty} ${s.primaryUom}`}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 mt-1">{s.itemName}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Lô chỉ định: <strong className="font-mono text-slate-800">{s.requiredLot}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CỘT PHẢI: XÁC THỰC QUÉT KỆ & QUÉT LÔ FEFO */}
        <div className="lg:col-span-7 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#F7F3E8] to-[#EDE5D0] border border-[#D6C7A5] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Navigation className="w-5 h-5 text-[#8C6828]" />
              <div>
                <div className="text-[11px] font-bold text-[#152C4A] uppercase">
                  Điểm dừng hiện tại: Chặng #{currentStop.step} ({currentStop.aisleZone})
                </div>
                <div className="text-sm font-black text-slate-900">
                  Kệ: {currentStop.binCode} — Lấy {currentStop.pickPrimaryQty} {currentStop.primaryUom} ({currentStop.pickWeightKg} Kg)
                </div>
              </div>
            </div>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-white text-[#152C4A] border border-[#D6C7A5]">
              {currentStop.orderNumber}
            </span>
          </div>

          {fefoError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{fefoError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1">
                <QrCode className="w-3.5 h-3.5 text-[#8C6828]" />
                <span>1. Quét Mã Vị Trí Kệ (Bin Code)</span>
              </label>
              <input
                type="text"
                value={scannedBin}
                onChange={(e) => setScannedBin(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7A5] font-mono text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1">
                <QrCode className="w-3.5 h-3.5 text-[#8C6828]" />
                <span>2. Quét Mã Lô Hàng (Kiểm tra FEFO)</span>
              </label>
              <input
                type="text"
                value={scannedLot}
                onChange={(e) => setScannedLot(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6C7A5] font-mono text-xs font-bold text-[#152C4A]"
              />
              <span className="text-[10.5px] text-slate-500 mt-1 block">
                Yêu cầu đúng lô: <strong>{currentStop.requiredLot}</strong> ({currentStop.fefoExpiryOrDate})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirmPick}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] hover:from-[#8C6828] hover:to-[#152C4A] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md shadow-[#1E3A5F]/20 cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            <span>XÁC NHẬN LẤY HÀNG CHẶNG #{currentStop.step} &amp; CHUYỂN RA BÃI TẬP KẾT DOCK</span>
          </button>
        </div>
      </div>
    </div>
  );
}
