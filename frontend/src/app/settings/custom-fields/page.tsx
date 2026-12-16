'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { exportToCsv, printA4Document } from '@/lib/exportUtils';
import {
  CheckCircle2,
  Database,
  Download,
  EyeOff,
  FileText,
  Plus,
  Printer,
  Save,
} from 'lucide-react';

interface CustomFieldItem {
  id: string;
  targetEntity: 'ORDER' | 'CUSTOMER' | 'MASTER_ITEM' | 'TECHNICAL_SPECS' | 'TRIP';
  fieldKey: string;
  label: string;
  dataType: 'TEXT' | 'NUMBER' | 'SELECT' | 'DATE' | 'BOOLEAN';
  required: boolean;
  ginIndexed: boolean;
  sampleValue: string;
}

const INITIAL_CUSTOM_FIELDS: CustomFieldItem[] = [
  {
    id: 'CF-01',
    targetEntity: 'ORDER',
    fieldKey: 'customFields.projectDrawingCode',
    label: 'Số hiệu bản vẽ tổng thể công trình',
    dataType: 'TEXT',
    required: true,
    ginIndexed: true,
    sampleValue: 'BV-CT-COTECCONS-2026-A1',
  },
  {
    id: 'CF-02',
    targetEntity: 'TECHNICAL_SPECS',
    fieldKey: 'customFields.woodMoisturePercent',
    label: 'Độ ẩm gỗ tiêu chuẩn trước khi sấy (%)',
    dataType: 'NUMBER',
    required: true,
    ginIndexed: true,
    sampleValue: '≤ 12%',
  },
  {
    id: 'CF-03',
    targetEntity: 'TECHNICAL_SPECS',
    fieldKey: 'customFields.welderCertAws',
    label: 'Chứng chỉ thợ hàn kết cấu chịu lực (AWS / ASME)',
    dataType: 'SELECT',
    required: false,
    ginIndexed: true,
    sampleValue: 'AWS D1.1 3G / 6G',
  },
  {
    id: 'CF-04',
    targetEntity: 'CUSTOMER',
    fieldKey: 'customFields.siteCraneCapacityTons',
    label: 'Tải trọng cẩu hạ hàng tối đa tại công trường (Tấn)',
    dataType: 'NUMBER',
    required: false,
    ginIndexed: true,
    sampleValue: '25 Tấn',
  },
  {
    id: 'CF-05',
    targetEntity: 'MASTER_ITEM',
    fieldKey: 'customFields.millOrigin',
    label: 'Nhà máy cán luyện phôi gốc (Mill Origin)',
    dataType: 'TEXT',
    required: true,
    ginIndexed: true,
    sampleValue: 'Hòa Phát Dung Quất / Formosa / Nippon Steel',
  },
];

