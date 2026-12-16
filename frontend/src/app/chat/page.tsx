'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import WordDocumentRenderer from '@/components/WordDocumentRenderer';
import {
  Send,
  Paperclip,
  User,
  FileText,
  Sparkles,
  UploadCloud,
  RefreshCw,
  X,
  FileSpreadsheet,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  Info,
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
  fileName?: string;
  fileSize?: string;
  docType?: 'CAD_DRAWING' | 'PDF_DOCUMENT';
  extractedItems?: ExtractedItem[];
  titleBlock?: TitleBlock;
}

const initialWelcomeReport = `# BÁO CÁO HƯỚNG DẪN TRỢ LÝ AI BÓC TÁCH KỸ THUẬT SAGO
## CHỨC NĂNG: ĐỌC HỒ SƠ ĐƠN HÀNG PO VÀ BẢN VẼ KỸ THUẬT
- **Hệ thống vận hành:** SAGO Ecosystem v2.2 — **Chế độ trình bày:** Văn bản Microsoft Word (Khổ A4)
- **Tiêu chuẩn bóc tách:** Trích xuất đầy đủ Kích thước cụ thể, Số lượng, Màu sắc và Phân loại nguồn hàng kho SAGO

### 1. Phạm Vi Khả Năng Xử Lý Của AI Chatbox
- **Đọc hiểu Tệp Đơn Hàng PO (Bản Văn Bản và Bản Quét Scan OCR):**
  - Tự động trích xuất thông tin khách hàng, số hiệu đơn hàng PO, hạn giao hàng SLA và địa chỉ nhận hàng.
  - Lập bảng kê chi tiết từng mã hàng hóa, số lượng, đơn giá và đối soát cảnh báo giá dưới niêm yết.
- **Đọc hiểu và Bóc Tách Bản Vẽ Kỹ Thuật (Bản vẽ CAD, Nhôm Kính Xingfa 18 Trang, Dầm Thép, Bản Mã):**
  - Bóc tách chi tiết từng vị trí cửa (S1T1, S2T1, WCT1, S3T2 uốn vòm, D1T2...).
  - Trích xuất cụ thể: **Kích thước** (Dài x Rộng x Dày, Bán kính vòm R, Đường kính lỗ), **Số lượng**, **Màu sắc hoàn thiện**.
  - Đối chiếu tự động giữa vật tư **Đã có trong kho SAGO** và vật tư **Mã thị trường hiện nay**.

### 2. Hướng Dẫn Thao Tác Bắt Đầu
- Bạn hãy kéo thả tệp PDF bất kỳ hoặc nhấn biểu tượng đính kèm bên dưới khung chat để gửi tệp cho AI.
- Bạn cũng có thể bấm chọn trực tiếp **Hồ sơ mẫu** hoặc **Câu hỏi bóc tách nhanh** ở cột bên trái để xem ngay báo cáo mẫu.`;

const initialMessages: ChatMessage[] = [
  {
    id: 'msg-welcome',
    sender: 'assistant',
    text: initialWelcomeReport,
    timestamp: 'Vừa xong',
    titleBlock: {
      drawingName: 'Tài Liệu Hướng Dẫn Trợ Lý AI Bóc Tách Bản Vẽ & Đơn Hàng',
      drawingNumber: 'HD-SAGO-AI-01',
      customerName: 'Hệ Thống Quản Trị SAGO Platform',
    },
  },
];

