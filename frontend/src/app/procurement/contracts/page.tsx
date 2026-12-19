"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileCheck2, ArrowLeft, Download, Printer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { exportToCsv, printA4Document } from "@/lib/exportUtils";

const CONTRACTS = [
  {
    contractNo: "HĐNT-2026-POSCO-01",
    vendor: "POSCO Yamato Vina Steel",
    validity: "01/01/2026 – 31/12/2026",
    creditLimit: "15,000,000,000 ₫ (Net 60)",
    annualTargetTon: 1200,
    accumulatedTon: 940,
    rebateTier: "Đạt 78% sản lượng năm — Chiết khấu bậc 2 (1.8% hoàn tiền cuối năm)",
  },
  {
    contractNo: "HĐNT-2026-FHS-02",
    vendor: "Formosa Hà Tĩnh Steel (FHS)",
    validity: "01/01/2026 – 31/12/2026",
    creditLimit: "20,000,000,000 ₫ (Net 45)",
    annualTargetTon: 1500,
    accumulatedTon: 1120,
    rebateTier: "Đạt 75% sản lượng năm — Chiết khấu bậc 2 (1.5% hoàn tiền cuối năm)",
  },
];

export default function SupplierContractsPage() {
  const [contracts, setContracts] = useState(CONTRACTS);

  useEffect(() => {
    apiFetch<{ valueJson?: typeof CONTRACTS }>("/pricing-cpq/settings/SRM_SUPPLIER_CONTRACTS")
      .then((res) => {
        if (res?.valueJson && Array.isArray(res.valueJson) && res.valueJson.length > 0) {
          setContracts(res.valueJson);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportContractsCsv = () => {
    exportToCsv(
      "SAGO_Hop_Dong_Khung_Nha_Cung_Cap",
      contracts.map((c) => ({
        "Số Hợp đồng": c.contractNo,
        "Nhà cung cấp": c.vendor,
        "Thời hạn Hiệu lực": c.validity,
        "Hạn mức Tín dụng": c.creditLimit,
        "Sản lượng Lũy kế (Tấn)": c.accumulatedTon,
        "Cam kết Năm (Tấn)": c.annualTargetTon,
        "Bậc Chiết khấu Thưởng": c.rebateTier,
      }))
    );
  };

  return (
    <div className="p-6 max-w-[1680px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <FileCheck2 className="w-4 h-4" />
            Phân hệ VII • Trang 7.5 — Quản lý Hợp đồng Khung Nhà Cung cấp & Lịch sử Nhập hàng
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hợp đồng Nguyên tắc, Cam kết Sản lượng Năm (Rebate Tier) & Lịch sử Giao hàng
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi sản lượng thép nhập lũy kế trong năm để tối đa hóa khoản thưởng chiết khấu doanh số (Volume Rebate) từ nhà máy luyện thép.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={handleExportContractsCsv}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" /> Xuất CSV (.csv)
          </button>
          <button
            type="button"
            onClick={() =>
              printA4Document({
                title: "BÁO CÁO HỢP ĐỒNG NGUYÊN TẮC & THƯỞNG DOANH SỐ NĂM (REBATE TIER)",
                subtitle: "Phòng Mua hàng & Quản trị Nhà cung cấp SAGO SRM",
                documentCode: "CONTRACT-SRM-2026",
                columns: ["Số Hợp đồng", "Nhà cung cấp", "Hiệu lực", "Hạn mức Công nợ", "Sản lượng Lũy kế", "Chiết khấu Thưởng"],
                rows: contracts.map((c) => [
                  c.contractNo,
                  c.vendor,
                  c.validity,
                  c.creditLimit,
                  `${c.accumulatedTon} / ${c.annualTargetTon} Tấn`,
                  c.rebateTier,
                ]),
              })
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" /> In Hợp Đồng (A4)
          </button>
          <Link
            href="/procurement/orders"
            className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Đơn mua PO (7.2)
          </Link>
        </div>
      </div>

      {/* White Surface Table */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200/80 shadow-md space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 bg-slate-50">
                <th className="py-3.5 px-4">Số Hợp đồng Khung</th>
                <th className="py-3.5 px-4">Nhà cung cấp & Hiệu lực</th>
                <th className="py-3.5 px-4">Hạn mức Tín dụng</th>
                <th className="py-3.5 px-4">Sản lượng Lũy kế / Cam kết Năm</th>
                <th className="py-3.5 px-4">Bậc Chiết khấu Thưởng (Rebate Tier)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {contracts.map((c) => {
                const pct = Math.round((c.accumulatedTon / c.annualTargetTon) * 100);
                return (
                  <tr key={c.contractNo} className="hover:bg-slate-50/80">
                    <td className="py-4 px-4 font-mono font-black text-indigo-700">{c.contractNo}</td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-900">{c.vendor}</div>
                      <div className="text-[11px] text-slate-500">{c.validity}</div>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-slate-800">{c.creditLimit}</td>
                    <td className="py-4 px-4 w-64">
                      <div className="flex justify-between font-mono text-[11px] mb-1">
                        <span className="font-bold text-slate-900">
                          {c.accumulatedTon} / {c.annualTargetTon} Tấn
                        </span>
                        <span className="font-extrabold text-emerald-600">{pct}%</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="py-4 px-4 font-semibold text-emerald-700">{c.rebateTier}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

