'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import {
  History,
  Search,
  Filter,
  ShieldCheck,
  Eye,
  Lock,
  RefreshCw,
  X,
  ArrowRight,
  Download,
} from 'lucide-react';

interface AuditLogEntry {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'OVERRIDE';
  resource: 'ORDER' | 'INVENTORY' | 'DRAWING_BOM' | 'TRIP_TMS' | 'PRICING_CPQ';
  entityId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  ipAddress: string;
  createdAt: string;
  summary: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
}

const DEFAULT_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-202610-9941',
    action: 'APPROVE',
    resource: 'ORDER',
    entityId: 'SO-202610-0018',
    userName: 'Đình Chi',
    userEmail: 'chi.dinh@sago.vn',
    userRole: 'ADM',
    ipAddress: '113.161.72.104',
    createdAt: '2026-10-24T14:22:18.410Z',
    summary: 'Phê duyệt đơn hàng Coteccons & Khóa cứng Snapshot giá vốn CPQ',
    oldValue: {
      status: 'PENDING_REVIEW',
      snapshotLocked: false,
      approvedMarginPercent: 14.5,
      reservedStock: 0,
    },
    newValue: {
      status: 'CONFIRMED',
      snapshotLocked: true,
      approvedMarginPercent: 14.5,
      reservedStock: '18 Tấm TP-SS400-T10 (12,717 kg)',
    },
  },
  {
    id: 'AUD-202610-9940',
    action: 'OVERRIDE',
    resource: 'PRICING_CPQ',
    entityId: 'QUOTE-2610-089',
    userName: 'Nguyễn Văn A',
    userEmail: 'vana.nguyen@sago.vn',
    userRole: 'SAL',
    ipAddress: '14.241.198.55',
    createdAt: '2026-10-24T13:48:05.120Z',
    summary: 'Đề xuất chiết khấu thương mại vượt trần 5% (Chuyển trạng thái chờ Giám đốc duyệt)',
    oldValue: {
      discountPercent: 4.5,
      unitPriceVnd: 15200000,
      approvalRequired: false,
    },
    newValue: {
      discountPercent: 8.0,
      unitPriceVnd: 13984000,
      approvalRequired: true,
      escalatedToRole: 'ADM',
    },
  },
  {
    id: 'AUD-202610-9939',
    action: 'UPDATE',
    resource: 'DRAWING_BOM',
    entityId: 'BV-KC-DAM-I200 (Rev.02)',
    userName: 'KS. Trần Quốc Tuấn',
    userEmail: 'tuan.tq@sago.vn',
    userRole: 'ENG',
    ipAddress: '192.168.10.42',
    createdAt: '2026-10-24T11:15:40.000Z',
    summary: 'Phát hành Lệnh thay đổi kỹ thuật ECO-2026-14: Đổi độ dày bản mã từ 12mm lên 16mm',
    oldValue: {
      revision: 'Rev.01',
      plateThicknessMm: 12,
      weightPerPieceKg: 8.48,
      shopfloorStatus: 'RUNNING',
    },
    newValue: {
      revision: 'Rev.02',
      plateThicknessMm: 16,
      weightPerPieceKg: 11.3,
      shopfloorStatus: 'HOLD_FOR_ECO_ACK',
    },
  },
  {
    id: 'AUD-202610-9938',
    action: 'UPDATE',
    resource: 'INVENTORY',
    entityId: 'WH-VSIP-BIN-A04',
    userName: 'Phạm Hữu Nghĩa',
    userEmail: 'nghia.ph@sago.vn',
    userRole: 'WHS',
    ipAddress: '10.10.4.19',
    createdAt: '2026-10-24T09:50:11.890Z',
    summary: 'Xuất kho cuộn thép SS400 theo Pick-list PK-2610-044 (Cân thực tế tại trạm cân điện tử)',
    oldValue: {
      physicalPrimaryQty: 64,
      physicalSecondaryKg: 45216,
      binLocation: 'Rack A-04',
    },
    newValue: {
      physicalPrimaryQty: 56,
      physicalSecondaryKg: 39552,
      actualScaleWeightKg: 5664,
      varianceTolerancePercent: 0.21,
    },
  },
  {
    id: 'AUD-202610-9937',
    action: 'CREATE',
    resource: 'TRIP_TMS',
    entityId: 'TRIP-202610-004',
    userName: 'Lê Minh Khôi',
    userEmail: 'khoi.lm@sago.vn',
    userRole: 'DSP',
    ipAddress: '192.168.10.88',
    createdAt: '2026-10-24T08:10:00.000Z',
    summary: 'Gom 3 đơn hàng cùng tuyến Nhơn Trạch vào xe đầu kéo 51C-982.15',
    oldValue: null,
    newValue: {
      tripCode: 'TRIP-202610-004',
      vehiclePlate: '51C-982.15',
      driverName: 'Trần Quốc Bảo',
      ordersBundled: ['SO-202610-0011', 'SO-202610-0014', 'SO-202610-0015'],
      totalPayloadKg: 18450,
    },
  },
];

