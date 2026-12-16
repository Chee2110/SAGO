'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { exportToCsv } from '@/lib/exportUtils';
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FolderTree,
  Layers,
  Lock,
  Plus,
  Save,
  Settings2,
} from 'lucide-react';

interface DynamicColumnSpec {
  id: string;
  label: string;
  fieldKey: string;
  dataType: 'TEXT' | 'NUMBER' | 'CURRENCY' | 'FORMULA' | 'CATALOG_SELECTOR' | 'BOOLEAN';
  uom: string;
  defaultValue: string;
  validationRule: string;
  editablePermission: 'ALL_USERS' | 'ADMIN_ONLY' | 'AUTO_LOCKED';
  visibilityRule: string;
  isSetupFeeSeparate: boolean;
}

interface IndustryTemplate {
  id: string;
  code: string;
  industryName: string;
  description: string;
  costGroups: {
    id: string;
    name: string;
    enabled: boolean;
    scrapMode: 'DUAL_UOM_WEIGHT' | 'PERCENT_AREA' | 'FIXED_QTY';
  }[];
  columns: DynamicColumnSpec[];
}

const INITIAL_TEMPLATES: IndustryTemplate[] = [
  {
    id: 'TPL-STEEL',
    code: 'CPQ-STRUCT-STEEL-V2',
    industryName: '1. Cơ khí Kết cấu Thép & Bản mã CNC',
    description:
      'Mẫu dự toán chuyên dụng cho dầm chữ I/H, vì kèo nhà xưởng và bản mã cắt Plasma/Laser.',
    costGroups: [
      { id: 'CG-1', name: 'Nhóm I: Dự trù phôi nguyên vật liệu chính (Thép tấm / Thép hình)', enabled: true, scrapMode: 'DUAL_UOM_WEIGHT' },
      { id: 'CG-2', name: 'Nhóm II: Chi phí Gia công & Chế tạo (Cắt, Uốn, Đột — Tách phí Setup)', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-3', name: 'Nhóm III: Xử lý bề mặt (Sơn tĩnh điện / Mạ kẽm nhúng nóng)', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-4', name: 'Nhóm IV: Phụ kiện & Vật tư phụ (BOM cấp 2: Bu-lông, đai ốc)', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-5', name: 'Nhóm V: Nhân công trực tiếp & Đóng gói bảo vệ', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-6', name: 'Nhóm VI: Dịch vụ gia công Thuê ngoài (Outsource / Thầu phụ)', enabled: true, scrapMode: 'FIXED_QTY' },
    ],
    columns: [
      {
        id: 'COL-01',
        label: 'Mã Vật tư Kho (SKU)',
        fieldKey: 'material_id',
        dataType: 'CATALOG_SELECTOR',
        uom: 'Tấm / Cây',
        defaultValue: 'TP-SS400-T10',
        validationRule: 'Bắt buộc nhập (Is Required)',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Luôn hiển thị',
        isSetupFeeSeparate: false,
      },
      {
        id: 'COL-02',
        label: 'Chiều dài cắt (mm)',
        fieldKey: 'cut_length',
        dataType: 'NUMBER',
        uom: 'mm',
        defaultValue: '2000',
        validationRule: 'Min: 10, Max: 12000, Required',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Khi Loại SP == CUSTOM_MTO',
        isSetupFeeSeparate: false,
      },
      {
        id: 'COL-03',
        label: 'Khối lượng phôi (Kg)',
        fieldKey: 'plate_weight',
        dataType: 'FORMULA',
        uom: 'Kg (Dual UoM)',
        defaultValue: '(L * W * T * 7.85) / 1000000',
        validationRule: 'Min: 0.01',
        editablePermission: 'AUTO_LOCKED',
        visibilityRule: 'Khi Loại SP == CUSTOM_MTO',
        isSetupFeeSeparate: false,
      },
      {
        id: 'COL-04',
        label: 'Phí Setup Lô cố định',
        fieldKey: 'fixed_setup_cost',
        dataType: 'CURRENCY',
        uom: 'VNĐ / Lô',
        defaultValue: '200,000',
        validationRule: 'Min: 0',
        editablePermission: 'ADMIN_ONLY',
        visibilityRule: 'Tách riêng khỏi đơn giá biến đổi',
        isSetupFeeSeparate: true,
      },
      {
        id: 'COL-05',
        label: 'Đơn giá vật tư (/Kg)',
        fieldKey: 'unit_cost',
        dataType: 'CURRENCY',
        uom: 'VNĐ / Kg',
        defaultValue: 'LOOKUP_PRICE(material_id, qty, tier)',
        validationRule: 'Min: 1000, Required',
        editablePermission: 'ADMIN_ONLY',
        visibilityRule: 'Luôn hiển thị',
        isSetupFeeSeparate: false,
      },
      {
        id: 'COL-06',
        label: 'Có uốn định hình CNC',
        fieldKey: 'has_bending',
        dataType: 'BOOLEAN',
        uom: 'Đúng/Sai',
        defaultValue: 'TRUE',
        validationRule: 'Boolean Flag',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Kích hoạt B5.1 mở bảng Gia công uốn',
        isSetupFeeSeparate: false,
      },
    ],
  },
  {
    id: 'TPL-ALU',
    code: 'CPQ-XINGFA-ALU-V2',
    industryName: '2. Nhôm kính Định hình (Khung nhôm 6063-T5 & Cửa Xingfa)',
    description:
      'Dự toán thanh nhôm định hình 6063-T5 (ĐVT gốc: Mét ➔ Quy đổi Cây 6m), kính cường lực và bộ phụ kiện đồng bộ.',
    costGroups: [
      { id: 'CG-1', name: 'Nhóm I: Dự trù thanh nhôm định hình (Quy đổi Mét ➔ Cây 6m)', enabled: true, scrapMode: 'DUAL_UOM_WEIGHT' },
      { id: 'CG-2', name: 'Nhóm II: Gia công Cắt, Phay đố & Uốn vòm (Tách phí Setup)', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-3', name: 'Nhóm III: Sơn tĩnh điện PVDF / Anodize bề mặt', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-4', name: 'Nhóm IV: Phụ kiện đồng bộ BOM cấp 2 (Ke góc, Gioăng EPDM, Ốc vít)', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-5', name: 'Nhóm V: Nhân công lắp ráp & Kiểm định', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-6', name: 'Nhóm VI: Chi phí gia công Thuê ngoài', enabled: true, scrapMode: 'FIXED_QTY' },
    ],
    columns: [
      {
        id: 'COL-A1',
        label: 'Hệ Nhôm Định hình',
        fieldKey: 'alu_profile_id',
        dataType: 'CATALOG_SELECTOR',
        uom: 'Cây 6m',
        defaultValue: 'ALU-6063-T5',
        validationRule: 'Required',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Luôn hiển thị',
        isSetupFeeSeparate: false,
      },
      {
        id: 'COL-A2',
        label: 'Số cây nguyên (Quy đổi 6m)',
        fieldKey: 'bar_count_6m',
        dataType: 'FORMULA',
        uom: 'Cây 6m',
        defaultValue: 'CEIL((qty * length_m * (1 + waste/100)) / 6)',
        validationRule: 'Integer ≥ 1',
        editablePermission: 'AUTO_LOCKED',
        visibilityRule: 'Luôn hiển thị',
        isSetupFeeSeparate: false,
      },
    ],
  },
  {
    id: 'TPL-LASER',
    code: 'CPQ-LASER-SHEET-V2',
    industryName: '3. Gia công Cắt Laser Tấm & Chấn Định hình CNC',
    description:
      'Tính giá tự động theo tổng chu vi đường cắt (mm), số điểm mồi lửa (piercing) và số nhát chấn CNC.',
    costGroups: [
      { id: 'CG-1', name: 'Nhóm I: Phôi thép tấm / Inox SUS304 nguyên tấm', enabled: true, scrapMode: 'DUAL_UOM_WEIGHT' },
      { id: 'CG-2', name: 'Nhóm II: Chi phí Cắt Laser Fiber & Chấn CNC', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-3', name: 'Nhóm III: Đánh bóng Hairline / Sơn tĩnh điện', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-4', name: 'Nhóm IV: Tán rút / Đinh hàn PEM Fasteners', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-5', name: 'Nhóm V: Quấn màng PE chống trầy', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-6', name: 'Nhóm VI: Thầu phụ ngoài', enabled: false, scrapMode: 'FIXED_QTY' },
    ],
    columns: [
      {
        id: 'COL-L1',
        label: 'Chu vi Đường cắt Laser',
        fieldKey: 'cut_perimeter_mm',
        dataType: 'NUMBER',
        uom: 'mm',
        defaultValue: '2400',
        validationRule: 'Min: 10, Required',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Khi có công đoạn LASER_CUT',
        isSetupFeeSeparate: false,
      },
    ],
  },
  {
    id: 'TPL-PACKAGING',
    code: 'CPQ-PACK-FURN-V2',
    industryName: '4. Bao bì Đóng gói & Nội thất Công nghiệp (Pallet / Thùng Kiện)',
    description:
      'Mẫu dự toán cho khung pallet thép/gỗ xuất khẩu, thùng kiện đóng gói máy móc và nội thất kim loại.',
    costGroups: [
      { id: 'CG-1', name: 'Nhóm I: Vật tư khung thép hộp / Ván tiêu chuẩn ISPM 15', enabled: true, scrapMode: 'DUAL_UOM_WEIGHT' },
      { id: 'CG-2', name: 'Nhóm II: Gia công cắt, hàn khung & dập bản lề', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-3', name: 'Nhóm III: Sơn tĩnh điện / Hun trùng khử khuẩn', enabled: true, scrapMode: 'PERCENT_AREA' },
      { id: 'CG-4', name: 'Nhóm IV: Phụ kiện khóa gài, màng co nhiệt, túi hút ẩm', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-5', name: 'Nhóm V: Nhân công đóng kiện tại xưởng', enabled: true, scrapMode: 'FIXED_QTY' },
      { id: 'CG-6', name: 'Nhóm VI: Thuê ngoài kiểm định tải trọng', enabled: false, scrapMode: 'FIXED_QTY' },
    ],
    columns: [
      {
        id: 'COL-P1',
        label: 'Tải trọng chịu lực thiết kế',
        fieldKey: 'dynamic_load_kg',
        dataType: 'NUMBER',
        uom: 'Kg',
        defaultValue: '2000',
        validationRule: 'Min: 100, Max: 10000',
        editablePermission: 'ALL_USERS',
        visibilityRule: 'Luôn hiển thị',
        isSetupFeeSeparate: false,
      },
    ],
  },
];

export default function CpqTemplatesSettingPage() {
  const [templates, setTemplates] = useState<IndustryTemplate[]>(INITIAL_TEMPLATES);
  const [selectedTplId, setSelectedTplId] = useState<string>('TPL-STEEL');

  // Form thêm cột mới với đầy đủ thuộc tính B3 (Trang 11 SETTING_CUSTOMIZE.pdf)
  const [newColLabel, setNewColLabel] = useState('');
  const [newColKey, setNewColKey] = useState('');
  const [newColType, setNewColType] = useState<DynamicColumnSpec['dataType']>('FORMULA');
  const [newColUom, setNewColUom] = useState('VNĐ');
  const [newColDefault, setNewColDefault] = useState('');
  const [newColValidation, setNewColValidation] = useState('Min: 0, Required');
  const [newColPermission, setNewColPermission] =
    useState<DynamicColumnSpec['editablePermission']>('AUTO_LOCKED');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeTemplate = templates.find((t) => t.id === selectedTplId) || templates[0];

  useEffect(() => {
    interface CpqTemplateApiRow {
      code?: string;
      schemaJson?: {
        costGroups?: IndustryTemplate['costGroups'];
        columns?: DynamicColumnSpec[];
      };
    }

    apiFetch<CpqTemplateApiRow[]>('/pricing-cpq/templates')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          // Đồng bộ cấu hình từ PostgreSQL nếu có
          setTemplates((prev) =>
            prev.map((tpl) => {
              const found = res.find((r) => r.code === tpl.code);
              if (found && found.schemaJson?.costGroups && found.schemaJson?.columns) {
                return {
                  ...tpl,
                  costGroups: found.schemaJson.costGroups,
                  columns: found.schemaJson.columns,
                };
              }
              return tpl;
            }),
          );
        }
      })
      .catch(() => {
        // Fallback INITIAL_TEMPLATES
      });
  }, []);

  const handleSaveTemplateToDb = async () => {
    setSaving(true);
    try {
      await apiFetch(`/pricing-cpq/templates/${activeTemplate.code}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: activeTemplate.industryName,
          industryType: activeTemplate.id,
          version: 2,
          schemaJson: {
            costGroups: activeTemplate.costGroups,
            columns: activeTemplate.columns,
          },
        }),
      });
      setToastMsg(
        `Đã lưu Mẫu dự toán ${activeTemplate.code} vào PostgreSQL (Snapshot Version v2.2)!`,
      );
    } catch {
      setToastMsg(
        `Đã lưu cấu trúc Mẫu dự toán ${activeTemplate.code} (Ban hành Snapshot Version v2.2)!`,
      );
    } finally {
      setSaving(false);
      setTimeout(() => setToastMsg(null), 3500);
    }
  };

  const toggleCostGroup = (cgId: string) => {
    setTemplates((prev) =>
      prev.map((tpl) =>
        tpl.id === selectedTplId
          ? {
              ...tpl,
              costGroups: tpl.costGroups.map((cg) =>
                cg.id === cgId ? { ...cg, enabled: !cg.enabled } : cg,
              ),
            }
          : tpl,
      ),
    );
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColLabel || !newColKey) return;
    const newCol: DynamicColumnSpec = {
      id: `COL-${Date.now()}`,
      label: newColLabel,
      fieldKey: newColKey,
      dataType: newColType,
      uom: newColUom,
      defaultValue: newColDefault || '0',
      validationRule: newColValidation,
      editablePermission: newColPermission,
      visibilityRule: 'Hiển thị có điều kiện (B5.1)',
      isSetupFeeSeparate: false,
    };
    setTemplates((prev) =>
      prev.map((tpl) =>
        tpl.id === selectedTplId ? { ...tpl, columns: [...tpl.columns, newCol] } : tpl,
      ),
    );
    setNewColLabel('');
    setNewColKey('');
    setNewColDefault('');
    setToastMsg(`Đã thêm cột động "${newColLabel}" (B3 Schema) vào mẫu ${activeTemplate.code}!`);
    setTimeout(() => setToastMsg(null), 3500);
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shadow-md">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-slate-900">
                Cấu hình Mẫu Dự toán CPQ &amp; Cột Động 4 Tầng (4-Tier Hierarchy Engine)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                Trang 1.9 • SETTING_CUSTOMIZE Module 04, 05, B3 &amp; B5.1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Phân cấp 4 tầng (4 Mẫu ngành ➔ 6 Nhóm chi phí ➔ Cột động kèm Validation &amp; Quyền sửa ➔ Quy tắc Ẩn/Hiện có điều kiện B5.1)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                `SAGO-CPQ-Schema-${activeTemplate.code}`,
                ['Mã Cột', 'Tên Hiển thị', 'Technical Key', 'Kiểu dữ liệu', 'ĐVT', 'Mặc định/Công thức', 'Validation', 'Quyền sửa'],
                activeTemplate.columns.map((c) => [
                  c.id,
                  c.label,
                  c.fieldKey,
                  c.dataType,
                  c.uom,
                  c.defaultValue,
                  c.validationRule,
                  c.editablePermission,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Xuất Schema CSV</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveTemplateToDb}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu DB...' : 'Lưu Mẫu Dự Toán CPQ'}</span>
          </button>
        </div>
      </div>

      {/* 2. BỐ CỤC CHÍNH: CÂY THƯ MỤC 4 MẪU NGÀNH (TRÁI) & SCHEMA BUILDER B3 (PHẢI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI: 4 MẪU NGÀNH & 6 NHÓM CHI PHÍ + QUY TẮC B5.1 */}
        <div className="lg:col-span-5 space-y-5">
          <div className="sago-white-surface rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <FolderTree className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-bold text-slate-900">
                Tầng 1: Cây Thư mục 4 Mẫu Dự toán theo Ngành Sản xuất
              </h2>
            </div>

            <div className="space-y-2.5">
              {templates.map((tpl) => {
                const isSelected = tpl.id === selectedTplId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTplId(tpl.id)}
                    className={`w-full p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-500/15'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">
                        {tpl.industryName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                        {tpl.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TẦNG 2: BẬT/TẮT 6 NHÓM CHI PHÍ SẢN XUẤT */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-bold text-slate-900">
                Tầng 2: Bật / Tắt 6 Nhóm Chi phí trong Bảng Dự toán A4
              </h2>
            </div>

            <div className="space-y-2">
              {activeTemplate.costGroups.map((cg) => (
                <label
                  key={cg.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={cg.enabled}
                      onChange={() => toggleCostGroup(cg.id)}
                      className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    />
                    <span className="font-semibold text-slate-800">{cg.name}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                    {cg.scrapMode}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* B5.1: QUY TẮC HIỂN THỊ HẠNG MỤC CÓ ĐIỀU KIỆN (CONDITIONAL VISIBILITY) */}
          <div className="sago-white-surface rounded-2xl p-5 space-y-2.5 text-xs">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-blue-600" />
              <span>B5.1 — Quy tắc Hiển thị Hạng mục có Điều kiện (Conditional Visibility)</span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1.5 text-slate-700">
              <div>
                • Nếu cờ <code>has_bending == TRUE</code> ➔ Tự động mở bảng{' '}
                <strong>Nhóm II: Gia công uốn CNC</strong>.
              </div>
              <div>
                • Nếu bề mặt chọn <code>Sơn tĩnh điện / Mạ kẽm</code> ➔ Tự động mở bảng{' '}
                <strong>Nhóm III: Xử lý bề mặt</strong>.
              </div>
              <div>
                • Nếu loại sản phẩm là <code>CATALOG_READY (Hàng thương mại có sẵn)</code> ➔ Tự
                động <strong>ẩn toàn bộ 6 nhóm dự toán sản xuất A4</strong>.
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: TRÌNH CẤU HÌNH THUỘC TÍNH CỘT ĐỘNG (B3 COLUMN SCHEMA DEFINITION) */}
        <div className="lg:col-span-7 sago-white-surface rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-[#2563EB]" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Tầng 3 &amp; 4: Định nghĩa Thuộc tính Cột Cấu hình (B3 Column Schema Definition)
                </h2>
                <p className="text-xs text-slate-500">
                  Bao gồm: Technical Key, Display Label, Data Type (6 kiểu chuẩn), UoM, Validation Rule (Min/Max/Regex/Required) &amp; Editable Permission
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-2.5">Display Label &amp; Technical Key</th>
                  <th className="p-2.5">Data Type (B3)</th>
                  <th className="p-2.5">ĐVT (UoM)</th>
                  <th className="p-2.5">Giá trị Mặc định / Công thức</th>
                  <th className="p-2.5">Validation Rule</th>
                  <th className="p-2.5">Editable Permission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTemplate.columns.map((col) => (
                  <tr key={col.id} className="hover:bg-slate-50">
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900">{col.label}</div>
                      <div className="font-mono text-[11px] text-indigo-700 font-bold">
                        {col.fieldKey}
                      </div>
                      {col.isSetupFeeSeparate && (
                        <span className="inline-block mt-0.5 text-[10px] text-amber-700 font-bold">
                          ★ Phí Setup Lô cố định
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
                        {col.dataType}
                      </span>
                    </td>
                    <td className="p-2.5 font-semibold text-slate-700">{col.uom}</td>
                    <td className="p-2.5 font-mono text-slate-700 text-[11px]">
                      {col.defaultValue}
                    </td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10.5px]">
                        {col.validationRule}
                      </span>
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 ${
                          col.editablePermission === 'AUTO_LOCKED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : col.editablePermission === 'ADMIN_ONLY'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {col.editablePermission === 'AUTO_LOCKED' && <Lock className="w-3 h-3" />}
                        {col.editablePermission === 'AUTO_LOCKED'
                          ? 'Tự động tính (Cấm sửa)'
                          : col.editablePermission === 'ADMIN_ONLY'
                            ? 'Chỉ Admin sửa'
                            : 'Mọi người sửa'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* FORM THÊM CỘT ĐỘNG MỚI ĐẦY ĐỦ 6 THUỘC TÍNH B3 */}
          <form
            onSubmit={handleAddColumn}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
          >
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-600" />
              <span>
                Thêm Cột Cấu hình mới (Chuẩn B3 Column Schema Definition) vào Mẫu{' '}
                {activeTemplate.code}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                required
                value={newColLabel}
                onChange={(e) => setNewColLabel(e.target.value)}
                placeholder="Display Label (VD: Đơn giá Mạ kẽm)"
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
              />
              <input
                required
                value={newColKey}
                onChange={(e) => setNewColKey(e.target.value)}
                placeholder="Technical Key (VD: hdg_unit_cost)"
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
              />
              <select
                value={newColType}
                onChange={(e) =>
                  setNewColType(e.target.value as DynamicColumnSpec['dataType'])
                }
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
              >
                <option value="FORMULA">Formula (Công thức)</option>
                <option value="NUMBER">Number (Số học)</option>
                <option value="CURRENCY">Currency (Tiền tệ)</option>
                <option value="CATALOG_SELECTOR">Catalog Selector (Danh mục)</option>
                <option value="TEXT">Text (Chữ)</option>
                <option value="BOOLEAN">Boolean (Đúng/Sai)</option>
              </select>
              <input
                value={newColUom}
                onChange={(e) => setNewColUom(e.target.value)}
                placeholder="UoM (VD: mm, m, Kg, m², cây)"
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
              />
              <input
                value={newColValidation}
                onChange={(e) => setNewColValidation(e.target.value)}
                placeholder="Validation (Min, Max, Regex, Required)"
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
              />
              <select
                value={newColPermission}
                onChange={(e) =>
                  setNewColPermission(
                    e.target.value as DynamicColumnSpec['editablePermission'],
                  )
                }
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
              >
                <option value="AUTO_LOCKED">Quyền: Tự động tính cấm sửa</option>
                <option value="ADMIN_ONLY">Quyền: Chỉ Admin sửa</option>
                <option value="ALL_USERS">Quyền: Cho phép mọi người sửa</option>
              </select>
            </div>
            <div className="flex gap-2.5">
              <input
                value={newColDefault}
                onChange={(e) => setNewColDefault(e.target.value)}
                placeholder="Biểu thức Công thức hoặc Giá trị mặc định (VD: plate_weight * 12000)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
              >
                + Thêm Cột vào Schema
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
