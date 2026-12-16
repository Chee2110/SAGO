"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Send,
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  Bot,
  ArrowRight,
} from "lucide-react";
import { emitDeptActivity } from "@/lib/deptActivityBus";

interface ChatMessage {
  id: string;
  role: "USER" | "COPILOT";
  text: string;
  actionLink?: { label: string; href: string };
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "m-1",
    role: "USER",
    text: "Hôm nay có những đơn hàng nào bị thiếu thép tấm SS400 5mm không?",
  },
  {
    id: "m-2",
    role: "COPILOT",
    text: "Có 3 đơn hàng đang bị thiếu tổng cộng 6,400 Kg thép tấm SS400 5mm: #SO-2026-1082, #SO-2026-1089 và lệnh sản xuất #MO-2026-0102. Nếu gộp thêm nhu cầu dự báo 30 ngày tới (14,200 Kg), tổng khối lượng đạt 20,600 Kg — vượt mức MOQ 20 Tấn của POSCO Yamato Vina để hưởng đơn giá ưu đãi 16,800 ₫/Kg.",
    actionLink: {
      label: "Mở Bảng Gom Đơn AI-MRP (Trang 7.1) để sinh PO ngay",
      href: "/procurement/requests",
    },
  },
];

export default function OperationsCopilotPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");

  const handleSendPrompt = (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "USER",
      text: q,
    };

    const replyMsg: ChatMessage = {
      id: `c-${Date.now() + 1}`,
      role: "COPILOT",
      text: "Tôi đã truy vấn trực tiếp Cơ sở dữ liệu Điều hành SAGO: Hiện có 01 chuyến xe #TRIP-2026-0815 (Biển số 51C-412.09) đang dừng quá 20 phút tại Quốc lộ 13, và 01 khuôn chấn #DIE-BEND-V16 vừa đạt ngưỡng 101,200 shots cần bảo dưỡng mài khuôn.",
      actionLink: {
        label: "Xem Radar GPS Đội xe (Trang 6.6)",
        href: "/trips/map-tracking",
      },
    };

    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput("");

    emitDeptActivity({
      roomCode: "PHONG_GIAM_DOC",
      deptName: "Trợ lý Điều hành AI Copilot",
      categoryLabel: "TRUY VẤN ĐIỀU HÀNH THÔNG MINH",
      title: `Ban Giám đốc vừa truy vấn Copilot: "${q.slice(0, 45)}..."`,
      accentColor: "#7c3aed",
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="sago-glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 mb-1">
            <Sparkles className="w-4 h-4" />
            Phân hệ XI • Trang 11.1 — Trợ lý Ảo Điều hành Thông minh (Autonomous Operations Copilot)
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hỏi đáp Dữ liệu Vận hành Chuỗi cung ứng & Ra Quyết định Tức thì
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tra cứu nhanh tình trạng thiếu hụt phôi thép, tiến độ lệnh sản xuất MO, điểm nghẽn giao thông đội xe và công nợ quá hạn bằng tiếng Việt tự nhiên.
          </p>
        </div>
      </div>

      {/* White Surface Chat Container */}
      <div className="sago-white-surface p-6 rounded-2xl border border-slate-200 shadow-lg space-y-5">
        <div className="flex flex-wrap gap-2">
          {[
            "Kiểm tra các xe tải có nguy cơ trễ SLA hôm nay",
            "Khuôn chấn CNC nào đã vượt định mức Shot Counter?",
            "Tổng hợp biên lợi nhuận gộp (Gross Margin) tháng 03/2026",
          ].map((preset) => (
            <button
              key={preset}
              onClick={() => handleSendPrompt(preset)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-purple-700 text-xs font-bold border border-slate-200 transition cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="space-y-4 max-h-[420px] overflow-y-auto p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "USER" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-2xl p-4 rounded-2xl text-xs space-y-2 ${
                  m.role === "USER"
                    ? "bg-slate-900 text-white font-semibold"
                    : "bg-white border border-slate-200 text-slate-800 shadow-xs"
                }`}
              >
                <div className="leading-relaxed">{m.text}</div>
                {m.actionLink && (
                  <Link
                    href={m.actionLink.href}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px]"
                  >
                    {m.actionLink.label} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendPrompt()}
            placeholder="Nhập câu hỏi điều hành cho SAGO Copilot..."
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600"
          />
          <button
            onClick={() => handleSendPrompt()}
            className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" /> Gửi Truy vấn
          </button>
        </div>
      </div>
    </div>
  );
}

