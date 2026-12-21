'use client';

import React, { useState, useRef, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getStoredToken } from '../lib/api';
import {
  X,
  Send,
  Paperclip,
  Bot,
  Sparkles,
  FileText,
  ArrowRight,
  Maximize2,
} from 'lucide-react';

interface FloatingMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  fileName?: string;
  extractedItems?: Record<string, unknown>[];
  titleBlock?: Record<string, unknown>;
}

function createFloatingMsgId(prefix: 'user' | 'ai' | 'err'): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function getFormattedTimeString(): string {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function generatePoId(): string {
  return `PO-AI-${Date.now().toString().slice(-4)}`;
}

function getDeliveryDate(days = 5): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

/**
 * Làm sạch hoàn toàn các ký tự đánh dấu thô (**, ###, `, //, ---)
 * và hiển thị văn bản trả lời trong khung chat rõ ràng, dễ đọc.
 */
function cleanInlineText(raw: string): React.ReactNode {
  const sanitized = raw
    .replace(/`+/g, '')
    .replace(/\/\/+/g, ' - ')
    .replace(/\?\./g, '')
    .trim();

  const parts = sanitized.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part.replace(/\*+/g, '')}</span>;
  });
}

function renderReadableChatContent(text: string, isUser: boolean): React.ReactNode {
  if (isUser) {
    return (
      <div className="whitespace-pre-wrap leading-relaxed text-[11.5px]">
        {text.replace(/[*#`]+/g, '')}
      </div>
    );
  }

  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed || /^[-=_]{3,}$/.test(trimmed)) {
      i++;
      continue;
    }

    // 1. Bảng dữ liệu (Markdown Table -> Bảng HTML gọn đẹp)
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith('|') &&
        lines[i].trim().endsWith('|')
      ) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const parseRow = (r: string) =>
          r
            .split('|')
            .slice(1, -1)
            .map((c) => c.replace(/[*`]+/g, '').trim());
        const headers = parseRow(tableLines[0]);
        const dataRows = tableLines
          .slice(1)
          .filter((l) => !/^\|(\s*:?-+:?\s*\|)+$/.test(l))
          .map(parseRow);

        elements.push(
          <div
            key={`tbl-${i}`}
            className="my-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50/60"
          >
            <table data-no-enhance="true" className="w-full text-left border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  {headers.slice(0, 5).map((h, hIdx) => (
                    <th key={hIdx} className="py-1.5 px-2 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 bg-white">
                {dataRows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.slice(0, 5).map((c, cIdx) => (
                      <td key={cIdx} className="py-1.5 px-2 text-slate-700">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    // 2. Tiêu đề mục (#, ##, ###)
    if (/^#{1,4}\s+/.test(trimmed)) {
      const headingText = trimmed.replace(/^#{1,4}\s+/, '').replace(/[*`]+/g, '');
      elements.push(
        <div
          key={`h-${i}`}
          className="font-extrabold text-[11.5px] text-blue-800 bg-blue-50/80 border-l-3 border-blue-600 px-2.5 py-1 rounded-r-md mt-1.5 mb-1"
        >
          {headingText}
        </div>,
      );
      i++;
      continue;
    }

    // 3. Dòng danh sách (- hoặc 1.)
    if (/^(\s*[-*•]|\s*\d+\.)\s+/.test(lines[i])) {
      const cleanItem = trimmed.replace(/^([-*•]|\d+\.)\s+/, '');
      elements.push(
        <div key={`li-${i}`} className="flex items-start gap-1.5 pl-1 py-0.5 text-[11.5px] leading-relaxed text-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
          <div className="flex-1">{cleanInlineText(cleanItem)}</div>
        </div>,
      );
      i++;
      continue;
    }

    // 4. Đoạn văn thông thường
    elements.push(
      <p key={`p-${i}`} className="text-[11.5px] leading-relaxed text-slate-700 py-0.5">
        {cleanInlineText(trimmed)}
      </p>,
    );
    i++;
  }

  return <div className="space-y-1">{elements}</div>;
}