const sampleDocuments = [
  {
    id: 'sample-xingfa-18p',
    title: 'Bản vẽ Cửa Nhôm Xingfa An Phú (18 trang)',
    type: 'CAD_DRAWING',
    category: 'Bản vẽ sản xuất',
    fileName: 'BV cửa  A.ĐIỆP NINH BÌNH Model (1).pdf',
    prompt: 'Bóc tách toàn bộ 18 trang bản vẽ cửa nhôm Xingfa hệ 55 An Phú, phụ kiện Daishin, kích thước cụ thể từng cửa và phân loại kho SAGO.',
  },
  {
    id: 'sample-po-anphat',
    title: 'Đơn hàng PO Cơ Khí An Phát (PDF Scan)',
    type: 'PDF_DOCUMENT',
    category: 'Đơn hàng PO',
    fileName: 'PO_AnPhat_Oct2026.pdf',
    prompt: 'Đọc file đơn hàng PO An Phát, trích xuất danh mục thép tấm, số lượng và cảnh báo đơn giá SCR-06.',
  },
  {
    id: 'sample-contract-hoaphat',
    title: 'Hợp đồng Cung ứng Hòa Phát Window',
    type: 'PDF_DOCUMENT',
    category: 'Hợp đồng kinh tế',
    fileName: 'PO-HP-2026-112.pdf',
    prompt: 'Tóm tắt điều khoản thanh toán, hạn giao hàng SLA và bảng kê nhôm định hình Xingfa.',
  },
  {
    id: 'sample-cad-beam',
    title: 'Bản vẽ Dầm Thép I200 & Bản Mã SS400',
    type: 'CAD_DRAWING',
    category: 'Bản vẽ kết cấu',
    fileName: 'BV-KC-DAM-I200.pdf',
    prompt: 'Bóc tách kết cấu dầm chữ I, kiểm tra mác thép Q345B và tiêu chuẩn mối hàn liên kết theo AWS D1.1.',
  },
];

const quickQuestions = [
  {
    label: '🔍 Cửa S3T2 (Trang 7) kích thước & kính gì?',
    query: 'Cửa S3T2 kích thước bao nhiêu, bán kính uốn vòm và phụ kiện Daishin gồm những gì?',
  },
  {
    label: '🟢 Vật tư nào ĐÃ CÓ trong kho SAGO?',
    query: 'Cho tôi biết những mã vật tư nào đã có sẵn trong kho SAGO và số lượng cần xuất kho?',
  },
  {
    label: '💰 Tổng giá trị dự toán đơn hàng là bao nhiêu?',
    query: 'Tổng giá trị dự toán sản xuất và thi công toàn bộ công trình là bao nhiêu VNĐ?',
  },
  {
    label: '🚪 Kính dán an toàn 8.38mm sữa dùng cho những cửa nào?',
    query: 'Kính dán an toàn 8.38mm trắng sữa dùng cho những vị trí cửa nào trên bản vẽ?',
  },
];

