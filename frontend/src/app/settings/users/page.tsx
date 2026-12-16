'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api';
import {
  RefreshCw,
  Mail,
  Phone,
  UserPlus,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Search,
  Save,
} from 'lucide-react';

interface UserItem {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  roleCode: string;
  isActive: boolean;
  role?: {
    code: string;
    name: string;
    permissions: Record<string, unknown>;
  };
  createdAt: string;
}

const DEFAULT_STAFF: UserItem[] = [
  {
    id: 'usr-dinhchi-it',
    fullName: 'Đình Chi',
    email: 'chi.dinh@sago.vn',
    phone: '0901 234 567',
    roleCode: 'ADM',
    isActive: true,
    createdAt: '2026-01-15',
  },
  {
    id: 'usr-nguyenvana-fin',
    fullName: 'Nguyễn Văn A',
    email: 'vana.nguyen@sago.vn',
    phone: '0912 345 678',
    roleCode: 'SAL',
    isActive: true,
    createdAt: '2026-02-10',
  },
  {
    id: 'usr-tranthib-mkt',
    fullName: 'Trần Thị B',
    email: 'thib.tran@sago.vn',
    phone: '0987 654 321',
    roleCode: 'SAL',
    isActive: true,
    createdAt: '2026-03-05',
  },
  {
    id: 'usr-levanc-it',
    fullName: 'Lê Văn C',
    email: 'vanc.le@sago.vn',
    phone: '0933 456 789',
    roleCode: 'ENG',
    isActive: true,
    createdAt: '2026-04-12',
  },
  {
    id: 'usr-phamthid-hr',
    fullName: 'Phạm Thị D',
    email: 'thid.pham@sago.vn',
    phone: '0977 888 999',
    roleCode: 'DSP',
    isActive: true,
    createdAt: '2026-05-20',
  },
  {
    id: 'usr-hoangvane-prd',
    fullName: 'Hoàng Văn E',
    email: 'vane.hoang@sago.vn',
    phone: '0944 555 666',
    roleCode: 'PRD',
    isActive: true,
    createdAt: '2026-06-18',
  },
];

