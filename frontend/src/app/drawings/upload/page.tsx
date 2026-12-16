'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { exportToCsv } from '@/lib/exportUtils';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  FileCode,
  FileText,
  Layers,
  Play,
  Sparkles,
  UploadCloud,
} from 'lucide-react';

interface SplitPageItem {
  pageNumber: number;
  pageType: 'TITLE_BLOCK' | 'DETAIL_DRAWING' | 'BOM_TABLE';
  pageTypeLabel: string;
  drawingCode: string;
  title: string;
  roiCount: number;
  confidence: number;
  status: 'READY' | 'NEEDS_REVIEW';
}

const INITIAL_PAGES: SplitPageItem[] = [
  {
    pageNumber: 1,
    pageType: 'TITLE_BLOCK',
    pageTypeLabel: 'Khung tên & Bản vẽ lắp tổng thể',
    drawingCode: 'BV-CK-2026-08-P1',
    title: 'Cụm Mặt Bích Tròn Ø300 & Trục Truyền Động C45 (Tỷ lệ 1:5 - Khổ A1)',
    roiCount: 6,
    confidence: 98.4,
    status: 'READY',
  },
  {
    pageNumber: 2,
    pageType: 'DETAIL_DRAWING',
    pageTypeLabel: 'Bản vẽ tách chi tiết & Dung sai hình học',
    drawingCode: 'BV-CK-2026-08-P2',
    title: 'Chi tiết Gân Tăng Cứng SS400 (Vát mép 45°) & Rãnh Then Trục Ø80 k6',
    roiCount: 8,
    confidence: 94.2,
    status: 'READY',
  },
  {
    pageNumber: 3,
    pageType: 'BOM_TABLE',
    pageTypeLabel: 'Trang Bảng kê vật tư tiêu chuẩn (Bill of Materials)',
    drawingCode: 'BV-CK-2026-08-P3',
    title: 'Bảng tổng hợp phôi thép SS400, trục C45 và cụm bu lông cường độ cao 8.8',
    roiCount: 4,
    confidence: 74.5,
    status: 'NEEDS_REVIEW',
  },
];

export default function DrawingMultiPageUploadPage() {
  const [fileName, setFileName] = useState('Ho_So_Ban_Ve_Che_Tao_Mat_Bich_Rev02_MultiPage.pdf');
  const [stepIndex, setStepIndex] = useState(4);
  const [pages, setPages] = useState<SplitPageItem[]>(INITIAL_PAGES);

  useEffect(() => {
    apiFetch<any[]>('/technical/drawings')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0 && res[0]?.drawingCode) {
          setFileName(`${res[0].drawingCode}_MultiPage.pdf`);
        }
      })
      .catch(() => {});
  }, []);

  const simulatePipeline = () => {
    setStepIndex(0);
    [1, 2, 3, 4].forEach((s, idx) => {
      setTimeout(() => {
        setStepIndex(s);
      }, (idx + 1) * 450);
    });
  };

  const PIPELINE_STEPS = [
    '1. Upload tệp Vector PDF / TIFF (≥ 300 DPI)',
    '2. Tự động tách trang & Khử nhiễu OpenCV',
    '3. Phân loại Trang Khung tên vs Trang Bảng kê BOM',
    '4. Khoanh vùng RoI Segmentation (YOLOv8)',
    '5. Bóc tách BOM & Khớp mã kho (Gemini 1.5 Flash)',
  ];

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6366F1] to-[#4338CA] text-white flex items-center justify-center shadow-md">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Upload &amp; Xử lý Bản vẽ Kỹ thuật Đa trang (Multi-Page CAD/PDF Processor)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                Trang 3.2 • SCR-19 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hỗ trợ kéo thả hồ sơ bản vẽ PDF đa trang, DWG, DXF (≥ 300 DPI), tự động tách trang và phân loại Khung tên / Bảng kê chi tiết
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO-MultiPage-CAD-ROI',
                ['Trang', 'Phân loại', 'Mã Bản vẽ', 'Tiêu đề', 'Số vùng RoI', 'Độ tin cậy (%)'],
                pages.map((p) => [
                  p.pageNumber,
                  p.pageTypeLabel,
                  p.drawingCode,
                  p.title,
                  p.roiCount,
                  p.confidence,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={simulatePipeline}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 text-indigo-600" />
            <span>Chạy lại Pipeline AI</span>
          </button>
          <Link
            href="/drawings/BV-CK-2026-08/review"
            className="px-4 py-2 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mở Dual-Screen Review</span>
          </Link>
        </div>
      </div>

      {/* 2. VÙNG KÉO THẢ & TIẾN TRÌNH WEBSOCKET REALTIME */}
      <div className="sago-white-surface rounded-2xl p-6 space-y-5">
        <div
          onClick={simulatePipeline}
          className="p-6 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50/70 transition text-center cursor-pointer"
        >
          <UploadCloud className="w-10 h-10 text-indigo-600 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-900">
            Kéo thả tệp Bản vẽ PDF đa trang, AutoCAD (.DWG / .DXF) hoặc Ảnh Scan khổ A0/A1 (≥ 300 DPI)
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Tệp đang xử lý: <strong className="text-indigo-700 font-mono">{fileName}</strong> (3 trang • 14.8 MB)
          </div>
        </div>

        {/* 5-STEP PROGRESS */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {PIPELINE_STEPS.map((label, idx) => {
            const done = idx <= stepIndex;
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${
                  done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    done ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. DANH SÁCH CÁC TRANG ĐÃ TÁCH TỰ ĐỘNG (FLOATING WHITE SURFACE) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Kết quả Tự động Tách trang &amp; Phân loại Vùng Nhận diện (RoI Classification)
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Tổng cộng: 18 vùng Bounding Box đã trích xuất
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Trang</th>
                <th className="p-3.5">Phân loại Trang Tự động</th>
                <th className="p-3.5">Mã Bản vẽ &amp; Tiêu đề Khung tên</th>
                <th className="p-3.5 text-center">Số hộp RoI</th>
                <th className="p-3.5 text-center">Độ tin cậy AI</th>
                <th className="p-3.5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pages.map((p) => (
                <tr key={p.pageNumber} className="hover:bg-slate-50">
                  <td className="p-3.5 font-extrabold text-slate-900">Trang #{p.pageNumber}</td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                      {p.pageTypeLabel}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-indigo-700">{p.drawingCode}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{p.title}</div>
                  </td>
                  <td className="p-3.5 text-center font-bold text-slate-800">
                    {p.roiCount} vùng
                  </td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        p.confidence >= 80
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {p.confidence}%
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <Link
                      href={`/drawings/${p.drawingCode}/review`}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1"
                    >
                      <span>Soi Dual-Screen</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