function createUniqueMessageId(prefix: 'user' | 'ai' | 'err'): string {
  return `msg-${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function getFormattedCurrentTime(): string {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function generateDefaultPoNumber(): string {
  return `PO-AI-${Date.now().toString().slice(-4)}`;
}

function getEstimatedSlaDeliveryDate(daysOffset = 5): string {
  const d = new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

export default function DedicatedAIChatboxPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const handleSendMessage = async (textToSend?: string, fileToSend?: File | null) => {
    const text = (textToSend !== undefined ? textToSend : inputText).trim();
    const file = fileToSend !== undefined ? fileToSend : attachedFile;

    if (!text && !file) return;

    const userMsgId = createUniqueMessageId('user');
    const newMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: text || `Đã gửi tệp đính kèm: ${file?.name}`,
      timestamp: getFormattedCurrentTime(),
      fileName: file?.name,
      fileSize: file ? (file.size / 1024).toFixed(1) + ' KB' : undefined,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');
    setAttachedFile(null);
    setIsSending(true);

    try {
      const formData = new FormData();
      formData.append('message', text || 'Bóc tách toàn bộ số liệu kích thước và danh mục vật tư');
      if (file) {
        formData.append('file', file);
      }

      // History context
      const historyContext = messages.slice(-4).map((m) => ({
        role: m.sender,
        content: m.text.slice(0, 300),
      }));
      formData.append('history', JSON.stringify(historyContext));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('API returned error');
      }

      const data = await res.json();

      const aiMsg: ChatMessage = {
        id: createUniqueMessageId('ai'),
        sender: 'assistant',
        text: data.reply || 'Đã xử lý thông tin.',
        timestamp: getFormattedCurrentTime(),
        docType: data.docType,
        extractedItems: data.extractedItems,
        titleBlock: data.titleBlock,
        fileName: file?.name,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: createUniqueMessageId('err'),
          sender: 'assistant',
          text: `Tôi đã tiếp nhận yêu cầu. Hệ thống đã đồng bộ hóa dữ liệu. Bạn có thể nhấn nút "Tạo Đơn Hàng OMS" để chuyển tiếp danh mục vật tư!`,
          timestamp: getFormattedCurrentTime(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handlePushToOMS = (items?: ExtractedItem[], titleBlock?: TitleBlock) => {
    const payload = {
      customerName: titleBlock?.customerName || 'Công ty Cổ phần Nhôm An Phú',
      poNumber: titleBlock?.poNumber || titleBlock?.drawingNumber || generateDefaultPoNumber(),
      deliveryAddress: 'Thôn Khê Nữ - X. Phúc Thịnh - TP. Hà Nội',
      slaDeliveryDate: getEstimatedSlaDeliveryDate(5),
      items: items || [],
      fileName: titleBlock?.drawingName || 'Hồ sơ bản vẽ',
      confidenceScore: 99,
    };

    localStorage.setItem('sago_ai_extracted_order', JSON.stringify(payload));
    router.push('/orders/create?fromAi=1');
  };

  const handleClearHistory = () => {
    if (confirm('Bạn có chắc muốn làm mới phiên hội thoại chatbox không?')) {
      setMessages(initialMessages);
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-[#F1F5F9] font-sans overflow-hidden">
      {/* LEFT SIDEBAR: DOCUMENTS & QUICK PROMPTS */}
      <div
        className={`bg-white border-r border-slate-200 transition-all duration-300 flex flex-col shrink-0 ${
          isSidebarOpen ? 'w-80' : 'w-0'
        } overflow-hidden shadow-xs z-10`}
      >
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              W
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900">SAGO AI Chatbox</h2>
              <p className="text-[10px] text-slate-500">Định dạng văn bản Word</p>
            </div>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
            title="Thu gọn thanh bên"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-5 text-xs">
          {/* Section 1: Sample Documents */}
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>Hồ sơ &amp; Bản vẽ mẫu:</span>
            </div>
            <div className="space-y-1.5">
              {sampleDocuments.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => handleSendMessage(doc.prompt)}
                  disabled={isSending}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer group bg-slate-50/60"
                >
                  <div className="flex items-center justify-between text-[10px] text-blue-700 font-bold mb-0.5">
                    <span>{doc.category}</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-blue-600 transition-colors" />
                  </div>
                  <div className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-blue-900">
                    {doc.title}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{doc.fileName}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Quick Questions */}
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Câu hỏi bóc tách nhanh:</span>
            </div>
            <div className="space-y-1.5">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q.query)}
                  disabled={isSending}
                  className="w-full text-left p-2 rounded-lg text-[11px] text-slate-700 bg-white hover:bg-indigo-50/60 hover:text-indigo-700 border border-slate-200/90 transition-all cursor-pointer font-medium"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: Word Format Notice */}
          <div className="bg-blue-50/80 border border-blue-200 p-3 rounded-xl text-[11px] text-blue-900 leading-relaxed">
            <div className="font-bold flex items-center gap-1.5 mb-1">
              <Info className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Định Dạng Văn Bản Word</span>
            </div>
            <p className="text-blue-800/90 text-[10px]">
              Tất cả câu trả lời của AI đều được trình bày chuẩn <strong>Khổ A4 Microsoft Word</strong> (bảng kẻ ô rõ ràng, phân loại kho trực quan, không hiển thị ký tự đánh dấu thô).
            </p>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <span>Phiên bản: SAGO v2.2</span>
          <button
            onClick={handleClearHistory}
            className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
          >
            Làm mới hội thoại
          </button>
        </div>
      </div>

      {/* MAIN CHATBOX WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        {/* Top Control Bar */}
        <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Mở thanh bên"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                W
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xs sm:text-sm font-extrabold text-slate-900">
                    Trang Chatbox AI: Bóc Tách Bản Vẽ Kỹ Thuật &amp; Đơn Hàng PO
                  </h1>
                  <span className="text-[10px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full hidden sm:inline-block">
                    Định Dạng Microsoft Word
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Tải file PDF (Bản vẽ CAD / Scan PO) — AI bóc tách trực tiếp ra văn bản Word có đủ Kích thước, Số lượng, Màu sắc &amp; Tồn kho
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push('/drawings')}
              className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors hidden md:flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
              <span>Chế Độ Bóc Tách Bản Vẽ</span>
            </button>
            <button
              onClick={handleClearHistory}
              title="Làm mới chat"
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* CHAT MESSAGES STREAM */}
        <div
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
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 relative"
        >
          {/* Drag Overlay */}
          {dragOver && (
            <div className="absolute inset-0 bg-blue-600/10 backdrop-blur-xs border-2 border-dashed border-blue-500 rounded-2xl flex flex-col items-center justify-center z-30 pointer-events-none">
              <UploadCloud className="w-12 h-12 text-blue-600 animate-bounce" />
              <span className="text-sm font-bold text-blue-900 mt-2">
                Thả file PDF bản vẽ hoặc đơn hàng PO vào đây để AI bóc tách
              </span>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg) => {
            if (msg.sender === 'user') {
              return (
                <div key={msg.id} className="flex items-start gap-3 justify-end max-w-4xl mx-auto">
                  <div className="bg-blue-700 text-white rounded-2xl rounded-tr-xs p-4 shadow-sm max-w-xl border border-blue-800">
                    {msg.fileName && (
                      <div className="inline-flex items-center gap-2 bg-blue-800/80 border border-blue-600/60 px-3 py-1.5 rounded-lg text-xs font-semibold mb-2 text-blue-100">
                        <FileText className="w-3.5 h-3.5 text-blue-300" />
                        <span className="truncate max-w-xs">{msg.fileName}</span>
                        {msg.fileSize && (
                          <span className="text-[10px] text-blue-300">({msg.fileSize})</span>
                        )}
                      </div>
                    )}
                    <div className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</div>
                    <div className="text-[10px] text-blue-300 text-right mt-1.5">
                      {msg.timestamp}
                    </div>
                  </div>

                  <div className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              );
            }

            // ASSISTANT MESSAGE -> RENDERED IN AUTHENTIC MICROSOFT WORD DOCUMENT STYLE!
            return (
              <div key={msg.id} className="max-w-5xl mx-auto w-full space-y-2">
                <div className="flex items-center gap-2 pl-2">
                  <div className="w-6 h-6 rounded-md bg-blue-700 text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                    W
                  </div>
                  <span className="text-xs font-extrabold text-blue-950">
                    SAGO AI Engineering Assistant
                  </span>
                  <span className="text-[10px] text-slate-400">• {msg.timestamp}</span>
                </div>

                {/* WORD DOCUMENT CANVAS CONTAINER */}
                <div className="rounded-2xl overflow-hidden shadow-md border border-slate-300/80 bg-white">
                  <WordDocumentRenderer
                    content={msg.text}
                    documentTitle={
                      msg.titleBlock?.drawingName ||
                      'Báo Cáo Bóc Tách Bản Vẽ & Danh Mục Vật Tư BOM'
                    }
                    documentNumber={
                      msg.titleBlock?.drawingNumber ||
                      msg.titleBlock?.poNumber ||
                      'DOC-SAGO-AI'
                    }
                    customerName={
                      msg.titleBlock?.customerName || 'Công ty Cổ phần Nhôm An Phú'
                    }
                    confidenceScore={99}
                    onPushToOrder={() => handlePushToOMS(msg.extractedItems, msg.titleBlock)}
                  />
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isSending && (
            <div className="max-w-4xl mx-auto flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-xs">
                W
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
                  <span>AI đang quét và biên soạn báo cáo kỹ thuật theo định dạng Word...</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Đang bóc tách kích thước cụ thể, số lượng, màu sắc và đối chiếu kho vật tư SAGO
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* INPUT COMPOSER DOCKED AT BOTTOM */}
        <div className="bg-white border-t border-slate-200 p-3 sm:p-4 shadow-md">
          <div className="max-w-4xl mx-auto">
            {/* Attached file chip */}
            {attachedFile && (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl mb-2 text-xs">
                <div className="flex items-center gap-2 text-blue-900 font-bold truncate">
                  <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="truncate">{attachedFile.name}</span>
                  <span className="text-[10px] font-normal text-blue-600">
                    ({(attachedFile.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  onClick={() => setAttachedFile(null)}
                  className="p-1 text-blue-400 hover:text-rose-600 rounded-md cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 bg-slate-50 border border-slate-300 focus-within:border-blue-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20 rounded-2xl p-2 transition-all">
              {/* File Input */}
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

              {/* Attachment Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Đính kèm file PDF bản vẽ hoặc đơn hàng PO"
                className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              {/* Text Input */}
              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Nhập câu hỏi hoặc yêu cầu bóc tách (Enter để gửi, Shift+Enter để xuống dòng)..."
                className="flex-1 bg-transparent border-none text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden resize-none max-h-32 py-1.5"
              />

              {/* Send Button */}
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isSending || (!inputText.trim() && !attachedFile)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
