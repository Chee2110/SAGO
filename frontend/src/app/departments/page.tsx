'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DEPARTMENT_3D_CATALOG,
  DIVISION_TABS,
  PRESET_SMALL_6_CODES,
  PRESET_MID_12_CODES,
  type DivisionId,
} from '../../data/department3dCatalog';
import {
  ArrowUpRight,
  Search,
  Map,
  Users,
  Building2,
  Plus,
  Check,
  RotateCcw,
} from 'lucide-react';

export default function DepartmentsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [activeDivision, setActiveDivision] = useState<
    'representative' | 'all' | DivisionId
  >('representative');
  const [enabledCodes, setEnabledCodes] = useState<string[]>(
    () => PRESET_SMALL_6_CODES,
  );
  const [trackLengthScale, setTrackLengthScale] = useState<number>(1.0);

  useEffect(() => {
    try {
      const savedCodes = localStorage.getItem('sago_enabled_dept_codes');
      if (savedCodes) {
        const parsed = JSON.parse(savedCodes);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          setEnabledCodes(parsed);
        }
      }
      const savedTrack = localStorage.getItem('sago_track_length_scale');
      if (savedTrack) {
        const num = parseFloat(savedTrack);
        if (!Number.isNaN(num) && num >= 0.6 && num <= 2.0) {
          setTrackLengthScale(num);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const persistCodes = (nextCodes: string[]) => {
    setEnabledCodes(nextCodes);
    try {
      localStorage.setItem('sago_enabled_dept_codes', JSON.stringify(nextCodes));
      window.dispatchEvent(new Event('sago-dept-config-changed'));
    } catch {
      // ignore
    }
  };

  const persistTrackScale = (nextScale: number) => {
    const clamped = Math.max(0.6, Math.min(2.0, +nextScale.toFixed(2)));
    setTrackLengthScale(clamped);
    try {
      localStorage.setItem('sago_track_length_scale', String(clamped));
      window.dispatchEvent(new Event('sago-dept-config-changed'));
    } catch {
      // ignore
    }
  };

  const handleToggleRoomCode = (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const exists = enabledCodes.includes(code);
    if (exists && enabledCodes.length <= 2) return;
    const next = exists
      ? enabledCodes.filter((c) => c !== code)
      : [...enabledCodes, code];
    persistCodes(next);
  };

  const filtered = DEPARTMENT_3D_CATALOG.filter((item) => {
    const matchDiv =
      activeDivision === 'representative'
        ? enabledCodes.includes(item.code)
        : activeDivision === 'all'
          ? true
          : activeDivision === 'core_pipeline'
            ? Boolean(item.isCoreStation)
            : item.division === activeDivision;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.shortName.toLowerCase().includes(q) ||
      item.manager.toLowerCase().includes(q) ||
      item.roleSummary.toLowerCase().includes(q);
    return matchDiv && matchSearch;
  });

  return (
    <div className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4 font-sans">
      {/* Thanh công cụ Kính Mờ (Glassmorphism) & Cụm Điều Khiển "Phòng ban tiêu biểu (9) | Đường nối | + Thêm phòng ban" */}
      <div className="glass-panel rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50/80 backdrop-blur-md border border-white/90 ring-1 ring-sky-200/80 text-[#0284C7] shadow-2xs flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                Sơ Đồ 9 Phòng Ban Tiêu Biểu &amp; Kho Mô Hình 3D ({enabledCodes.length}{' '}
                đang hiển thị trên Bản đồ)
              </h1>
              <p className="text-xs text-slate-500">
                Tùy chỉnh các phòng ban hiển thị trên Bản đồ Điều hành 3D, điều chỉnh độ dài đường nối hoặc bật thêm phòng ban mới khi doanh nghiệp mở rộng.
              </p>
            </div>
          </div>

          {/* Cụm thanh điều khiển Kính Mờ bo góc */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="glass-pill flex items-center gap-1.5 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  persistCodes(PRESET_SMALL_6_CODES);
                  persistTrackScale(1.0);
                  setActiveDivision('representative');
                }}
                className={`px-3.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  activeDivision === 'representative'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200/80'
                }`}
                title="Hiển thị và khôi phục bộ 9 phòng ban tiêu biểu mặc định"
              >
                Phòng ban tiêu biểu ({enabledCodes.length})
              </button>

              {/* Cụm chỉnh độ dài đường nối cáp quang (Đường nối: − / % / +) */}
              <div className="flex items-center gap-0.5 px-2.5 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-extrabold text-sky-800">
                <span className="text-[11px] text-slate-600 mr-1">Đường nối:</span>
                <button
                  type="button"
                  onClick={() => persistTrackScale(trackLengthScale - 0.1)}
                  title="Thu ngắn đường nối trên Bản đồ 3D"
                  className="w-5 h-5 rounded-md hover:bg-sky-200/70 text-sky-700 flex items-center justify-center font-black cursor-pointer"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => persistTrackScale(1.0)}
                  title="Đặt lại độ dài đường nối 100%"
                  className="px-1 text-[11px] font-extrabold text-sky-700 cursor-pointer"
                >
                  {Math.round(trackLengthScale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => persistTrackScale(trackLengthScale + 0.1)}
                  title="Kéo dài đường nối trên Bản đồ 3D"
                  className="w-5 h-5 rounded-md hover:bg-sky-200/70 text-sky-700 flex items-center justify-center font-black cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveDivision('all')}
                className="flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm phòng ban</span>
              </button>
            </div>

            <Link
              href="/"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-2xs"
            >
              <Map className="w-3.5 h-3.5" />
              <span>Xem Bản đồ 3D</span>
            </Link>
          </div>
        </div>

        {/* Bộ lọc theo Khối & Thanh tìm kiếm */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveDivision('representative')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer ${
                activeDivision === 'representative'
                  ? 'bg-[#0284C7] text-white shadow-2xs'
                  : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200/80'
              }`}
            >
              Đang hiển thị ({enabledCodes.length})
            </button>
            <button
              onClick={() => setActiveDivision('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer ${
                activeDivision === 'all'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              Tất cả kho 3D ({DEPARTMENT_3D_CATALOG.length})
            </button>
            {DIVISION_TABS.map((tab) => {
              const active = activeDivision === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveDivision(tab.id)}
                  style={
                    active ? { backgroundColor: tab.accent, color: '#FFF' } : undefined
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer ${
                    active
                      ? 'shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {tab.shortLabel} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => persistCodes(PRESET_MID_12_CODES)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
              title="Chọn nhanh mẫu 12 phòng ban cho Doanh nghiệp vừa"
            >
              Mẫu 12 phòng
            </button>
            <button
              type="button"
              onClick={() => persistCodes(PRESET_SMALL_6_CODES)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
              title="Khôi phục 9 phòng ban tiêu biểu mặc định"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Mặc định (9)</span>
            </button>
            <div className="relative w-56 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm phòng ban, trưởng BP..."
                className="w-full pl-8.5 pr-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#0284C7] transition"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Lưới Mô Hình 3D Phòng Ban */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((dept) => {
          const isEnabledOnMap = enabledCodes.includes(dept.code);
          const slaBadge =
            dept.slaStatus === 'red'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : dept.slaStatus === 'yellow'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';
          const slaDot =
            dept.slaStatus === 'red'
              ? 'bg-rose-500'
              : dept.slaStatus === 'yellow'
                ? 'bg-amber-500'
                : 'bg-emerald-500';

          return (
            <div
              key={dept.code}
              onClick={() => router.push(dept.linkHref)}
              className={`floating-white-surface bg-white rounded-2xl p-4 border transition-all flex flex-col justify-between cursor-pointer group hover:-translate-y-1 ${
                isEnabledOnMap
                  ? 'ring-2 ring-sky-400/50'
                  : 'hover:ring-1 hover:ring-sky-300'
              }`}
            >
              <div>
                {/* Khu vực trưng bày mô hình 3D nổi trên nền trắng tinh khiết */}
                <div className="relative h-44 rounded-xl bg-gradient-to-b from-white via-sky-50/35 to-slate-50/70 border border-slate-100 flex items-center justify-center p-2 overflow-hidden">
                  <button
                    type="button"
                    onClick={(e) => handleToggleRoomCode(dept.code, e)}
                    className={`absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer ${
                      isEnabledOnMap
                        ? 'bg-[#0284C7]/90 backdrop-blur-md text-white hover:bg-sky-700 shadow-xs'
                        : 'glass-pill text-slate-700 hover:text-sky-700'
                    }`}
                    title={
                      isEnabledOnMap
                        ? 'Bấm để ẩn phòng này khỏi Bản đồ 3D'
                        : 'Bấm để thêm phòng này lên Bản đồ 3D'
                    }
                  >
                    {isEnabledOnMap ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Đang hiện 3D</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Thêm vào 3D</span>
                      </>
                    )}
                  </button>

                  <span
                    className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${slaBadge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${slaDot}`} />
                    {dept.badgeText}
                  </span>

                  <img
                    src={dept.imageUrl}
                    alt={dept.name}
                    loading="lazy"
                    className="w-full h-36 object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.16)] group-hover:scale-108 transition-transform duration-300 select-none"
                  />
                </div>

                {/* Thông tin phòng ban */}
                <div className="mt-3">
                  <div className="text-[10.5px] font-bold text-[#0284C7] uppercase tracking-wider">
                    {dept.divisionLabel}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5 group-hover:text-[#0284C7] transition-colors">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {dept.roleSummary}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="text-slate-600 truncate">
                  Trưởng BP: <strong className="text-slate-800">{dept.manager}</strong>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Users className="w-3.5 h-3.5" />
                    {dept.staffCount}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0284C7] transition-colors" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