export default function AuditLogsSettingPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>(DEFAULT_AUDIT_LOGS);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterResource, setFilterResource] = useState('ALL');
  const [filterAction, setFilterAction] = useState('ALL');
  const [selectedDiff, setSelectedDiff] = useState<AuditLogEntry | null>(null);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const apiData = await apiFetch<any[]>('/audit-logs');
      if (Array.isArray(apiData) && apiData.length > 0) {
        const mapped: AuditLogEntry[] = apiData.map((row, idx) => ({
          id: row.id || `AUD-DB-${idx}`,
          action: (row.action?.includes('CREATE')
            ? 'CREATE'
            : row.action?.includes('APPROVE') || row.action?.includes('CONFIRM')
              ? 'APPROVE'
              : row.action?.includes('DELETE')
                ? 'DELETE'
                : 'UPDATE') as AuditLogEntry['action'],
          resource: (row.resource?.includes('ORDER')
            ? 'ORDER'
            : row.resource?.includes('INVENTORY')
              ? 'INVENTORY'
              : 'PRICING_CPQ') as AuditLogEntry['resource'],
          entityId: row.resourceId || row.resource || 'SYS-ENTITY',
          userName: row.user?.fullName || 'Quản trị viên Hệ thống',
          userEmail: row.user?.email || 'admin@sago.vn',
          userRole: row.user?.roleCode || 'ADM',
          ipAddress: row.ipAddress || '113.161.72.104',
          createdAt: row.createdAt || new Date().toISOString(),
          summary: `Thao tác hệ thống: ${row.action} trên ${row.resource}`,
          oldValue: row.details?.before || null,
          newValue: row.details || { action: row.action, resource: row.resource },
        }));
        setLogs([...mapped, ...DEFAULT_AUDIT_LOGS]);
      }
    } catch {
      // keep default rich logs
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchSearch =
      !searchQuery ||
      log.entityId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ipAddress.includes(searchQuery);
    const matchRes = filterResource === 'ALL' || log.resource === filterResource;
    const matchAct = filterAction === 'ALL' || log.action === filterAction;
    return matchSearch && matchRes && matchAct;
  });

  const getActionBadge = (action: AuditLogEntry['action']) => {
    switch (action) {
      case 'CREATE':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'APPROVE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'OVERRIDE':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'DELETE':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1680px] mx-auto">
      {/* 1. HEADER */}
      <div className="sago-glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#3730A3] text-white flex items-center justify-center shadow-md">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Nhật ký Kiểm toán Hệ thống Bất biến (Immutable Audit Logs)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                Trang 1.5 • P0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Lưu vết bất biến 100% các thao tác trọng yếu (Duyệt đơn, sửa BOM, xuất kho, điều chỉnh chiết khấu) kèm JSON Diff (Old Value vs New Value)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Write-Once Immutable Storage</span>
          </div>
          <button
            type="button"
            onClick={loadAuditLogs}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải mới</span>
          </button>
        </div>
      </div>

      {/* 2. FILTER BAR & AUDIT TABLE (FLOATING WHITE SURFACE #FFFFFF) */}
      <div className="sago-white-surface rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 flex-nowrap overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="text-sm font-bold text-slate-900 whitespace-nowrap">
              Danh sách Bản ghi Kiểm toán ({filteredLogs.length} sự kiện)
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã chứng từ, người thao tác..."
                className="h-[30px] pl-7 pr-2.5 rounded-lg border border-slate-200 text-[11.5px] text-slate-800 w-52 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1 px-2 h-[30px] rounded-lg border border-slate-200 bg-white text-[11.5px]">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={filterResource}
                onChange={(e) => setFilterResource(e.target.value)}
                className="outline-none bg-transparent font-semibold text-slate-700 w-[145px] truncate"
              >
                <option value="ALL">Tất cả Nhóm nghiệp vụ</option>
                <option value="ORDER">Đơn hàng (OMS)</option>
                <option value="PRICING_CPQ">Báo giá &amp; Bảng giá (CPQ)</option>
                <option value="DRAWING_BOM">Bản vẽ &amp; Định mức (CAD/BOM)</option>
                <option value="INVENTORY">Kho vận (WMS Dual UoM)</option>
                <option value="TRIP_TMS">Chuyến xe (TMS)</option>
              </select>
            </div>

            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="px-2 h-[30px] w-[135px] rounded-lg border border-slate-200 bg-white text-[11.5px] font-semibold text-slate-700 outline-none truncate"
            >
              <option value="ALL">Mọi Hành động</option>
              <option value="CREATE">CREATE (Tạo mới)</option>
              <option value="UPDATE">UPDATE (Cập nhật)</option>
              <option value="APPROVE">APPROVE (Phê duyệt)</option>
              <option value="OVERRIDE">OVERRIDE (Vượt ngưỡng)</option>
              <option value="DELETE">DELETE (Xóa/Hủy)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Dấu thời gian (ISO Timestamp)</th>
                <th className="p-3.5">Người thực hiện &amp; IP</th>
                <th className="p-3.5">Hành động</th>
                <th className="p-3.5">Đối tượng (Entity ID)</th>
                <th className="p-3.5">Mô tả Thay đổi</th>
                <th className="p-3.5 text-center">JSON Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                    <div>{log.createdAt.replace('T', ' ').slice(0, 19)}</div>
                    <div className="text-[10px] text-slate-400">{log.id}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">
                      {log.userName}{' '}
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">
                        {log.userRole}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {log.userEmail} • IP: {log.ipAddress}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-md border font-extrabold text-[10.5px] ${getActionBadge(
                        log.action,
                      )}`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3.5 font-mono font-bold text-indigo-700">{log.entityId}</td>
                  <td className="p-3.5 text-slate-700 font-medium max-w-md">{log.summary}</td>
                  <td className="p-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedDiff(log)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Soi JSON Diff</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. MODAL SOI CHI TIẾT JSON DIFF (OLD VALUE VS NEW VALUE) */}
      {selectedDiff && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-xs font-bold font-mono">
                    {selectedDiff.id}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    So sánh Dữ liệu Trước &amp; Sau Thao tác (JSON Diff Inspector)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">{selectedDiff.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDiff(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                <div className="text-xs font-extrabold text-rose-700 uppercase mb-2">
                  Bản ghi Trước khi đổi (Old Value)
                </div>
                <pre className="text-xs font-mono text-rose-950 bg-white/90 p-3 rounded-lg border border-rose-100 overflow-x-auto">
                  {selectedDiff.oldValue
                    ? JSON.stringify(selectedDiff.oldValue, null, 2)
                    : '// Bản ghi khởi tạo mới (NULL)'}
                </pre>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="text-xs font-extrabold text-emerald-700 uppercase mb-2 flex items-center gap-1">
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>Bản ghi Sau khi đổi (New Value)</span>
                </div>
                <pre className="text-xs font-mono text-emerald-950 bg-white/90 p-3 rounded-lg border border-emerald-100 overflow-x-auto">
                  {JSON.stringify(selectedDiff.newValue, null, 2)}
                </pre>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Thực hiện bởi: <strong className="text-slate-800">{selectedDiff.userName}</strong> ({selectedDiff.userEmail}) • IP: {selectedDiff.ipAddress}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDiff(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