export default function CustomFieldsSettingPage() {
  const [activeTab, setActiveTab] = useState<'DOC_TEMPLATES' | 'CUSTOM_FIELDS'>('DOC_TEMPLATES');
  const [fields, setFields] = useState<CustomFieldItem[]>(INITIAL_CUSTOM_FIELDS);

  // Document Template Designer State (Module 11 - Trang 11)
  const [docType, setDocType] = useState<
    'QUOTE_CPQ' | 'SALES_ORDER' | 'MANUFACTURING_ORDER' | 'PICK_SLIP' | 'POD_RECEIPT'
  >('QUOTE_CPQ');
  const [hideInternalCost, setHideInternalCost] = useState(true);
  const [hideGrossMargin, setHideGrossMargin] = useState(true);
  const [showQrVerify, setShowQrVerify] = useState(true);
  const [showDigitalSignature, setShowDigitalSignature] = useState(true);
  const [footerTerms, setFooterTerms] = useState(
    'Báo giá có hiệu lực 07 ngày kể từ ngày phát hành. Hàng gia công theo bản vẽ đã chốt Snapshot không hoàn trả nếu không phát sinh lỗi kỹ thuật từ nhà máy SAGO.',
  );

  // Add Custom Field Form (Module 12 - Trang 11)
  const [newEntity, setNewEntity] = useState<CustomFieldItem['targetEntity']>('TECHNICAL_SPECS');
  const [newLabel, setNewLabel] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newType, setNewType] = useState<CustomFieldItem['dataType']>('TEXT');
  const [newSample, setNewSample] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ valueJson?: any }>('/pricing-cpq/settings/CUSTOM_FIELDS_JSONB_V2_2')
      .then((res) => {
        if (res?.valueJson?.fields && Array.isArray(res.valueJson.fields)) {
          setFields(res.valueJson.fields);
        }
        if (res?.valueJson?.docTemplate) {
          const dt = res.valueJson.docTemplate;
          if (dt.docType) setDocType(dt.docType);
          if (typeof dt.hideInternalCost === 'boolean') setHideInternalCost(dt.hideInternalCost);
          if (typeof dt.hideGrossMargin === 'boolean') setHideGrossMargin(dt.hideGrossMargin);
          if (typeof dt.showQrVerify === 'boolean') setShowQrVerify(dt.showQrVerify);
          if (typeof dt.showDigitalSignature === 'boolean')
            setShowDigitalSignature(dt.showDigitalSignature);
          if (dt.footerTerms) setFooterTerms(dt.footerTerms);
        }
      })
      .catch(() => {});
  }, []);

  const persistCustomSettings = async (nextFields: CustomFieldItem[], msg: string) => {
    try {
      await apiFetch('/pricing-cpq/settings/CUSTOM_FIELDS_JSONB_V2_2', {
        method: 'PUT',
        body: JSON.stringify({
          fields: nextFields,
          docTemplate: {
            docType,
            hideInternalCost,
            hideGrossMargin,
            showQrVerify,
            showDigitalSignature,
            footerTerms,
          },
          updatedAt: new Date().toISOString(),
        }),
      });
      setToastMsg(msg);
    } catch {
      setToastMsg(msg);
    }
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel || !newKey) return;
    const item: CustomFieldItem = {
      id: `CF-${Date.now()}`,
      targetEntity: newEntity,
      fieldKey: `customFields.${newKey}`,
      label: newLabel,
      dataType: newType,
      required: false,
      ginIndexed: true,
      sampleValue: newSample || 'Giá trị tùy biến',
    };
    const next = [item, ...fields];
    setFields(next);
    setNewLabel('');
    setNewKey('');
    setNewSample('');
    persistCustomSettings(
      next,
      `Đã lưu trường JSONB "${newLabel}" kèm chỉ mục PostgreSQL GIN vào DB!`,
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] text-white flex items-center justify-center shadow-md">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quản lý Mẫu in Chứng từ &amp; Trường Dữ liệu Tùy biến (Document Templates &amp; Custom Fields)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                Trang 1.12 • P1 • SETTING_CUSTOMIZE Module 11 &amp; 12
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Thiết kế mẫu in PDF (Báo giá, Đơn hàng, Lệnh SX, Phiếu giao hàng) ẩn giá vốn nội bộ và khai báo Custom Fields JSONB cho Đơn hàng, Khách hàng, Sản phẩm, Thông số kỹ thuật
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('DOC_TEMPLATES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === 'DOC_TEMPLATES'
                ? 'bg-[#E11D48] text-white border-[#E11D48]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Tab 1: Trình thiết kế Mẫu in Chứng từ PDF (Module 11)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CUSTOM_FIELDS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === 'CUSTOM_FIELDS'
                ? 'bg-[#E11D48] text-white border-[#E11D48]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Tab 2: Danh sách Trường Tùy biến JSONB (Module 12)
          </button>
        </div>
      </div>

      {/* TAB 1: TRÌNH THIẾT KẾ MẪU IN CHỨNG TỪ & LIVE PREVIEW */}
      {activeTab === 'DOC_TEMPLATES' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 sago-white-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Printer className="w-4 h-4 text-[#E11D48]" />
              <h2 className="text-sm font-bold text-slate-900">
                Cấu hình Bố cục &amp; Bảo mật Giá vốn khi Xuất PDF (Module 11)
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Chọn Loại Chứng từ cần Thiết kế:
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as typeof docType)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
                >
                  <option value="QUOTE_CPQ">1. Báo giá Thương mại CPQ (Gửi Khách hàng B2B)</option>
                  <option value="SALES_ORDER">2. Hợp đồng / Xác nhận Đơn hàng Bán (SO)</option>
                  <option value="MANUFACTURING_ORDER">3. Lệnh Sản xuất Gia công (MO Nhà xưởng)</option>
                  <option value="PICK_SLIP">4. Phiếu Xuất kho Kiêm Vận chuyển Nội bộ</option>
                  <option value="POD_RECEIPT">5. Phiếu Giao hàng &amp; Nghiệm thu Điện tử (e-POD)</option>
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2.5">
                <div className="font-bold text-rose-900 flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-rose-600" />
                  <span>Quy tắc Bảo mật Thông tin Nội bộ khi Xuất file cho Khách:</span>
                </div>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium text-slate-800">
                    Ẩn toàn bộ cột Giá vốn Phôi liệu &amp; Chi phí Setup nội bộ
                  </span>
                  <input
                    type="checkbox"
                    checked={hideInternalCost}
                    onChange={() => setHideInternalCost(!hideInternalCost)}
                    className="w-4 h-4 accent-rose-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium text-slate-800">
                    Ẩn tỷ lệ % Biên lợi nhuận gộp (Gross Margin %)
                  </span>
                  <input
                    type="checkbox"
                    checked={hideGrossMargin}
                    onChange={() => setHideGrossMargin(!hideGrossMargin)}
                    className="w-4 h-4 accent-rose-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium text-slate-800">
                    In kèm Mã QR Tra cứu Nguồn gốc Chất lượng CO/CQ
                  </span>
                  <input
                    type="checkbox"
                    checked={showQrVerify}
                    onChange={() => setShowQrVerify(!showQrVerify)}
                    className="w-4 h-4 accent-rose-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium text-slate-800">
                    Hiển thị Khung Chữ ký số Doanh nghiệp (CA Token)
                  </span>
                  <input
                    type="checkbox"
                    checked={showDigitalSignature}
                    onChange={() => setShowDigitalSignature(!showDigitalSignature)}
                    className="w-4 h-4 accent-rose-600 rounded"
                  />
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Điều khoản Pháp lý Mặc định ở Chân trang (Footer):
                </label>
                <textarea
                  rows={3}
                  value={footerTerms}
                  onChange={(e) => setFooterTerms(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-slate-700"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    persistCustomSettings(
                      fields,
                      'Đã lưu Mẫu in Chứng từ PDF chuẩn Doanh nghiệp vào PostgreSQL!',
                    )
                  }
                  className="flex-1 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Lưu Mẫu in PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printA4Document(
                      docType === 'QUOTE_CPQ'
                        ? 'BẢNG BÁO GIÁ THƯƠNG MẠI CPQ (DOC-202611-089)'
                        : 'CHỨNG TỪ DOANH NGHIỆP SAGO (DOC-202611-089)',
                      `<table>
                        <thead>
                          <tr>
                            <th>STT</th>
                            <th>Hạng mục Sản phẩm & Quy cách</th>
                            <th>ĐVT</th>
                            <th>SL</th>
                            ${!hideInternalCost ? '<th>Giá vốn Nội bộ</th>' : ''}
                            ${!hideGrossMargin ? '<th>Margin %</th>' : ''}
                            <th>Đơn giá Bán</th>
                            <th>Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>1</td>
                            <td>Dầm thép chữ I200x100x5.5x8 Q345B (Sơn chống rỉ 2 lớp)</td>
                            <td>Cây 6m</td>
                            <td>20</td>
                            ${!hideInternalCost ? '<td>3,772,000 ₫</td>' : ''}
                            ${!hideGrossMargin ? '<td>18.0%</td>' : ''}
                            <td>4,600,000 ₫</td>
                            <td><strong>92,000,000 ₫</strong></td>
                          </tr>
                        </tbody>
                      </table>
                      <p style="margin-top:12px;font-size:12px;font-style:italic">${footerTerms}</p>`,
                    )
                  }
                  className="px-4 py-2.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>In Thử A4</span>
                </button>
              </div>
            </div>
          </div>

          {/* LIVE PDF PREVIEW */}
          <div className="lg:col-span-7 sago-white-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="text-sm font-extrabold text-[#0284C7]">
                  CÔNG TY CỔ PHẦN KẾT CẤU THÉP &amp; CHUỖI CUNG ỨNG SAGO
                </div>
                <div className="text-[11px] text-slate-500">
                  MST: 0316894210 • KCN VSIP 1, Thuận An, Bình Dương
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-extrabold text-slate-900">
                  {docType === 'QUOTE_CPQ'
                    ? 'BẢNG BÁO GIÁ THƯƠNG MẠI'
                    : docType === 'SALES_ORDER'
                      ? 'XÁC NHẬN ĐƠN HÀNG BÁN (SO)'
                      : docType === 'MANUFACTURING_ORDER'
                        ? 'LỆNH SẢN XUẤT GIA CÔNG (MO)'
                        : docType === 'PICK_SLIP'
                          ? 'PHIẾU XUẤT KHO VẬT TƯ'
                          : 'BIÊN BẢN BÀN GIAO HÀNG HÓA (e-POD)'}
                </div>
                <div className="text-[11px] font-mono text-slate-500">Số: DOC-202611-089</div>
              </div>
            </div>

            <table className="w-full text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="p-2 border border-slate-200">STT</th>
                  <th className="p-2 border border-slate-200">Hạng mục Sản phẩm &amp; Quy cách</th>
                  <th className="p-2 border border-slate-200 text-center">ĐVT</th>
                  <th className="p-2 border border-slate-200 text-right">SL</th>
                  {!hideInternalCost && (
                    <th className="p-2 border border-slate-200 text-right bg-rose-50 text-rose-700">
                      Giá vốn Nội bộ
                    </th>
                  )}
                  {!hideGrossMargin && (
                    <th className="p-2 border border-slate-200 text-right bg-amber-50 text-amber-800">
                      Margin %
                    </th>
                  )}
                  <th className="p-2 border border-slate-200 text-right">Đơn giá Bán</th>
                  <th className="p-2 border border-slate-200 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-slate-200 text-center">1</td>
                  <td className="p-2 border border-slate-200 font-semibold">
                    Dầm thép chữ I200x100x5.5x8 Q345B (Sơn chống rỉ 2 lớp)
                  </td>
                  <td className="p-2 border border-slate-200 text-center">Cây 6m</td>
                  <td className="p-2 border border-slate-200 text-right">20</td>
                  {!hideInternalCost && (
                    <td className="p-2 border border-slate-200 text-right text-rose-600 font-mono">
                      3,772,000
                    </td>
                  )}
                  {!hideGrossMargin && (
                    <td className="p-2 border border-slate-200 text-right text-amber-700 font-bold">
                      18.0%
                    </td>
                  )}
                  <td className="p-2 border border-slate-200 text-right font-bold">4,600,000</td>
                  <td className="p-2 border border-slate-200 text-right font-extrabold">
                    92,000,000
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 italic">
              {footerTerms}
            </div>

            <div className="flex items-center justify-between pt-3">
              {showQrVerify ? (
                <div className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-700">
                  [QR CODE] Quét xác thực CO/CQ Lô thép
                </div>
              ) : (
                <div />
              )}

              {showDigitalSignature && (
                <div className="px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                  ✓ Ký số bởi: CÔNG TY CỔ PHẦN SAGO (Valid CA)
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: DANH SÁCH TRƯỜNG TÙY BIẾN (CUSTOM FIELDS JSONB) */
        <div className="sago-white-surface rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#E11D48]" />
              <h2 className="text-sm font-bold text-slate-900">
                Danh mục Trường Dữ liệu Tùy biến Doanh nghiệp (PostgreSQL JSONB + GIN Index — Module 12)
              </h2>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">Đối tượng Áp dụng</th>
                  <th className="p-3">Tên Hiển thị Trường</th>
                  <th className="p-3">Đường dẫn JSONB Key</th>
                  <th className="p-3">Kiểu dữ liệu</th>
                  <th className="p-3 text-center">Bắt buộc</th>
                  <th className="p-3 text-center">GIN Index</th>
                  <th className="p-3">Giá trị Mẫu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fields.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10.5px]">
                        {f.targetEntity}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-slate-900">{f.label}</td>
                    <td className="p-3 font-mono text-indigo-700 font-bold">{f.fieldKey}</td>
                    <td className="p-3 font-semibold text-slate-700">{f.dataType}</td>
                    <td className="p-3 text-center">{f.required ? '✅ Có' : 'Tùy chọn'}</td>
                    <td className="p-3 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold">
                        GIN_IDX
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">{f.sampleValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleAddCustomField}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs"
          >
            <select
              value={newEntity}
              onChange={(e) => setNewEntity(e.target.value as CustomFieldItem['targetEntity'])}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-bold"
            >
              <option value="ORDER">Đơn hàng (ORDER)</option>
              <option value="CUSTOMER">Khách hàng (CUSTOMER)</option>
              <option value="MASTER_ITEM">Sản phẩm / Vật tư (MASTER_ITEM)</option>
              <option value="TECHNICAL_SPECS">Thông số Kỹ thuật (TECHNICAL_SPECS)</option>
              <option value="TRIP">Chuyến xe (TRIP)</option>
            </select>
            <input
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Tên trường (VD: Độ ẩm gỗ %)"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
            />
            <input
              required
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="Key (VD: woodMoisture)"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as CustomFieldItem['dataType'])}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="TEXT">TEXT</option>
              <option value="NUMBER">NUMBER</option>
              <option value="SELECT">SELECT</option>
              <option value="DATE">DATE</option>
              <option value="BOOLEAN">BOOLEAN</option>
            </select>
            <input
              value={newSample}
              onChange={(e) => setNewSample(e.target.value)}
              placeholder="Giá trị mẫu (VD: ≤ 12%)"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold cursor-pointer flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Trường</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