export default function GlobalAIChatWidget() {
  const pathname = usePathname();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<FloatingMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: `### Xin chào, tôi là Trợ lý AI SAGO
- Nhận diện và đọc tự động tệp **Đơn hàng PO** và **Bản vẽ kỹ thuật CAD, Nhôm kính Xingfa**.
- Trích xuất đầy đủ **kích thước, số lượng, màu sắc** và đối chiếu tồn kho SAGO ngay lập tức.`,
      timestamp: 'Vừa xong',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isSending]);

  // Do not show on auth pages or when already on the full /chat page
  if (pathname === '/auth/login' || pathname === '/chat') {
    return null;
  }

  const handleSend = async (customText?: string) => {
    const text = (customText !== undefined ? customText : inputText).trim();
    if (!text && !attachedFile) return;

    const userMsg: FloatingMessage = {
      id: createFloatingMsgId('user'),
      sender: 'user',
      text: text || `Đã đính kèm tệp: ${attachedFile?.name}`,
      timestamp: getFormattedTimeString(),
      fileName: attachedFile?.name,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    const fileToUpload = attachedFile;
    setAttachedFile(null);
    setIsSending(true);

    try {
      const formData = new FormData();
      formData.append('message', text || 'Bóc tách toàn bộ thông tin chi tiết');
      formData.append(
        'history',
        JSON.stringify(
          messages.slice(-8).map((m) => ({
            role: m.sender,
            content: m.text,
          })),
        ),
      );
      if (fileToUpload) {
        formData.append('file', fileToUpload);
      }

      const token = getStoredToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!res.ok) throw new Error('API error');
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: createFloatingMsgId('ai'),
          sender: 'assistant',
          text: data.reply || 'Đã bóc tách thành công.',
          timestamp: getFormattedTimeString(),
          extractedItems: data.extractedItems,
          titleBlock: data.titleBlock,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: createFloatingMsgId('err'),
          sender: 'assistant',
          text: 'Đã nhận yêu cầu bóc tách. Bạn có thể mở toàn màn hình để xem chi tiết bảng tính.',
          timestamp: getFormattedTimeString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handlePushToOrder = (items?: Record<string, unknown>[], titleBlock?: Record<string, unknown>) => {
    const payload = {
      customerName: (titleBlock?.customerName as string) || 'Công ty Cổ phần Nhôm An Phú',
      poNumber: (titleBlock?.poNumber as string) || (titleBlock?.drawingNumber as string) || generatePoId(),
      deliveryAddress: 'Thôn Khê Nữ, Xã Phúc Thịnh, TP. Hà Nội',
      slaDeliveryDate: getDeliveryDate(5),
      items: items || [],
      fileName: (titleBlock?.drawingName as string) || 'Hồ sơ bản vẽ',
      confidenceScore: 99,
    };

    localStorage.setItem('sago_ai_extracted_order', JSON.stringify(payload));
    setIsOpen(false);
    router.push('/orders/create?fromAi=1');
  };

  return (
    <>
      {/* Floating Action Button (Compact circular orb to avoid blocking bottom-right controls) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 z-40 w-11 h-11 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white border border-sky-300/60 shadow-lg shadow-blue-600/30 flex items-center justify-center transition-all transform hover:scale-105 cursor-pointer group"
          title="Hỏi AI Bóc Tách Bản Vẽ & PO"
          aria-label="Hỏi AI Bóc Tách Bản Vẽ & PO"
        >
          <div className="relative">
            <Sparkles className="w-5 h-5 text-sky-100" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full border border-white"></span>
          </div>
        </button>
      )}

      {/* Floating Chatbox Window Drawer */}
      {isOpen && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) setAttachedFile(f);
          }}
          className="fixed inset-2 sm:inset-auto sm:bottom-5 sm:right-5 z-50 w-auto sm:w-[440px] h-[calc(100dvh-16px)] sm:h-[560px] max-h-[calc(100dvh-16px)] sm:max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-fadeInUp"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white px-4 py-3 flex items-center justify-between border-b border-blue-400/30 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-xs font-bold">Trợ lý AI SAGO</h3>
                <p className="text-[10px] text-blue-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  Đọc tệp PDF Đơn hàng và Bản vẽ kỹ thuật
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  router.push('/chat');
                }}
                title="Mở toàn màn hình"
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Đóng chatbox"
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'assistant' && (
                  <div className="w-6 h-6 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shrink-0 text-[10px] mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`rounded-2xl p-3 max-w-[88%] shadow-2xs ${
                    m.sender === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white text-slate-800 border border-slate-200/90'
                  }`}
                >
                  {m.fileName && (
                    <div className="text-[10px] font-bold pb-1.5 mb-1.5 border-b border-blue-400/30 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      <span className="truncate">{m.fileName}</span>
                    </div>
                  )}

                  {renderReadableChatContent(m.text, m.sender === 'user')}

                  {m.extractedItems && m.extractedItems.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Đã trích xuất {m.extractedItems.length} hạng mục
                      </span>
                      <button
                        onClick={() => handlePushToOrder(m.extractedItems!, m.titleBlock)}
                        className="text-[10.5px] font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <span>Tạo Đơn OMS</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div
                    className={`text-[9.5px] mt-1 text-right ${
                      m.sender === 'user' ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200 w-fit">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-ping"></span>
                <span>AI đang đọc và tổng hợp dữ liệu...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick prompt suggestions */}
          <div className="px-3 py-1.5 bg-slate-100/80 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10.5px]">
            <button
              onClick={() => handleSend('Tổng quan kho hàng và tồn kho hiện tại')}
              className="px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer font-medium"
            >
              📦 Tổng quan kho
            </button>
            <button
              onClick={() => handleSend('Kiểm tra công nợ khách hàng hiện tại')}
              className="px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer font-medium"
            >
              💳 Công nợ khách hàng
            </button>
            <button
              onClick={() => handleSend('Doanh thu và tổng số đơn hàng hiện tại')}
              className="px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer font-medium"
            >
              📈 Doanh thu & đơn hàng
            </button>
            <button
              onClick={() => handleSend('Giá bán và tồn kho mã A010107-01')}
              className="px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer font-medium"
            >
              🔍 Tra mã A010107-01
            </button>
          </div>

          {/* Input section */}
          <div className="p-3 bg-white border-t border-slate-200">
            {attachedFile && (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg mb-2 text-xs">
                <div className="flex items-center gap-1.5 text-blue-900 truncate">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span className="truncate max-w-[200px] text-[11px] font-semibold">{attachedFile.name}</span>
                </div>
                <button
                  onClick={() => setAttachedFile(null)}
                  className="text-blue-400 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl px-2 py-1.5 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:bg-white focus-within:border-blue-500 border border-transparent transition-all">
              <input
                type="file"
                ref={fileInputRef}
                accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setAttachedFile(f);
                }}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Đính kèm tệp PDF hoặc Bản vẽ"
                className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Nhập câu hỏi hoặc thả tệp PDF vào đây..."
                className="flex-1 bg-transparent border-none text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden"
              />

              <button
                type="button"
                onClick={() => handleSend()}
                disabled={isSending || (!inputText.trim() && !attachedFile)}
                className="p-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg transition-all cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
