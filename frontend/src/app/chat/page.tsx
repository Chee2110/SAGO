'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getStoredToken } from '@/lib/api';
import {
  ArrowUp,
  Square,
  Paperclip,
  Sparkles,
  Copy,
  Check,
  Plus,
  X,
  FileText,
  UploadCloud,
  PanelRightClose,
  PanelRight,
  ArrowRight,
  Wallet,
  Package,
  TrendingUp,
  Search,
  Building2,
  Receipt,
  MessageSquare,
  Trash2,
  Pencil,
} from 'lucide-react';

export interface ExtractedItem {
  itemCode?: string;
  itemName?: string;
  dimensions?: string;
  quantity?: number | string;
  unit?: string;
  color?: string;
  inventoryStatus?: string;
  unitPrice?: number;
  totalPrice?: number;
  [key: string]: unknown;
}

export interface TitleBlock {
  drawingName?: string;
  drawingNumber?: string;
  poNumber?: string;
  customerName?: string;
  scale?: string;
  date?: string;
  [key: string]: unknown;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  engine?: string;
  toolsUsed?: string[];
  fileName?: string;
  fileSize?: string;
  extractedItems?: ExtractedItem[];
  titleBlock?: TitleBlock;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const STARTER_CARDS = [
  {
    icon: Package,
    color: 'text-teal-600 bg-teal-50',
    title: 'Tổng quan kho hàng',
    desc: 'Phân tích tồn kho & mặt hàng cần nhập thêm',
    query: 'Tình hình kho hàng hiện tại thế nào? Có rủi ro gì cần lưu ý không?',
  },
  {
    icon: Wallet,
    color: 'text-rose-600 bg-rose-50',
    title: 'Tư vấn thu hồi công nợ',
    desc: 'Xem ai chạm trần nợ & đề xuất cách nhắc nợ',
    query: 'Kiểm tra khách hàng nào đang chạm trần nợ và gợi ý ưu tiên thu nợ giúp tôi',
  },
  {
    icon: TrendingUp,
    color: 'text-blue-600 bg-blue-50',
    title: 'Doanh thu & đơn hàng',
    desc: 'Tổng hợp giá trị đơn & tiến độ thực hiện',
    query: 'Tổng doanh thu và danh sách đơn hàng hiện tại là bao nhiêu?',
  },
  {
    icon: Search,
    color: 'text-indigo-600 bg-indigo-50',
    title: 'Hỏi đáp kỹ thuật & mã hàng',
    desc: 'Tra giá mã A010107-01 hoặc hỏi kiến thức nhôm kính',
    query: 'Phân tích biên lợi nhuận và tồn kho của mã A010107-01',
  },
];

const QUICK_PROMPTS = [
  { label: 'Tổng quan kho hàng', query: 'Tóm tắt tổng quan kho hàng hiện tại', icon: Package },
  { label: 'Ai đang chạm trần nợ?', query: 'Khách hàng nào đang chạm trần nợ nhất? Nên ưu tiên xử lý thế nào?', icon: Wallet },
  { label: 'Công nợ Coteccons', query: 'Công nợ của khách hàng MST 0303443233', icon: Building2 },
  { label: 'Doanh thu & đơn hàng', query: 'Tổng doanh thu và danh sách đơn hàng hiện tại là bao nhiêu?', icon: TrendingUp },
  { label: 'Hóa đơn & báo giá', query: 'Có bao nhiêu hóa đơn tài chính và báo giá trong hệ thống?', icon: Receipt },
  { label: 'Nhà cung cấp & sản xuất', query: 'Tổng hợp nhà cung cấp, lệnh sản xuất và chuyến xe hiện tại', icon: Building2 },
  { label: 'Tra mã A010107-01', query: 'Giá bán, giá nhập, biên lợi nhuận và tồn kho mã A010107-01', icon: Search },
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function nowTime(): string {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function buildTitle(firstText: string): string {
  const clean = firstText.replace(/\s+/g, ' ').trim();
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean || 'Cuộc trò chuyện mới';
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[12.5px] font-mono border border-slate-200/70"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function ChatMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed || /^[-=_]{3,}$/.test(trimmed)) {
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tbl: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tbl.push(lines[i].trim());
        i++;
      }
      if (tbl.length >= 2) {
        const parseCells = (r: string) =>
          r
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
        const headers = parseCells(tbl[0]);
        const bodyRows = tbl
          .slice(1)
          .filter((l) => !/^\|(\s*:?-+:?\s*\|)+$/.test(l))
          .map(parseCells);

        nodes.push(
          <div
            key={`tbl-${i}`}
            className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-white"
          >
            <table data-no-enhance="true" className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {headers.map((h, hi) => (
                    <th
                      key={hi}
                      className="px-3.5 py-2.5 text-center font-semibold text-slate-700 whitespace-nowrap"
                    >
                      {renderInline(h.replace(/\*+/g, ''))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bodyRows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-slate-50/70 transition-colors">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3.5 py-2.5 text-slate-700 align-top">
                        {renderInline(cell)}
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

    // Blockquote
    if (trimmed.startsWith('> ')) {
      nodes.push(
        <div
          key={`bq-${i}`}
          className="my-2 pl-3 border-l-2 border-blue-400 text-[13px] text-slate-600 italic bg-blue-50/40 py-1.5 pr-3 rounded-r-lg"
        >
          {renderInline(trimmed.slice(2))}
        </div>,
      );
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={`h3-${i}`} className="text-[14.5px] font-bold text-slate-900 mt-4 mb-1.5">
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h2 key={`h2-${i}`} className="text-[15.5px] font-bold text-slate-900 mt-4 mb-1.5">
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      nodes.push(
        <h1 key={`h1-${i}`} className="text-[16.5px] font-bold text-slate-950 mt-2 mb-2">
          {renderInline(trimmed.slice(2))}
        </h1>,
      );
      i++;
      continue;
    }

    // Bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: { text: string; nested: boolean }[] = [];
      while (i < lines.length && /^(\s*)[-*•]\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)[-*•]\s+(.*)$/);
        if (match) items.push({ text: match[2], nested: match[1].length >= 2 });
        i++;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5">
          {items.map((it, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 text-[14px] leading-relaxed text-slate-700 ${
                it.nested ? 'pl-5' : ''
              }`}
            >
              <span
                className={`mt-2 rounded-full shrink-0 ${
                  it.nested ? 'w-1.5 h-1.5 border border-slate-400' : 'w-1.5 h-1.5 bg-slate-400'
                }`}
              />
              <span className="min-w-0 flex-1">{renderInline(it.text)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      nodes.push(
        <ol
          key={`ol-${i}`}
          className="my-2 space-y-1.5 list-decimal list-inside text-[14px] leading-relaxed text-slate-700"
        >
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    nodes.push(
      <p key={`p-${i}`} className="text-[14px] leading-7 text-slate-700 my-1.5">
        {renderInline(trimmed)}
      </p>,
    );
    i++;
  }

  return <div className="space-y-0.5">{nodes}</div>;
}

export default function DedicatedAIChatboxPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [isAuthed, setIsAuthed] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load per-user chat history from PostgreSQL
  const loadSessions = useCallback(async () => {
    const token = getStoredToken();
    setIsAuthed(Boolean(token));
    if (!token) {
      setSessions([]);
      return;
    }
    try {
      const list = await apiFetch<ChatSession[]>('/chat-sessions');
      if (Array.isArray(list)) {
        setSessions(list);
      }
    } catch {
      setSessions([]);
    }
  }, []);

  // Auto-collapse right AI panel on tablet/mobile so chat stays wide & readable
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsMenuOpen(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, statusText]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [inputText]);

  const persistSession = async (sessionId: string, title: string, msgs: ChatMessage[]) => {
    const token = getStoredToken();
    if (!token) return;
    try {
      const saved = await apiFetch<ChatSession>(`/chat-sessions/${encodeURIComponent(sessionId)}`, {
        method: 'PUT',
        body: JSON.stringify({ title, messages: msgs }),
      });
      setSessions((prev) => {
        const rest = prev.filter((s) => s.id !== saved.id);
        return [saved, ...rest];
      });
    } catch {
      // ignore save error silently
    }
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setIsSending(false);
    setStatusText(null);
    setActiveSessionId(null);
    setMessages([]);
    setInputText('');
    setAttachedFile(null);
  };

  const handleSelectSession = (s: ChatSession) => {
    abortRef.current?.abort();
    setIsSending(false);
    setStatusText(null);
    setActiveSessionId(s.id);
    setMessages(Array.isArray(s.messages) ? s.messages : []);
  };

  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const token = getStoredToken();
    if (!token) return;
    try {
      await apiFetch(`/chat-sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveRename = async (s: ChatSession) => {
    const nextTitle = editingTitle.trim() || s.title;
    setEditingId(null);
    await persistSession(s.id, nextTitle, s.messages);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsSending(false);
    setStatusText(null);
  };

  const handleSendMessage = async (textToSend?: string, fileToSend?: File | null) => {
    const text = (textToSend !== undefined ? textToSend : inputText).trim();
    const file = fileToSend !== undefined ? fileToSend : attachedFile;
    if (!text && !file) return;
    if (isSending) return;

    const currentSessionId = activeSessionId || createId('chat');
    const existingSession = sessions.find((s) => s.id === currentSessionId);
    const sessionTitle =
      existingSession?.title || buildTitle(text || file?.name || 'Cuộc trò chuyện mới');

    if (!activeSessionId) {
      setActiveSessionId(currentSessionId);
    }

    const userMsg: ChatMessage = {
      id: createId('user'),
      sender: 'user',
      text: text || `Phân tích tệp: ${file?.name}`,
      timestamp: nowTime(),
      fileName: file?.name,
      fileSize: file ? `${(file.size / 1024).toFixed(1)} KB` : undefined,
    };

    const aiMsgId = createId('ai');
    const aiPlaceholder: ChatMessage = {
      id: aiMsgId,
      sender: 'assistant',
      text: '',
      timestamp: nowTime(),
      fileName: file?.name,
    };

    const historyForApi = messages.slice(-12).map((m) => ({
      role: m.sender,
      content: m.text,
    }));

    const baseMessages = [...messages, userMsg];
    setMessages([...baseMessages, aiPlaceholder]);
    setInputText('');
    setAttachedFile(null);
    setIsSending(true);
    setStatusText('Đang suy nghĩ...');

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    let metaEngine: string | undefined;
    let metaTools: string[] | undefined;
    let metaItems: ExtractedItem[] | undefined;
    let metaTitleBlock: TitleBlock | undefined;

    try {
      const formData = new FormData();
      formData.append('message', text || 'Bóc tách toàn bộ thông tin bản vẽ và vật tư');
      formData.append('history', JSON.stringify(historyForApi));
      formData.append('stream', 'true');
      if (file) formData.append('file', file);

      const token = getStoredToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: formData,
        signal: controller.signal,
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.type === 'status') {
              setStatusText(String(payload.text || 'Đang xử lý...'));
            } else if (payload.type === 'delta') {
              setStatusText(null);
              accumulated += String(payload.text || '');
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMsgId ? { ...m, text: accumulated } : m)),
              );
            } else if (payload.type === 'meta') {
              metaEngine = payload.engine;
              metaTools = payload.toolsUsed;
              metaItems = payload.extractedItems;
              metaTitleBlock = payload.titleBlock;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        engine: metaEngine,
                        toolsUsed: metaTools,
                        extractedItems: metaItems,
                        titleBlock: metaTitleBlock,
                      }
                    : m,
                ),
              );
            }
          } catch {
            // skip malformed SSE chunk
          }
        }
      }

      const finalAi: ChatMessage = {
        ...aiPlaceholder,
        text: accumulated || 'Đã xử lý xong.',
        engine: metaEngine,
        toolsUsed: metaTools,
        extractedItems: metaItems,
        titleBlock: metaTitleBlock,
      };
      const finalList = [...baseMessages, finalAi];
      setMessages(finalList);
      await persistSession(currentSessionId, sessionTitle, finalList);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        const finalAi: ChatMessage = {
          ...aiPlaceholder,
          text: accumulated || '*(Đã dừng phản hồi.)*',
        };
        const finalList = [...baseMessages, finalAi];
        setMessages(finalList);
        if (accumulated) {
          await persistSession(currentSessionId, sessionTitle, finalList);
        }
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, text: 'Chưa kết nối được máy chủ AI. Bạn vui lòng thử lại sau ít giây.' }
              : m,
          ),
        );
      }
    } finally {
      setIsSending(false);
      setStatusText(null);
      abortRef.current = null;
    }
  };

  const handlePushToOMS = (items?: ExtractedItem[], titleBlock?: TitleBlock) => {
    const payload = {
      customerName: titleBlock?.customerName || 'Công ty Cổ phần Nhôm An Phú',
      poNumber:
        titleBlock?.poNumber || titleBlock?.drawingNumber || `PO-AI-${Date.now().toString().slice(-4)}`,
      deliveryAddress: 'Thôn Khê Nữ, Xã Phúc Thịnh, TP. Hà Nội',
      slaDeliveryDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      items: items || [],
      fileName: titleBlock?.drawingName || 'Hồ sơ bản vẽ',
      confidenceScore: 99,
    };
    localStorage.setItem('sago_ai_extracted_order', JSON.stringify(payload));
    router.push('/orders/create?fromAi=1');
  };

  return (
    <div
      className="relative flex h-dvh w-full bg-white overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) setAttachedFile(f);
      }}
    >
      {/* LEFT: CHATGPT-STYLE CONVERSATION */}
      <div className="relative flex-1 flex flex-col min-w-0 h-full bg-white">
        {dragOver && (
          <div className="absolute inset-3 z-40 rounded-2xl border-2 border-dashed border-blue-400 bg-blue-50/90 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none">
            <UploadCloud className="w-10 h-10 text-blue-600 mb-2" />
            <div className="text-sm font-bold text-blue-900">Thả tệp PDF hoặc ảnh bản vẽ vào đây</div>
          </div>
        )}

        {/* Slim Header */}
        <div className="h-12 pl-14 pr-3 sm:px-5 lg:pl-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="text-[14px] font-bold text-slate-900 truncate">Trợ lý AI SAGO</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              qwen2.5:7b
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              title="Bắt đầu cuộc trò chuyện mới"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đoạn chat mới</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              title={isMenuOpen ? 'Ẩn menu AI bên phải' : 'Mở menu AI bên phải'}
            >
              {isMenuOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-6">
          {messages.length === 0 ? (
            <div className="h-full max-w-[760px] mx-auto flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 mb-4">
                <Sparkles className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Tôi có thể giúp gì cho bạn?
              </h1>
              <p className="text-[13.5px] text-slate-500 mt-1.5 max-w-md">
                Hỏi đáp tự nhiên mọi chủ đề, phân tích dữ liệu thật từ PostgreSQL, soạn thảo email/báo cáo hoặc tải bản vẽ PDF để bóc tách.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full mt-7 text-left">
                {STARTER_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => handleSendMessage(card.query)}
                      className="group p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition flex items-start gap-3 cursor-pointer"
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-slate-900">{card.title}</div>
                        <div className="text-[12px] text-slate-500 mt-0.5 leading-snug">{card.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-w-[780px] mx-auto py-6 space-y-6">
              {messages.map((msg, idx) =>
                msg.sender === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] space-y-1.5 flex flex-col items-end">
                      {msg.fileName && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{msg.fileName}</span>
                          {msg.fileSize && <span className="text-blue-500">({msg.fileSize})</span>}
                        </div>
                      )}
                      <div className="rounded-3xl bg-[#F1F5F9] text-slate-900 px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 mt-1">
                      <Sparkles
                        className={`w-3.5 h-3.5 ${
                          isSending && idx === messages.length - 1 ? 'animate-pulse' : ''
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      {isSending && idx === messages.length - 1 && statusText && !msg.text && (
                        <div className="inline-flex items-center gap-2 text-[13px] text-slate-500 py-1.5">
                          <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                          <span>{statusText}</span>
                        </div>
                      )}

                      {msg.text && <ChatMarkdown content={msg.text} />}

                      {msg.text && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-400">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 font-medium">Đã chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>

                          {msg.extractedItems && msg.extractedItems.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handlePushToOMS(msg.extractedItems, msg.titleBlock)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition cursor-pointer"
                            >
                              <span>Đẩy vào Tạo đơn</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <span className="ml-auto text-[11px]">{msg.timestamp}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Clean Composer */}
        <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0 bg-white">
          <div className="max-w-[780px] mx-auto">
            <div className="rounded-3xl bg-[#F8FAFC] border border-slate-200 shadow-xs focus-within:bg-white focus-within:border-slate-300 focus-within:shadow-md transition-all px-3 py-2">
              {attachedFile && (
                <div className="mb-2 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate font-medium">{attachedFile.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    className="text-blue-400 hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,.png,.jpg,.jpeg,.dwg,.dxf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachedFile(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Đính kèm PDF hoặc ảnh bản vẽ"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Hỏi bất cứ điều gì (Enter gửi, Shift+Enter xuống dòng)..."
                  className="flex-1 bg-transparent resize-none border-none text-[14px] leading-6 text-slate-900 placeholder-slate-400 focus:outline-hidden py-1 max-h-[140px]"
                />

                {isSending ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Dừng trả lời"
                    title="Dừng trả lời"
                    className="w-8 h-8 rounded-full bg-slate-900 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer shrink-0"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    disabled={!inputText.trim() && !attachedFile}
                    aria-label="Gửi tin nhắn"
                    className="w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center transition cursor-pointer shrink-0 disabled:bg-slate-300 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: COMPACT AI TOOLS & PER-USER HISTORY (Drawer overlay on < lg) */}
      {isMenuOpen && (
        <>
          <div
            onClick={() => setIsMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px]"
          />
          <aside className="fixed lg:relative inset-y-0 right-0 z-40 lg:z-auto w-[280px] max-w-[85vw] lg:w-[268px] shrink-0 h-full border-l border-slate-200/80 bg-[#FAFBFC] shadow-2xl lg:shadow-none flex flex-col overflow-hidden">
          <div className="h-12 px-4 border-b border-slate-200/70 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Công cụ AI
            </span>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              title="Đóng menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
            {/* Upload Box */}
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-3 rounded-xl border border-dashed border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/40 transition flex items-center justify-center gap-2 cursor-pointer text-xs font-semibold text-slate-700"
              >
                <UploadCloud className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Tải bản vẽ PDF / ảnh</span>
              </button>
            </div>

            {/* Per-user History */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Lịch sử của bạn
                </span>
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  + Mới
                </button>
              </div>

              {!isAuthed ? (
                <div className="text-[11.5px] text-slate-400 px-2 py-2">
                  Đăng nhập để lưu lịch sử trò chuyện riêng.
                </div>
              ) : sessions.length === 0 ? (
                <div className="text-[11.5px] text-slate-400 px-2 py-2">
                  Chưa có cuộc trò chuyện nào được lưu.
                </div>
              ) : (
                <div className="space-y-0.5 max-h-[240px] overflow-y-auto pr-0.5">
                  {sessions.map((s) => {
                    const active = s.id === activeSessionId;
                    return (
                      <div
                        key={s.id}
                        onClick={() => handleSelectSession(s)}
                        className={`group flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer transition text-[12px] ${
                          active
                            ? 'bg-white border border-slate-200 shadow-2xs text-slate-950 font-semibold'
                            : 'text-slate-600 hover:bg-white/80 hover:text-slate-900 border border-transparent'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {editingId === s.id ? (
                          <input
                            autoFocus
                            value={editingTitle}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onBlur={() => handleSaveRename(s)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(s);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="flex-1 min-w-0 bg-slate-50 border border-blue-400 rounded px-1.5 py-0.5 text-[11.5px] outline-hidden"
                          />
                        ) : (
                          <span className="flex-1 min-w-0 truncate">{s.title}</span>
                        )}
                        {editingId !== s.id && (
                          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(s.id);
                                setEditingTitle(s.title);
                              }}
                              title="Đổi tên"
                              className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSession(s.id, e)}
                              title="Xóa"
                              className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Câu hỏi nhanh
              </div>
              <div className="space-y-0.5">
                {QUICK_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      disabled={isSending}
                      onClick={() => handleSendMessage(item.query)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-[12px] font-medium text-slate-700 hover:bg-white hover:text-slate-950 hover:shadow-2xs border border-transparent hover:border-slate-200 transition cursor-pointer disabled:opacity-50"
                    >
                      <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="leading-snug">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
        </>
      )}
    </div>
  );
}
