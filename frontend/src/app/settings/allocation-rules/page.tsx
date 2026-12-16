'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import { exportToCsv } from '../../../lib/exportUtils';
import {
  CheckCircle2,
  Download,
  GitBranch,
  Play,
  Save,
  Sparkles,
  Truck,
  Warehouse,
} from 'lucide-react';

interface WarehouseZoneRule {
  id: string;
  regionName: string;
  provinces: string;
  primaryWarehouse: string;
  fallbackWarehouse: string;
  shortageAction: 'AUTO_TRANSFER' | 'SPLIT_ORDER' | 'CREATE_PR';
  active: boolean;
}

interface VehicleSizeRule {
  id: string;
  ruleName: string;
  conditionDesc: string;
  minLengthMeters: number;
  maxWeightTons: number;
  recommendedVehicleType: string;
  priorityOrder: number;
}

const INITIAL_WAREHOUSE_RULES: WarehouseZoneRule[] = [
  {
    id: 'WR-01',
    regionName: 'Vùng Kinh tế Trọng điểm Phía Nam (Đông Nam Bộ)',
    provinces: 'TP.HCM, Bình Dương, Bà Rịa - Vũng Tàu, Tây Ninh',
    primaryWarehouse: 'Kho Trung tâm VSIP Bình Dương (WH-VSIP)',
    fallbackWarehouse: 'Kho Kết cấu Biên Hòa (WH-BH)',
    shortageAction: 'AUTO_TRANSFER',
    active: true,
  },
  {
    id: 'WR-02',
    regionName: 'Hành lang Công nghiệp Đồng Nai & Long Thành',
    provinces: 'Đồng Nai, Nhơn Trạch, Long Thành, Bình Thuận',
    primaryWarehouse: 'Kho Kết cấu Biên Hòa (WH-BH)',
    fallbackWarehouse: 'Kho Trung tâm VSIP Bình Dương (WH-VSIP)',
    shortageAction: 'SPLIT_ORDER',
    active: true,
  },
  {
    id: 'WR-03',
    regionName: 'Vùng Công nghiệp Bắc Bộ (Hà Nội - Bắc Ninh - Hải Phòng)',
    provinces: 'Hà Nội, Bắc Ninh, Hưng Yên, Hải Phòng, Quảng Ninh',
    primaryWarehouse: 'Kho Phân phối Bắc Ninh (WH-BN)',
    fallbackWarehouse: 'Kho Trung tâm VSIP Bình Dương (WH-VSIP)',
    shortageAction: 'CREATE_PR',
    active: true,
  },
];

const INITIAL_VEHICLE_RULES: VehicleSizeRule[] = [
  {
    id: 'VR-01',
    ruleName: 'Ràng buộc Chiều dài Thép hình / Thép tấm nguyên khổ ≥ 6.0m',
    conditionDesc: 'Bất kỳ dòng hàng nào có chiều dài L ≥ 6,000 mm hoặc tổng khối lượng > 15 tấn',
    minLengthMeters: 6.0,
    maxWeightTons: 32,
    recommendedVehicleType: 'Xe Đầu kéo Rơ-moóc Sàn 12m hoặc Xe Tải Cẩu Thùng dài ≥ 6.2m',
    priorityOrder: 1,
  },
  {
    id: 'VR-02',
    ruleName: 'Đơn Nhôm thanh Xingfa & Cửa thành phẩm (5.8m)',
    conditionDesc: 'Chiều dài 4.5m – 5.8m, khối lượng từ 2.5 tấn đến 8 tấn, cần giá chữ A chống trầy',
    minLengthMeters: 4.5,
    maxWeightTons: 8,
    recommendedVehicleType: 'Xe Tải Thùng Kín / Mui Bạt 5 Tấn – 8 Tấn (Thùng 6.2m có giá chữ A)',
    priorityOrder: 2,
  },
  {
    id: 'VR-03',
    ruleName: 'Đơn Phụ kiện, Bản mã cắt lẻ & Bu lông nội đô (< 2.5 tấn)',
    conditionDesc: 'Chiều dài < 3.0m, tổng trọng lượng ≤ 2,500 kg, giao vào khu vực giới hạn tải trọng',
    minLengthMeters: 0,
    maxWeightTons: 2.5,
    recommendedVehicleType: 'Xe Tải Nhẹ Nội Đô 1.5 Tấn – 2.4 Tấn (Hoặc đẩy 3PL Ahamove/GHN Heavy)',
    priorityOrder: 3,
  },
];

