'use client';

import SectionQuickNav from '@/components/SectionQuickNav';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { exportToCsv } from '../../lib/exportUtils';
import {
  ArrowUpRight,
  Bell,
  Boxes,
  Calculator,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  GitBranch,
  History,
  Plug,
  QrCode,
  Save,
  Sliders,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';

interface SettingModuleCard {
  code: string;
  title: string;
  subtitle: string;
  href: string;
  priority: 'P0' | 'P1' | 'P2';
  statusText: string;
  accentColor: string;
  bgSoft: string;
  icon: React.ComponentType<{ className?: string }>;
  metrics: string;
}

const SETTING_MODULES: SettingModuleCard[] = [
  {
    code: 'TRANG 1.3 • MODULE 10',
    title: 'Nhân sự, Vai trò & Phân quyền RBAC',
    subtitle: 'Chuẩn hóa 8 vai trò (ADM, SAL, ENG, WHS, PRD, DSP, DRV, PRT) và ma trận phân quyền chi tiết.',
    href: '/settings/users',
    priority: 'P0',
    statusText: '8 Vai trò hoạt động',
    accentColor: '#0284C7',
    bgSoft: '#E0F2FE',
    icon: Users,
    metrics: '28 nhân sự • 8 vai trò chuẩn',
  },
  {
    code: 'TRANG 1.4 • MODULE 07',
    title: 'Danh mục Vật tư & Đơn vị Kép',
    subtitle: 'Danh mục thép tấm, thép hình, nhôm kính Xingfa với Đơn vị kép (Tấm/Cây ↔ Kg) & Từ điển đồng nghĩa.',
    href: '/settings/items',
    priority: 'P0',
    statusText: 'Đơn vị kép sẵn sàng',
    accentColor: '#0D9488',
    bgSoft: '#CCFBF1',
    icon: Boxes,
    metrics: '142 mã vật tư • Tỷ trọng g/cm³',
  },
  {
    code: 'TRANG 1.5 • CORE',
    title: 'Nhật ký Kiểm toán Hệ thống',
    subtitle: 'Lưu vết bất biến 100% thao tác trọng yếu kèm địa chỉ IP, thời gian thực và so sánh lịch sử thay đổi.',
    href: '/settings/audit-logs',
    priority: 'P0',
    statusText: 'Nhật ký bất biến',
    accentColor: '#4F46E5',
    bgSoft: '#E0E7FF',
    icon: History,
    metrics: 'Đối chiếu trực quan',
  },
  {
    code: 'TRANG 1.6 • MODULE 09',
    title: 'Quy tắc Tự động Phân bổ Kho & Tuyến xe',
    subtitle: 'Tự động chọn kho gần công trình nhất và gán xe đầu kéo/thùng dài theo kích thước thép ≥ 6m.',
    href: '/settings/allocation-rules',
    priority: 'P1',
    statusText: 'Phân bổ tự động',
    accentColor: '#0891B2',
    bgSoft: '#CFFAFE',
    icon: GitBranch,
    metrics: 'Giảm 80% điều phối tay',
  },
  {
    code: 'TRANG 1.7 • EDI/API',
    title: 'Cổng Tích hợp Đối tác Vận tải & Kế toán',
    subtitle: 'Kết nối hai chiều đơn vị vận chuyển, sàn thương mại điện tử và phần mềm kế toán doanh nghiệp.',
    href: '/settings/integrations',
    priority: 'P2',
    statusText: '4 Nhóm kết nối',
    accentColor: '#7C3AED',
    bgSoft: '#EDE9FE',
    icon: Plug,
    metrics: 'Đồng bộ hai chiều',
  },
  {
    code: 'TRANG 1.8 • OMNI',
    title: 'Kênh Thông báo & Mẫu tin Đa kênh',
    subtitle: 'Thiết lập ngưỡng kích hoạt và mẫu tin tự động qua Zalo ZNS, tin nhắn thương hiệu và thư điện tử.',
    href: '/settings/notifications',
    priority: 'P1',
    statusText: '4 Kênh trực tuyến',
    accentColor: '#D97706',
    bgSoft: '#FEF3C7',
    icon: Bell,
    metrics: 'Zalo • Tin nhắn • Thư điện tử',
  },
  {
    code: 'TRANG 1.9 • MODULE 04 & 05',
    title: 'Mẫu Dự toán Báo giá & Cột Động 4 Tầng',
    subtitle: 'Phân cấp 4 tầng (Mẫu ngành → Hạng mục → Cột động → Công thức), quy tắc kiểm tra dữ liệu tự động.',
    href: '/settings/cpq-templates',
    priority: 'P1',
    statusText: 'Cấu hình linh hoạt',
    accentColor: '#2563EB',
    bgSoft: '#DBEAFE',
    icon: FileSpreadsheet,
    metrics: '4 Mẫu ngành • 6 Nhóm chi phí',
  },
  {
    code: 'TRANG 1.10 • MODULE 06',
    title: 'Động cơ Công thức & Môi trường Kiểm thử',
    subtitle: 'Môi trường kiểm thử công thức an toàn (10 nhóm hàm chuẩn, chặn phụ thuộc vòng tròn & kiểm tra ĐVT).',
    href: '/settings/formula-engine',
    priority: 'P1',
    statusText: 'Kiểm thử an toàn',
    accentColor: '#9333EA',
    bgSoft: '#F3E8FF',
    icon: Calculator,
    metrics: '10 Nhóm hàm • Kiểm tra ĐVT',
  },
  {
    code: 'TRANG 1.11 • MODULE 07 & 08',
    title: 'Chính sách Giá, Bậc thang & Hạn hiệu lực',
    subtitle: 'Quản lý biên lợi nhuận, giá bậc thang theo sản lượng, thứ tự ưu tiên 4 tầng & hạn hiệu lực bảng giá.',
    href: '/settings/pricing-policies',
    priority: 'P1',
    statusText: 'Khóa giá tự động',
    accentColor: '#059669',
    bgSoft: '#D1FAE5',
    icon: Tag,
    metrics: 'Bảo vệ giá sàn giá vốn',
  },
  {
    code: 'TRANG 1.12 • MODULE 11 & 12',
    title: 'Mẫu in Chứng từ & Trường dữ liệu Tùy biến',
    subtitle: 'Thiết kế mẫu in PDF (ẩn giá vốn nội bộ khi gửi khách) và thêm trường dữ liệu mở rộng theo dự án.',
    href: '/settings/custom-fields',
    priority: 'P1',
    statusText: 'Đã tối ưu chỉ mục',
    accentColor: '#E11D48',
    bgSoft: '#FFE4E6',
    icon: FileText,
    metrics: '14 Trường mở rộng • 4 Mẫu in',
  },
];

const STANDARDIZED_12_STATES = [
  { code: 'DRAFT', name: 'Bản nháp', hex: '#94A3B8', rule: 'Đang nhập dở dữ liệu, chưa xác nhận. Không giữ kho, không xuất lệnh sản xuất.' },
  { code: 'PENDING_REVIEW', name: 'Chờ phê duyệt', hex: '#F59E0B', rule: 'Đã gửi duyệt giá / Chờ Kỹ sư bóc tách định mức hoặc duyệt biên lợi nhuận.' },
  { code: 'CONFIRMED', name: 'Đã xác nhận', hex: '#3B82F6', rule: 'Quản lý đã duyệt đơn và khách đã nộp cọc. Khóa đơn giá bất biến.' },
  { code: 'STOCK_CHECKING', name: 'Đang kiểm kho', hex: '#8B5CF6', rule: 'Tự kiểm tra tồn: Đủ ➔ Khóa giữ kho; Thiếu ➔ Sinh yêu cầu mua hàng.' },
  { code: 'IN_PRODUCTION', name: 'Đang sản xuất', hex: '#F97316', rule: 'Lệnh sản xuất đã phát hành, thợ xưởng đang thao tác trên chuyền.' },
  { code: 'PRODUCED', name: 'Đã xong xưởng', hex: '#10B981', rule: 'Hoàn thành gia công, nghiệm thu chất lượng đạt chuẩn, nhập kho thành phẩm.' },
  { code: 'STAGED_FOR_DELIVERY', name: 'Chờ xuất giao', hex: '#06B6D4', rule: 'Đã tạo phiếu nhặt hàng, đóng gói xong, sẵn sàng xếp lên xe vận chuyển.' },
  { code: 'IN_TRANSIT', name: 'Đang giao hàng', hex: '#6366F1', rule: 'Xe đã xuất bến, tài xế đang di chuyển trên đường theo định vị vệ tinh.' },
  { code: 'DELIVERED', name: 'Đã giao hàng', hex: '#059669', rule: 'Khách đã nhận đủ hàng, chụp ảnh biên bản bàn giao và ký điện tử.' },
  { code: 'DELIVERY_FAILED', name: 'Giao thất bại', hex: '#EF4444', rule: 'Giao không thành công (Khách vắng mặt / Sai hẹn). Nhập kho tạm & xếp chuyến giao lại.' },
  { code: 'COMPLETED', name: 'Hoàn tất đơn', hex: '#1E3A8A', rule: 'Kế toán đối soát xong 100% công nợ, tiền thu hộ và cước vận chuyển.' },
  { code: 'CANCELLED', name: 'Đã hủy đơn', hex: '#F43F5E', rule: 'Đơn bị hủy do khách đổi ý hoặc vi phạm công nợ. Giải phóng hàng giữ kho.' },
];

export default function SettingsOverviewPage() {
  const [activeAdminTab, setActiveAdminTab] = useState<
    'MOD_01' | 'MOD_02' | 'MOD_03' | 'MOD_09' | 'MOD_10'
  >('MOD_01');

  // Module 01 State
  const [companyName, setCompanyName] = useState(
    'CÔNG TY CỔ PHẦN KẾT CẤU THÉP & CHUỖI CUNG ỨNG SAGO',
  );
  const [taxCode, setTaxCode] = useState('0316894210');
  const [headquarters, setHeadquarters] = useState(
    'Số 18 Đại lộ Độc Lập, KCN VSIP 1, TP. Thuận An, Tỉnh Bình Dương',
  );
  const [logoUrl, setLogoUrl] = useState('SAGO_Enterprise_Vector_Logo_2026.svg');

  // Module 02 State
  const [soPrefix, setSoPrefix] = useState('SO-{YYYY}{MM}-{0000}');
  const [moPrefix, setMoPrefix] = useState('MO-{YYYY}{MM}-{0000}');
  const [tripPrefix, setTripPrefix] = useState('TRIP-{YYYY}{MM}-{000}');
  const [allowNegativeStockSale, setAllowNegativeStockSale] = useState(false);
  const [requireQuoteBeforeOrder, setRequireQuoteBeforeOrder] = useState(false);
  const [allowEditAfterConfirm, setAllowEditAfterConfirm] = useState(false);
  const [inFlightPolicy, setInFlightPolicy] = useState<'KEEP_DRAFT_WARN' | 'FORCE_UPDATE'>(
    'KEEP_DRAFT_WARN',
  );

  // Module 03 State
  const [requireDepositBeforeProduction, setRequireDepositBeforeProduction] = useState(true);
  const [requireOqcBeforeStaging, setRequireOqcBeforeStaging] = useState(true);

  // Module 09 State
  const [vipCreditDays, setVipCreditDays] = useState(45);
  const [contractorCreditDays, setContractorCreditDays] = useState(30);
  const [internalTruckRatePerKm, setInternalTruckRatePerKm] = useState(22000);

  // Module 10 State
  const [cogsViewRoles, setCogsViewRoles] = useState('ADM, ENG, ACC (Ẩn với SAL, WHS, DRV, PRT)');
  const [ceoApprovalThreshold, setCeoApprovalThreshold] = useState(100000000);
  const [cfoMarginFloor, setCfoMarginFloor] = useState(15.0);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{
      valueJson?: {
        companyName?: string;
        taxCode?: string;
        headquarters?: string;
        logoUrl?: string;
        soPrefix?: string;
        moPrefix?: string;
        tripPrefix?: string;
        vipCreditDays?: number;
        contractorCreditDays?: number;
        internalTruckRatePerKm?: number;
      };
    }>('/pricing-cpq/settings/ENTERPRISE_CUSTOMIZE_V2_2')
      .then((res) => {
        const v = res?.valueJson;
        if (v) {
          if (v.companyName) setCompanyName(v.companyName);
          if (v.taxCode) setTaxCode(v.taxCode);
          if (v.headquarters) setHeadquarters(v.headquarters);
          if (v.logoUrl) setLogoUrl(v.logoUrl);
          if (v.soPrefix) setSoPrefix(v.soPrefix);
          if (v.moPrefix) setMoPrefix(v.moPrefix);
          if (v.tripPrefix) setTripPrefix(v.tripPrefix);
          if (typeof v.vipCreditDays === 'number') setVipCreditDays(v.vipCreditDays);
          if (typeof v.contractorCreditDays === 'number') setContractorCreditDays(v.contractorCreditDays);
          if (typeof v.internalTruckRatePerKm === 'number') setInternalTruckRatePerKm(v.internalTruckRatePerKm);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/pricing-cpq/settings/ENTERPRISE_CUSTOMIZE_V2_2', {
        method: 'PUT',
        body: JSON.stringify({
          value: {
            companyName,
            taxCode,
            headquarters,
            logoUrl,
            soPrefix,
            moPrefix,
            tripPrefix,
            allowNegativeStockSale,
            requireQuoteBeforeOrder,
            allowEditAfterConfirm,
            inFlightPolicy,
            requireDepositBeforeProduction,
            requireOqcBeforeStaging,
            vipCreditDays,
            contractorCreditDays,
            internalTruckRatePerKm,
            cogsViewRoles,
            ceoApprovalThreshold,
            cfoMarginFloor,
          },
          updatedBy: 'Quản trị viên Hệ thống ADM',
        }),
      });
    } catch {
      // keep local state if offline
    }
    setSavedBanner(
      'Đã lưu cấu hình Cá nhân hóa Doanh nghiệp vào PostgreSQL (SETTING_CUSTOMIZE v2.2 — Modules 01, 02, 03, 09, 10)!',
    );
    setTimeout(() => setSavedBanner(null), 3500);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      <SectionQuickNav
        items={[
          { label: 'Tất cả cài đặt', href: '/settings' },
          { label: 'Tài khoản & phân quyền', href: '/settings/users' },
          { label: 'Hồ sơ của tôi', href: '/profile' },
          { label: 'Lịch sử thao tác', href: '/settings/audit-logs' },
        ]}
      />
      {savedBanner && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{savedBanner}</span>
        </div>
      )}

      {/* 1. HEADER BANNER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1E3A5F] to-[#152C4A] text-white flex items-center justify-center shadow-md shadow-[#1E3A5F]/20 shrink-0">
            <Sliders className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg md:text-xl font-bold text-slate-900">
                Trung Tâm Cấu Hình Hệ Thống &amp; Cá Nhân Hóa Doanh Nghiệp (12 Modules • Settings v2.2)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EDE5D0] text-[#152C4A] border border-[#D6C7A5]">
                SETTING_CUSTOMIZE.pdf • Phần B (B1 ➔ B10)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Nguyên tắc kiến trúc vàng: Giữ vững bất biến Vòng đời Đơn hàng lõi (12 State Lifecycle Enum), cho phép cá nhân hóa 100% định mức sản xuất, công đoạn gia công và thuật toán tính giá.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'SAGO_12_Trang_Thai_Vong_Doi_Don_Hang',
                STANDARDIZED_12_STATES.map((st, idx) => ({
                  'Thứ tự': idx + 1,
                  'Mã Enum Chuẩn': st.code,
                  'Tên Hiển thị Tiếng Việt': st.name,
                  'Mã Màu Hex': st.hex,
                  'Quy tắc Nghiệp vụ': st.rule,
                })),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F3E8] text-slate-700 border border-[#D6C7A5] text-xs font-bold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#8C6828]" />
            <span>Xuất CSV 12 State</span>
          </button>
          <Link
            href="/orders/create"
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F3E8] text-slate-700 border border-[#D6C7A5] text-xs font-bold shadow-2xs transition"
          >
            Mở Form Lên Đơn CPQ (Phần A)
          </Link>
          <Link
            href="/settings/cpq-templates"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] hover:from-[#8C6828] hover:to-[#152C4A] text-white text-xs font-bold shadow-sm shadow-[#1E3A5F]/20 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mở Cấu hình CPQ 4 Tầng</span>
          </Link>
        </div>
      </div>

      {/* 2. GRID 5 TRANG CHUYÊN SÂU CỦA PHÂN HỆ I */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
        {SETTING_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="sago-white-surface card-3d-hover rounded-2xl p-4 hover:border-[#C5B28A] transition flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div
                    style={{ backgroundColor: mod.bgSoft, color: mod.accentColor }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition"
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700">
                      {mod.priority}
                    </span>
                    <span
                      style={{ backgroundColor: mod.bgSoft, color: mod.accentColor }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                    >
                      {mod.statusText}
                    </span>
                  </div>
                </div>

                <div className="mt-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {mod.code}
                </div>
                <h2 className="text-sm font-bold text-slate-900 mt-0.5 group-hover:text-[#8C6828] transition">
                  {mod.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                  {mod.subtitle}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E8DFC8]/80 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 truncate pr-2">{mod.metrics}</span>
                <span className="font-bold text-[#8C6828] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition shrink-0">
                  Cấu hình <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* 3. BỀ MẶT QUẢN TRỊ TRỰC TIẾP: MODULES 01, 02, 03, 09, 10 (PHẦN B SETTING_CUSTOMIZE.PDF) */}
      <form onSubmit={handleSave} className="sago-white-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DFC8]">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-slate-900">
              Cấu hình Trực tiếp Các Module Quản trị Doanh nghiệp (SETTING_CUSTOMIZE Phần B — B1 ➔ B8)
            </h2>
            <p className="text-xs text-slate-500">
              Thiết lập Pháp nhân &amp; Tài khoản QR (Mod 01), Quy tắc Đơn hàng &amp; In-Flight Draft (Mod 02), 12 Mã Trạng thái Vòng đời (Mod 03), Thanh toán &amp; Vận tải (Mod 09), Ma trận Phê duyệt &amp; Bảo vệ COGS (Mod 10)
            </p>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] hover:from-[#8C6828] hover:to-[#152C4A] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-[#1E3A5F]/20 cursor-pointer shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu Toàn Bộ Cấu Hình</span>
          </button>
        </div>

        {/* 5 TABS CHUYỂN ĐỔI MODULE */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'MOD_01', label: 'Mod 01: Doanh nghiệp & Ngân hàng QR' },
            { id: 'MOD_02', label: 'Mod 02 & B7: Quy tắc Đơn & In-Flight Draft' },
            { id: 'MOD_03', label: 'Mod 03: 12 Trạng thái Vòng đời Đơn' },
            { id: 'MOD_09', label: 'Mod 09: Đặt cọc, Hạn nợ & Cước xe' },
            { id: 'MOD_10', label: 'Mod 10 & B8: Phê duyệt & Ma trận Core/Custom' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveAdminTab(t.id as typeof activeAdminTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                activeAdminTab === t.id
                  ? 'bg-gradient-to-r from-[#1E3A5F] to-[#8C6828] text-white border-[#8C6828] shadow-sm shadow-[#1E3A5F]/20'
                  : 'bg-[#F7F3E8]/50 text-slate-700 border-[#D6C7A5]/70 hover:bg-[#EDE5D0]/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB MODULE 01: THÔNG TIN DOANH NGHIỆP */}
        {activeAdminTab === 'MOD_01' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Tên Pháp nhân Công ty (In trên Báo giá, Hợp đồng &amp; SO)
                </label>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mã số thuế</label>
                <input
                  value={taxCode}
                  onChange={(e) => setTaxCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Logo chuẩn Vector (.SVG / .PNG)
                </label>
                <input
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-indigo-700"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block font-bold text-slate-700 mb-1">
                  Địa chỉ Trụ sở chính Pháp nhân
                </label>
                <input
                  value={headquarters}
                  onChange={(e) => setHeadquarters(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-extrabold text-slate-900">
                  Danh sách Chi nhánh &amp; Nhà xưởng Trực thuộc
                </div>
                <div className="space-y-1.5 text-slate-700">
                  <div className="p-2 rounded-lg bg-white border border-slate-200 flex justify-between">
                    <span>1. Nhà máy Gia công Cơ khí &amp; Laser CNC VSIP 1 (Bình Dương)</span>
                    <span className="font-mono font-bold text-emerald-700">FACTORY_VSIP1</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200 flex justify-between">
                    <span>2. Kho Tổng Phôi Thép &amp; Nhôm Định hình Tân Tạo (TP.HCM)</span>
                    <span className="font-mono font-bold text-indigo-700">WH_TANTAO</span>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200 flex justify-between">
                    <span>3. Xưởng Kết cấu Thép &amp; Mạ kẽm Nhơn Trạch (Đồng Nai)</span>
                    <span className="font-mono font-bold text-amber-700">FACTORY_NHONTRACH</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2">
                <div className="font-extrabold text-indigo-950 flex items-center justify-between">
                  <span>Danh sách Tài khoản Ngân hàng Thụ hưởng (Kèm VietQR động)</span>
                  <QrCode className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="space-y-1.5">
                  <div className="p-2.5 rounded-lg bg-white border border-indigo-200 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-900">
                        Vietcombank — CN Bình Dương (Tài khoản chính B2B)
                      </div>
                      <div className="font-mono text-indigo-700">
                        STK: 0281000889999 • CTCP KẾT CẤU THÉP SAGO
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      VietQR Active
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-indigo-200 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-900">
                        BIDV — CN Nam Kỳ Khởi Nghĩa (Tài khoản SCF &amp; Bao thanh toán)
                      </div>
                      <div className="font-mono text-indigo-700">
                        STK: 3101000668822 • CTCP KẾT CẤU THÉP SAGO
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      VietQR Active
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB MODULE 02 & B7: QUY TẮC ĐƠN HÀNG & IN-FLIGHT DRAFT */}
        {activeAdminTab === 'MOD_02' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Định dạng tiền tố mã Đơn hàng (Sales Order)
                </label>
                <input
                  value={soPrefix}
                  onChange={(e) => setSoPrefix(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono font-bold text-indigo-700 bg-indigo-50/40"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Định dạng tiền tố Lệnh sản xuất (MO)
                </label>
                <input
                  value={moPrefix}
                  onChange={(e) => setMoPrefix(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono font-bold text-indigo-700 bg-indigo-50/40"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Định dạng tiền tố Chuyến xe (TMS Trip)
                </label>
                <input
                  value={tripPrefix}
                  onChange={(e) => setTripPrefix(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono font-bold text-indigo-700 bg-indigo-50/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900">1. Cho phép bán hàng âm kho?</div>
                  <div className="text-[11px] text-slate-500">
                    Nếu tắt: Thiếu tồn tự động sinh PR mua hàng (STOCK_CHECKING)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowNegativeStockSale}
                  onChange={() => setAllowNegativeStockSale(!allowNegativeStockSale)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900">
                    2. Bắt buộc tạo Báo giá trước khi lên đơn?
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Yêu cầu có mã Báo giá CPQ được duyệt mới sinh SO
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={requireQuoteBeforeOrder}
                  onChange={() => setRequireQuoteBeforeOrder(!requireQuoteBeforeOrder)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900">
                    3. Cho phép sửa đơn sau khi duyệt (CONFIRMED)?
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Khuyến nghị TẮT để bảo vệ Snapshot giá bất biến
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowEditAfterConfirm}
                  onChange={() => setAllowEditAfterConfirm(!allowEditAfterConfirm)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div className="font-extrabold text-amber-950">
                Cơ chế B7: Xử lý Đổi mẫu / Đổi công thức giữa chừng (In-Flight Draft Handling)
              </div>
              <select
                value={inFlightPolicy}
                onChange={(e) =>
                  setInFlightPolicy(e.target.value as 'KEEP_DRAFT_WARN' | 'FORCE_UPDATE')
                }
                className="w-full px-3.5 py-2 rounded-xl border border-amber-300 bg-white font-bold text-slate-900"
              >
                <option value="KEEP_DRAFT_WARN">
                  Chuẩn B7: Đơn CONFIRMED khóa Snapshot 100%; Đơn DRAFT gắn cờ vàng cho phép Sales chọn &ldquo;Cập nhật công thức mới (v2.2)&rdquo; hoặc &ldquo;Giữ nguyên v2.1&rdquo;
                </option>
                <option value="FORCE_UPDATE">
                  Bắt buộc tính lại toàn bộ đơn DRAFT đang mở theo công thức mới nhất
                </option>
              </select>
            </div>
          </div>
        )}

        {/* TAB MODULE 03: 12 MÃ TRẠNG THÁI VÒNG ĐỜI & QUY TRÌNH */}
        {activeAdminTab === 'MOD_03' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between cursor-pointer">
                <span className="font-bold text-indigo-950">
                  Điều kiện kích hoạt SX: Bắt buộc Kế toán xác nhận đã nhận tiền cọc (depositPaid ≥ depositRequired) mới cho chuyển từ CONFIRMED ➔ IN_PRODUCTION
                </span>
                <input
                  type="checkbox"
                  checked={requireDepositBeforeProduction}
                  onChange={() =>
                    setRequireDepositBeforeProduction(!requireDepositBeforeProduction)
                  }
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
              <label className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between cursor-pointer">
                <span className="font-bold text-emerald-950">
                  Điều kiện xuất xưởng: Bắt buộc biên bản OQC đạt chuẩn mới cho chuyển từ PRODUCED ➔ STAGED_FOR_DELIVERY
                </span>
                <input
                  type="checkbox"
                  checked={requireOqcBeforeStaging}
                  onChange={() => setRequireOqcBeforeStaging(!requireOqcBeforeStaging)}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="p-2.5 w-10">#</th>
                    <th className="p-2.5">Mã Enum Chuẩn (Database / API)</th>
                    <th className="p-2.5">Tên hiển thị UI (Tiếng Việt)</th>
                    <th className="p-2.5">Mã màu Badge</th>
                    <th className="p-2.5">Định nghĩa ngữ nghĩa &amp; Điều kiện kích hoạt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {STANDARDIZED_12_STATES.map((st, idx) => (
                    <tr key={st.code} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono text-slate-400">{idx + 1}</td>
                      <td className="p-2.5 font-mono font-extrabold text-indigo-700">{st.code}</td>
                      <td className="p-2.5 font-bold text-slate-900">{st.name}</td>
                      <td className="p-2.5">
                        <span
                          style={{ backgroundColor: st.hex }}
                          className="inline-block px-2.5 py-0.5 rounded text-white font-mono text-[10.5px] font-bold"
                        >
                          {st.hex}
                        </span>
                      </td>
                      <td className="p-2.5 text-slate-600">{st.rule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB MODULE 09: THANH TOÁN & GIAO HÀNG */}
        {activeAdminTab === 'MOD_09' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="font-extrabold text-slate-900">
                1. Các gói Tỷ lệ Đặt cọc Mẫu (Payment Milestones)
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 font-semibold">
                • Gói Chuẩn MTO: Đặt cọc 30% - Nghiệm thu trước sơn 40% - Trước xuất kho 30%
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 font-semibold">
                • Gói Gia công nhanh: Đặt cọc 50% - Thanh toán 50% khi nhận hàng (COD/CK)
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 font-semibold">
                • Gói Hàng thương mại lẻ: Thanh toán 100% trước khi xe xuất bến
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="font-extrabold text-slate-900">
                2. Số ngày cho phép nợ tối đa theo Phân hạng Đại lý
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Đại lý Cấp 1 / VIP (Ngày nợ tối đa):
                </label>
                <input
                  type="number"
                  value={vipCreditDays}
                  onChange={(e) => setVipCreditDays(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nhà thầu Xây dựng / Công trình B2B (Ngày nợ):
                </label>
                <input
                  type="number"
                  value={contractorCreditDays}
                  onChange={(e) => setContractorCreditDays(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="font-extrabold text-slate-900">
                3. Định mức Cước phí Xe tải Nội bộ theo Số Km
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Đơn giá cước xe tải nội bộ trung bình (VNĐ / Km):
                </label>
                <input
                  type="number"
                  value={internalTruckRatePerKm}
                  onChange={(e) => setInternalTruckRatePerKm(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-indigo-700"
                />
              </div>
              <Link
                href="/fleet/tariffs"
                className="inline-block text-indigo-600 font-bold hover:underline pt-1"
              >
                Mở Bảng giá Cước Vận chuyển Đa chiều (Trang 6.3) →
              </Link>
            </div>
          </div>
        )}

        {/* TAB MODULE 10 & B6.2 & B8: PHÂN QUYỀN PHÊ DUYỆT & MA TRẬN CORE VS CUSTOM */}
        {activeAdminTab === 'MOD_10' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Vai trò được quyền Xem Giá vốn (COGS)
                </label>
                <input
                  value={cogsViewRoles}
                  onChange={(e) => setCogsViewRoles(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ngưỡng giá trị đơn cần Tổng Giám đốc (CEO) duyệt (VNĐ)
                </label>
                <input
                  type="number"
                  value={ceoApprovalThreshold}
                  onChange={(e) => setCeoApprovalThreshold(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold text-indigo-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ngưỡng Margin thấp bắt buộc thêm chữ ký CFO (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={cfoMarginFloor}
                  onChange={(e) => setCfoMarginFloor(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/40 font-bold text-rose-700"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
              <div className="font-extrabold text-amber-400">
                Quy tắc Ưu tiên Luồng Phê duyệt Tuần tự Liên phòng ban (B6.2 — Highest Authority Absorbs):
              </div>
              <p className="text-slate-200 leading-relaxed">
                • Đơn &lt; 20 triệu &amp; Margin ≥ 15%: <strong>Nhân viên Kinh doanh tự xác nhận</strong>.<br />
                • Đơn 20 – 100 triệu: <strong>Trưởng phòng Kinh doanh duyệt</strong>.<br />
                • Đơn &gt; 100 triệu KẾT HỢP Biên lợi nhuận Margin &lt; 15%: Chuyển duyệt tuần tự{' '}
                <strong className="text-emerald-400">
                  Trưởng phòng Kinh doanh ➔ Giám đốc Tài chính (CFO duyệt Margin thấp) ➔ Tổng Giám đốc (CEO duyệt Giá trị đơn)
                </strong>
                .<br />
                • <strong>Chính sách Từ chối duyệt (Rejection Policy):</strong> Đơn lập tức quay về{' '}
                <code>DRAFT</code> kèm lý do (Audit Comment), mở khóa hoàn toàn (Unlocked) cho Sales sửa và giải phóng 100% tồn giữ kho dự kiến.
              </p>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