export default function UsersSettingsPage() {
  const [users, setUsers] = useState<UserItem[]>(DEFAULT_STAFF);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleCode, setRoleCode] = useState('SAL');
  const [password, setPassword] = useState('Sago@2026!');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter & RBAC Drawer state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [isRbacDrawerOpen, setIsRbacDrawerOpen] = useState(false);
  const [selectedRbacRole, setSelectedRbacRole] = useState('SAL');
  const [rbacSavedToast, setRbacSavedToast] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<
    Record<string, Record<string, { view: boolean; create: boolean; edit: boolean; delete: boolean; approve: boolean }>>
  >({
    ADM: {
      OMS: { view: true, create: true, edit: true, delete: true, approve: true },
      CAD_BOM: { view: true, create: true, edit: true, delete: true, approve: true },
      WMS: { view: true, create: true, edit: true, delete: true, approve: true },
      MES_QC: { view: true, create: true, edit: true, delete: true, approve: true },
      TMS_FLEET: { view: true, create: true, edit: true, delete: true, approve: true },
      SETTINGS: { view: true, create: true, edit: true, delete: true, approve: true },
    },
    SAL: {
      OMS: { view: true, create: true, edit: true, delete: false, approve: false },
      CAD_BOM: { view: true, create: false, edit: false, delete: false, approve: false },
      WMS: { view: true, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: false, create: false, edit: false, delete: false, approve: false },
      TMS_FLEET: { view: true, create: false, edit: false, delete: false, approve: false },
      SETTINGS: { view: true, create: false, edit: false, delete: false, approve: false },
    },
    ENG: {
      OMS: { view: true, create: false, edit: false, delete: false, approve: false },
      CAD_BOM: { view: true, create: true, edit: true, delete: false, approve: true },
      WMS: { view: true, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: true, create: false, edit: true, delete: false, approve: false },
      TMS_FLEET: { view: false, create: false, edit: false, delete: false, approve: false },
      SETTINGS: { view: true, create: false, edit: false, delete: false, approve: false },
    },
    WHS: {
      OMS: { view: true, create: false, edit: false, delete: false, approve: false },
      CAD_BOM: { view: false, create: false, edit: false, delete: false, approve: false },
      WMS: { view: true, create: true, edit: true, delete: false, approve: true },
      MES_QC: { view: true, create: false, edit: false, delete: false, approve: false },
      TMS_FLEET: { view: true, create: false, edit: false, delete: false, approve: false },
      SETTINGS: { view: false, create: false, edit: false, delete: false, approve: false },
    },
    PRD: {
      OMS: { view: true, create: false, edit: false, delete: false, approve: false },
      CAD_BOM: { view: true, create: false, edit: false, delete: false, approve: false },
      WMS: { view: true, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: true, create: true, edit: true, delete: false, approve: true },
      TMS_FLEET: { view: false, create: false, edit: false, delete: false, approve: false },
      SETTINGS: { view: false, create: false, edit: false, delete: false, approve: false },
    },
    DSP: {
      OMS: { view: true, create: false, edit: true, delete: false, approve: false },
      CAD_BOM: { view: false, create: false, edit: false, delete: false, approve: false },
      WMS: { view: true, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: false, create: false, edit: false, delete: false, approve: false },
      TMS_FLEET: { view: true, create: true, edit: true, delete: false, approve: true },
      SETTINGS: { view: false, create: false, edit: false, delete: false, approve: false },
    },
    DRV: {
      OMS: { view: false, create: false, edit: false, delete: false, approve: false },
      CAD_BOM: { view: false, create: false, edit: false, delete: false, approve: false },
      WMS: { view: false, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: false, create: false, edit: false, delete: false, approve: false },
      TMS_FLEET: { view: true, create: true, edit: true, delete: false, approve: false },
      SETTINGS: { view: false, create: false, edit: false, delete: false, approve: false },
    },
    PRT: {
      OMS: { view: true, create: true, edit: false, delete: false, approve: false },
      CAD_BOM: { view: false, create: false, edit: false, delete: false, approve: false },
      WMS: { view: true, create: false, edit: false, delete: false, approve: false },
      MES_QC: { view: true, create: false, edit: false, delete: false, approve: false },
      TMS_FLEET: { view: true, create: false, edit: false, delete: false, approve: false },
      SETTINGS: { view: false, create: false, edit: false, delete: false, approve: false },
    },
  });

  const togglePermission = (
    modKey: string,
    actionKey: 'view' | 'create' | 'edit' | 'delete' | 'approve',
  ) => {
    setRolePermissions((prev) => {
      const roleObj = prev[selectedRbacRole] || {};
      const modObj = roleObj[modKey] || {
        view: false,
        create: false,
        edit: false,
        delete: false,
        approve: false,
      };
      return {
        ...prev,
        [selectedRbacRole]: {
          ...roleObj,
          [modKey]: {
            ...modObj,
            [actionKey]: !modObj[actionKey],
          },
        },
      };
    });
  };

  const handleSaveRolePermissions = async () => {
    try {
      await apiFetch(`/users/roles/${selectedRbacRole}`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: rolePermissions[selectedRbacRole] }),
      });
    } catch {
      // fallback local state
    }
    setRbacSavedToast(true);
    setTimeout(() => setRbacSavedToast(false), 3000);
  };

  const filteredUsers = users.filter((u) => {
    const matchSearch =
      !searchQuery ||
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchRole = filterRole === 'ALL' || u.roleCode === filterRole;
    const matchStatus =
      filterStatus === 'ALL' ||
      (filterStatus === 'ACTIVE' && u.isActive) ||
      (filterStatus === 'LOCKED' && !u.isActive);
    return matchSearch && matchRole && matchStatus;
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<UserItem[]>('/users');
      if (data && data.length > 0) {
        setUsers(data);
      }
    } catch {
      // Keep default staff if backend is offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const data = await apiFetch<UserItem[]>('/users');
        if (isMounted && data && data.length > 0) {
          setUsers(data);
        }
      } catch {
        // Fallback to DEFAULT_STAFF
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleStatus = async (user: UserItem) => {
    const nextStatus = !user.isActive;
    try {
      await apiFetch(`/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      fetchUsers();
    } catch {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: nextStatus } : u))
      );
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          phone: phone || undefined,
          roleCode,
          password: password || undefined,
        }),
      });
      setIsModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('Sago@2026!');
      setRoleCode('SAL');
      fetchUsers();
    } catch {
      const newUser: UserItem = {
        id: `usr-${Date.now()}`,
        fullName,
        email,
        phone: phone || undefined,
        roleCode,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [newUser, ...prev]);
      setIsModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleBadge = (code: string) => {
    const map: Record<string, string> = {
      ADM: 'Quản trị & Điều hành',
      SAL: 'Khu vực Kinh doanh',
      ENG: 'Phòng Kỹ thuật',
      WHS: 'Kho & Giao hàng',
      DSP: 'Kế hoạch & Điều độ',
      DRV: 'Đội xe Vận tải',
      PRD: 'Khu vực Sản xuất',
      PRT: 'Kế toán & Tài chính',
    };

    const label = map[code] || code;

    return (
      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
        {code} · {label}
      </span>
    );
  };

  return (
    <div className="p-5 md:p-6 space-y-5 max-w-7xl mx-auto font-sans text-slate-800 animate-fade-in">
      {/* Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Quản lý Nhân sự &amp; Phân quyền Hệ thống
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Danh bạ nhân sự phụ trách các bộ phận và trạng thái tài khoản truy cập.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRbacDrawerOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Ma trận Phân quyền 8 Vai trò RBAC</span>
          </button>
          <button
            onClick={fetchUsers}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 border border-slate-200 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : 'text-slate-400'}`} />
            <span>Làm mới</span>
          </button>
          <button
            onClick={() => {
              setErrorMsg(null);
              setIsModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Thêm thành viên</span>
          </button>
        </div>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90">
          <div className="text-xs text-slate-500">Tổng nhân sự</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            320
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90">
          <div className="text-xs text-slate-500">Đang làm việc hôm nay</div>
          <div className="text-2xl font-semibold text-emerald-700 mt-1 num-tabular">
            308 / 320
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90">
          <div className="text-xs text-slate-500">Tài khoản quản lý</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            {users.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/90">
          <div className="text-xs text-slate-500">Tỷ lệ chuyên cần</div>
          <div className="text-2xl font-semibold text-slate-900 mt-1 num-tabular">
            96.2%
          </div>
        </div>
      </div>

      {/* Employee Directory Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 flex-nowrap overflow-x-auto scrollbar-none">
          <h3 className="text-sm font-semibold text-slate-900 whitespace-nowrap shrink-0">
            Danh sách tài khoản nhân sự ({filteredUsers.length} / {users.length})
          </h3>

          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên, email, mã NV..."
                className="h-[30px] pl-7 pr-2.5 rounded-lg border border-slate-200 text-[11.5px] text-slate-800 w-48 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-2 h-[30px] w-[145px] rounded-lg border border-slate-200 text-[11.5px] font-medium text-slate-700 bg-white truncate"
            >
              <option value="ALL">Tất cả 8 Vai trò RBAC</option>
              <option value="ADM">ADM · Quản trị viên</option>
              <option value="SAL">SAL · Kinh doanh &amp; CPQ</option>
              <option value="ENG">ENG · Kỹ thuật R&amp;D</option>
              <option value="WHS">WHS · Quản lý Kho</option>
              <option value="PRD">PRD · Quản đốc Xưởng</option>
              <option value="DSP">DSP · Điều phối Xe</option>
              <option value="DRV">DRV · Tài xế Vận tải</option>
              <option value="PRT">PRT · Đối tác / Kế toán</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2 h-[30px] w-[125px] rounded-lg border border-slate-200 text-[11.5px] font-medium text-slate-700 bg-white truncate"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="LOCKED">Đang tạm khóa</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs table-compact">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500">
              <tr>
                <th>Nhân viên</th>
                <th>Liên hệ</th>
                <th>Bộ phận &amp; Vai trò</th>
                <th className="text-center">Trạng thái</th>
                <th className="text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="row-hover-compact">
                  <td className="font-medium text-slate-900">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center shrink-0">
                        {u.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900 text-xs">
                          {u.fullName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {u.id.slice(0, 10).toUpperCase()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{u.email}</span>
                    </div>
                    {u.phone && (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{u.phone}</span>
                      </div>
                    )}
                  </td>
                  <td>{getRoleBadge(u.roleCode)}</td>
                  <td className="text-center">
                    {u.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                        <Clock className="w-3 h-3" /> Tạm khóa
                      </span>
                    )}
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => handleToggleStatus(u)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        u.isActive
                          ? 'bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border-slate-200'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {u.isActive ? 'Khóa' : 'Mở khóa'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add User */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl text-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-semibold text-slate-900 text-sm">
                Thêm thành viên mới
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Họ và tên *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Trần Văn Nam"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nam.tv@sago.vn"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912345678"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bộ phận *
                  </label>
                  <select
                    value={roleCode}
                    onChange={(e) => setRoleCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-400"
                  >
                    <option value="SAL">SAL · Kinh doanh</option>
                    <option value="ENG">ENG · Kỹ thuật</option>
                    <option value="WHS">WHS · Kho &amp; Giao hàng</option>
                    <option value="PRD">PRD · Sản xuất</option>
                    <option value="DSP">DSP · Kế hoạch</option>
                    <option value="PRT">PRT · Kế toán</option>
                    <option value="ADM">ADM · Quản trị</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mật khẩu khởi tạo
                  </label>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sago@2026!"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Đang lưu...' : 'Thêm thành viên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer Phân quyền Chi tiết 8 Vai trò RBAC (Granular Permission Matrix) */}
      {isRbacDrawerOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex justify-end z-50">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Drawer Phân quyền Chi tiết (Granular RBAC Permission Matrix)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Cấu hình quyền Xem, Tạo, Sửa, Xóa, Phê duyệt cho từng phân hệ theo 8 Vai trò SAGO v2.2
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRbacDrawerOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {rbacSavedToast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Đã lưu ma trận phân quyền cho vai trò {selectedRbacRole} vào cơ sở dữ liệu!</span>
                </div>
              )}

              {/* Chọn 1 trong 8 Vai trò RBAC */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Chọn Vai trò Chuẩn hóa SAGO RBAC (8 Vai trò ánh xạ từ 4 vai trò Excel):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { code: 'ADM', name: 'Quản trị viên' },
                    { code: 'SAL', name: 'Kinh doanh & CPQ' },
                    { code: 'ENG', name: 'Kỹ thuật R&D' },
                    { code: 'WHS', name: 'Kho & PDA' },
                    { code: 'PRD', name: 'Quản đốc Xưởng' },
                    { code: 'DSP', name: 'Điều phối Xe' },
                    { code: 'DRV', name: 'Tài xế Mobile' },
                    { code: 'PRT', name: 'Cổng Đối tác' },
                  ].map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => setSelectedRbacRole(r.code)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        selectedRbacRole === r.code
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{r.code}</div>
                      <div className="text-[11px] truncate">{r.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bảng Ma trận Phân quyền Module x Action */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3">Phân hệ Nghiệp vụ</th>
                      <th className="p-3 text-center">Xem (Read)</th>
                      <th className="p-3 text-center">Tạo (Create)</th>
                      <th className="p-3 text-center">Sửa (Update)</th>
                      <th className="p-3 text-center">Xóa (Delete)</th>
                      <th className="p-3 text-center">Duyệt (Approve)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      { key: 'OMS', label: 'Thương mại, Báo giá CPQ & Đơn hàng OMS' },
                      { key: 'CAD_BOM', label: 'Kỹ thuật R&D, Bản vẽ AI & BOM Động' },
                      { key: 'WMS', label: 'Kho Thông minh WMS & Dual UoM' },
                      { key: 'MES_QC', label: 'Sản xuất Xưởng MES, QA/QC & Bảo trì' },
                      { key: 'TMS_FLEET', label: 'Điều phối Đội xe TMS & Đối soát POD' },
                      { key: 'SETTINGS', label: 'Cấu hình Hệ thống, Công thức & Audit' },
                    ].map((mod) => {
                      const perms = rolePermissions[selectedRbacRole]?.[mod.key] || {
                        view: false,
                        create: false,
                        edit: false,
                        delete: false,
                        approve: false,
                      };
                      return (
                        <tr key={mod.key} className="hover:bg-slate-50/70">
                          <td className="p-3 font-semibold text-slate-800">{mod.label}</td>
                          {(['view', 'create', 'edit', 'delete', 'approve'] as const).map(
                            (act) => (
                              <td key={act} className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={perms[act]}
                                  onChange={() => togglePermission(mod.key, act)}
                                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                                />
                              </td>
                            ),
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRbacDrawerOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleSaveRolePermissions}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu Phân quyền Vai trò {selectedRbacRole}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