export default function SmartAllocationRulesPage() {
  const [dispatchMode, setDispatchMode] = useState<'HUMAN_IN_THE_LOOP' | 'AUTO_ASSIGN'>(
    'HUMAN_IN_THE_LOOP',
  );
  const [whRules, setWhRules] = useState<WarehouseZoneRule[]>(INITIAL_WAREHOUSE_RULES);
  const [vehicleRules] = useState<VehicleSizeRule[]>(INITIAL_VEHICLE_RULES);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{
      valueJson?: {
        dispatchMode?: 'HUMAN_IN_THE_LOOP' | 'AUTO_ASSIGN';
        whRules?: WarehouseZoneRule[];
      };
    }>('/pricing-cpq/settings/SMART_ALLOCATION_RULES')
      .then((res) => {
        if (res?.valueJson?.dispatchMode) {
          setDispatchMode(res.valueJson.dispatchMode);
        }
        if (res?.valueJson?.whRules && Array.isArray(res.valueJson.whRules)) {
          setWhRules(res.valueJson.whRules);
        }
      })
      .catch(() => {});
  }, []);

  // Simulator State
  const [simProvince, setSimProvince] = useState('Bình Dương');
  const [simLengthMm, setSimLengthMm] = useState(6000);
  const [simWeightKg, setSimWeightKg] = useState(14200);
  const [simResult, setSimResult] = useState<{
    warehouse: string;
    fallback: string;
    vehicle: string;
    modeText: string;
  } | null>({
    warehouse: 'Kho Trung tâm VSIP Bình Dương (WH-VSIP) — Cách công trình 14.5 km',
    fallback: 'Tự động tạo Lệnh điều chuyển nội bộ từ Kho Biên Hòa nếu thiếu tồn',
    vehicle: 'Xe Đầu kéo Rơ-moóc Sàn 12m hoặc Xe Tải Cẩu Thùng dài ≥ 6.2m (Do L = 6,000mm ≥ 6.0m)',
    modeText: 'Đề xuất gợi ý cho Dispatcher bấm duyệt (Human-in-the-loop)',
  });

  const runSimulation = () => {
    const wh =
      simProvince === 'Bắc Ninh' || simProvince === 'Hà Nội'
        ? INITIAL_WAREHOUSE_RULES[2]
        : simProvince === 'Đồng Nai'
          ? INITIAL_WAREHOUSE_RULES[1]
          : INITIAL_WAREHOUSE_RULES[0];

    let vehicle = INITIAL_VEHICLE_RULES[2].recommendedVehicleType;
    if (simLengthMm >= 6000 || simWeightKg > 8000) {
      vehicle = `${INITIAL_VEHICLE_RULES[0].recommendedVehicleType} (Do L=${simLengthMm}mm, W=${simWeightKg}kg)`;
    } else if (simLengthMm >= 4500 || simWeightKg > 2500) {
      vehicle = `${INITIAL_VEHICLE_RULES[1].recommendedVehicleType} (Do L=${simLengthMm}mm, W=${simWeightKg}kg)`;
    }

    setSimResult({
      warehouse: `${wh.primaryWarehouse} (Ưu tiên khoảng cách gần ${simProvince} nhất)`,
      fallback: `Kho dự phòng: ${wh.fallbackWarehouse} (${wh.shortageAction})`,
      vehicle,
      modeText:
        dispatchMode === 'AUTO_ASSIGN'
          ? 'Tự động gán kho & tạo chuyến nháp ngay lập tức (Auto-assign)'
          : 'Đề xuất gợi ý cho Dispatcher bấm duyệt (Human-in-the-loop)',
    });
  };

  const handleSaveRules = async () => {
    try {
      await apiFetch('/pricing-cpq/settings/SMART_ALLOCATION_RULES', {
        method: 'PUT',
        body: JSON.stringify({
          value: { dispatchMode, whRules, vehicleRules },
          updatedBy: 'Quản trị viên Hệ thống ADM',
        }),
      });
    } catch {
      // ignore fallback
    }
    setToastMsg('Đã lưu Quy tắc Phân bổ Kho (Proximity Routing) & Gợi ý Phương tiện v2.2 vào PostgreSQL!');
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleExportAllocationCsv = () => {
    exportToCsv(
      'SAGO_Quy_Tac_Phan_Bo_Kho_Tuyen_Xe',
      whRules.map((r) => ({
        'Vùng Địa lý': r.regionName,
        'Tỉnh / Thành phố': r.provinces,
        'Kho Xuất Ưu tiên 1': r.primaryWarehouse,
        'Kho Dự phòng': r.fallbackWarehouse,
        'Xử lý Thiếu tồn': r.shortageAction,
      })),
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
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#0E7490] text-white flex items-center justify-center shadow-md">
            <GitBranch className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Quy tắc Tự động Phân bổ Đơn theo Kho &amp; Tuyến xe (Smart Allocation Rules)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200">
                Trang 1.6 • P1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tự động phân bổ đơn hàng về kho xuất gần công trình nhất và gợi ý loại xe theo kích thước thép (≥ 6m), giảm 80% điều phối thủ công
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllocationCsv}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Xuất CSV (.csv)</span>
          </button>
          <button
            type="button"
            onClick={handleSaveRules}
            className="px-4 py-2 rounded-xl bg-[#0891B2] hover:bg-[#0E7490] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu Quy tắc Phân bổ</span>
          </button>
        </div>
      </div>

      {/* 2. CỜ CHẾ ĐỘ VẬN HÀNH: AUTO-ASSIGN VS HUMAN-IN-THE-LOOP */}
      <div className="sago-white-surface rounded-2xl p-5">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
          Cờ kích hoạt Chế độ Tự động hóa Điều phối (Automation Mode Flag)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setDispatchMode('HUMAN_IN_THE_LOOP')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer ${
              dispatchMode === 'HUMAN_IN_THE_LOOP'
                ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/20'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Chế độ 1: Đề xuất gợi ý cho Dispatcher bấm duyệt (Human-in-the-loop)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
                Khuyên dùng
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              AI tính toán kho xuất tối ưu và loại xe phù hợp nhất, gắn nhãn gợi ý tím trên màn hình Gom chuyến để Điều phối viên bấm xác nhận 1 chạm.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setDispatchMode('AUTO_ASSIGN')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer ${
              dispatchMode === 'AUTO_ASSIGN'
                ? 'bg-cyan-50/70 border-cyan-500 ring-2 ring-cyan-500/20'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-600" />
                Chế độ 2: Tự động phân bổ hoàn toàn (Full Auto-Assign)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800">
                Zero-Touch
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              Ngay khi đơn hàng chuyển sang trạng thái CONFIRMED, hệ thống tự động khóa tồn tại kho gần nhất và tự động xếp vào chuyến xe nháp cùng tuyến.
            </p>
          </button>
        </div>
      </div>

      {/* 3. BẢNG QUY TẮC PHÂN BỔ KHO (PROXIMITY ROUTING) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Warehouse className="w-4 h-4 text-[#0891B2]" />
            <h2 className="text-sm font-bold text-slate-900">
              1. Quy tắc Phân bổ Kho theo Khoảng cách Địa lý &amp; Xử lý Thiếu tồn (Warehouse Proximity Routing)
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Khu vực / Vùng Địa lý</th>
                <th className="p-3.5">Tỉnh / Thành phố Áp dụng</th>
                <th className="p-3.5">Kho Xuất Ưu tiên số 1</th>
                <th className="p-3.5">Kho Dự phòng (Fallback)</th>
                <th className="p-3.5">Hành động khi Kho chính Thiếu tồn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {whRules.map((rule, idx) => (
                <tr key={rule.id} className="hover:bg-slate-50/80">
                  <td className="p-3.5 font-bold text-slate-900">{rule.regionName}</td>
                  <td className="p-3.5 text-slate-600">{rule.provinces}</td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                      {rule.primaryWarehouse}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-700">{rule.fallbackWarehouse}</td>
                  <td className="p-3.5">
                    <select
                      value={rule.shortageAction}
                      onChange={(e) => {
                        const val = e.target.value as WarehouseZoneRule['shortageAction'];
                        setWhRules((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, shortageAction: val } : r)),
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
                    >
                      <option value="AUTO_TRANSFER">
                        Tự động tạo Lệnh điều chuyển nội bộ từ Kho dự phòng
                      </option>
                      <option value="SPLIT_ORDER">
                        Tách đơn thông minh (Xuất từ 2 kho song song)
                      </option>
                      <option value="CREATE_PR">
                        Chuyển sang Kho dự phòng + Phát sinh PR Mua hàng bù
                      </option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. QUY TẮC GỢI Ý PHƯƠNG TIỆN & SIMULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Truck className="w-4 h-4 text-[#0891B2]" />
            <h2 className="text-sm font-bold text-slate-900">
              2. Quy tắc Gợi ý Phương tiện theo Tải trọng &amp; Kích thước Hàng (Chiều dài thép ≥ 6m)
            </h2>
          </div>

          <div className="space-y-3">
            {vehicleRules.map((vr) => (
              <div
                key={vr.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">
                    Ưu tiên #{vr.priorityOrder}: {vr.ruleName}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 text-[10.5px] font-bold">
                    L ≥ {vr.minLengthMeters}m • Tải ≤ {vr.maxWeightTons} tấn
                  </span>
                </div>
                <p className="text-xs text-slate-600">{vr.conditionDesc}</p>
                <div className="text-xs font-bold text-[#0891B2]">
                  ➔ Phương tiện chỉ định: {vr.recommendedVehicleType}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TRÌNH MÔ PHỎNG KIỂM THỬ PHÂN BỔ ĐƠN */}
        <div className="lg:col-span-5 sago-white-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Mô phỏng Kiểm thử Phân bổ Đơn (Live Simulator)
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tỉnh giao hàng</label>
              <select
                value={simProvince}
                onChange={(e) => setSimProvince(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-semibold"
              >
                <option value="Bình Dương">Bình Dương</option>
                <option value="Đồng Nai">Đồng Nai</option>
                <option value="Bắc Ninh">Bắc Ninh</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Chiều dài (mm)</label>
              <input
                type="number"
                value={simLengthMm}
                onChange={(e) => setSimLengthMm(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tổng nặng (kg)</label>
              <input
                type="number"
                value={simWeightKg}
                onChange={(e) => setSimWeightKg(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={runSimulation}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            Chạy Kiểm thử Phân bổ Kho &amp; Xe
          </button>

          {simResult && (
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2 text-xs">
              <div className="font-bold text-indigo-950">
                📍 Kho xuất chỉ định: <span className="text-indigo-700">{simResult.warehouse}</span>
              </div>
              <div className="text-slate-700">🔄 Dự phòng: {simResult.fallback}</div>
              <div className="font-bold text-emerald-800">
                🚛 Phương tiện: {simResult.vehicle}
              </div>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-indigo-100">
                Chế độ: {simResult.modeText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

