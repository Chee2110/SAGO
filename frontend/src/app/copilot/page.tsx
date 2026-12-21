'use client';

import DedicatedAIChatboxPage from '@/app/chat/page';

/**
 * Trang /copilot ("Trợ lý hỏi đáp") dùng chung bộ máy AI thực thụ của /chat:
 * - Ollama qwen2.5:7b hỏi đáp tự nhiên + nhớ ngữ cảnh nhiều lượt
 * - 7 công cụ tự động tra cứu PostgreSQL thật & BOSOL Catalogue
 * - Stream chữ thời gian thực (SSE) + nút Dừng
 * - Lịch sử trò chuyện lưu riêng theo từng tài khoản trong PostgreSQL
 */
export default function OperationsCopilotPage() {
  return <DedicatedAIChatboxPage />;
}
