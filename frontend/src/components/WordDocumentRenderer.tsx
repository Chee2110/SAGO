'use client';

import React, { useState } from 'react';
import {
  Printer,
  Copy,
  Check,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

interface WordDocumentRendererProps {
  content: string;
  documentTitle?: string;
  documentNumber?: string;
  engineName?: string;
  confidenceScore?: number;
  customerName?: string;
  onPushToOrder?: () => void;
}

interface TableBlock {
  type: 'table';
  headers: string[];
  alignments: ('left' | 'center' | 'right')[];
  rows: string[][];
}

interface ListBlock {
  type: 'list';
  items: { indent: number; text: string }[];
}

interface SimpleBlock {
  type: 'h1' | 'h2' | 'h3' | 'h4' | 'callout' | 'p';
  text: string;
}

type Block = TableBlock | ListBlock | SimpleBlock;

/**
 * Checks if a line is a markdown table separator (e.g. |:---|:---:|---:|)
 */
function isTableSeparator(line: string): boolean {
  return /^\|(\s*:?-+:?\s*\|)+$/.test(line.trim());
}

/**
 * Splits a markdown table row into trimmed cell strings
 */
function splitTableRow(row: string): string[] {
  const trimmed = row.trim();
  const rawCells = trimmed.split('|');
  // First and last are empty due to leading and trailing pipes
  const cells = rawCells.slice(1, rawCells.length - 1);
  return cells.map((c) => c.trim());
}

/**
 * Parses markdown table alignment definitions
 */
function parseAlignments(sepLine: string): ('left' | 'center' | 'right')[] {
  const cells = splitTableRow(sepLine);
  return cells.map((cell) => {
    const hasLeft = cell.startsWith(':');
    const hasRight = cell.endsWith(':');
    if (hasLeft && hasRight) return 'center';
    if (hasRight) return 'right';
    return 'left';
  });
}

/**
 * Parses full raw markdown into structured Word document blocks
 */
function parseMarkdownToBlocks(markdown: string): Block[] {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Skip empty lines or markdown horizontal rules (---, ***, ___)
    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) {
      i++;
      continue;
    }

    // 1. Table Detection
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const headers = splitTableRow(tableLines[0]);
        let alignments: ('left' | 'center' | 'right')[] = [];
        let dataStartIndex = 1;

        if (isTableSeparator(tableLines[1])) {
          alignments = parseAlignments(tableLines[1]);
          dataStartIndex = 2;
        } else {
          alignments = headers.map(() => 'left');
        }

        const rows: string[][] = [];
        for (let d = dataStartIndex; d < tableLines.length; d++) {
          rows.push(splitTableRow(tableLines[d]));
        }

        blocks.push({
          type: 'table',
          headers,
          alignments,
          rows,
        });
        continue;
      }
    }

    // 2. Headings
    if (trimmed.startsWith('#### ')) {
      blocks.push({ type: 'h4', text: trimmed.replace(/^####\s+/, '') });
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.replace(/^###\s+/, '') });
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.replace(/^##\s+/, '') });
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', text: trimmed.replace(/^#\s+/, '') });
      i++;
      continue;
    }

    // 3. Callout / Action Recommendation
    if (
      trimmed.startsWith('👉') ||
      trimmed.startsWith('💡') ||
      trimmed.startsWith('⚠️') ||
      trimmed.startsWith('> ')
    ) {
      blocks.push({ type: 'callout', text: trimmed.replace(/^>\s*/, '') });
      i++;
      continue;
    }

    // 4. Bullet & Numbered lists
    if (/^\s*([-*•]|\d+\.)\s+/.test(rawLine)) {
      const items: { indent: number; text: string }[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+\.)\s+/.test(lines[i])) {
        const itemLine = lines[i];
        const leadingSpaces = itemLine.match(/^(\s*)/)?.[1].length || 0;
        const text = itemLine.replace(/^\s*([-*•]|\d+\.)\s+/, '').trim();
        items.push({ indent: leadingSpaces, text });
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // 5. Paragraph
    const pLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^[-*_]{3,}$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('👉') &&
      !lines[i].trim().startsWith('💡') &&
      !lines[i].trim().startsWith('⚠️') &&
      !lines[i].trim().startsWith('> ') &&
      !/^\s*([-*•]|\d+\.)\s+/.test(lines[i])
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'p', text: pLines.join(' ') });
  }

  return blocks;
}

/**
 * Formats inline text: **bold**, `code/sku`, 🟢 kho SAGO, 🟣 thị trường
 */
function renderInlineFormatted(text: string): React.ReactNode {
  const cleanedInput = text
    .replace(/\s*\|\s*/g, ' • ')
    .replace(/\/\/+/g, ' - ')
    .replace(/\?\./g, '');
  // Regex to match `code`, **bold**, or *italic*
  const tokens = cleanedInput.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return tokens.map((token, index) => {
    if (!token) return null;

    // Inline Code / SKU
    if (token.startsWith('`') && token.endsWith('`') && token.length > 1) {
      const codeText = token.slice(1, -1);
      return (
        <code
          key={index}
          className="font-mono text-[11px] sm:text-xs font-bold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-1.5 py-0.5 rounded mx-0.5 shadow-2xs inline-block"
        >
          {codeText}
        </code>
      );
    }

    // Bold text
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      const boldText = token.slice(2, -2);

      // Status pill: SAGO Warehouse
      if (boldText.includes('Đã có trong kho SAGO')) {
        return (
          <span
            key={index}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs mx-1"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Đã có trong kho SAGO
          </span>
        );
      }

      // Status pill: Market Standard
      if (boldText.includes('Mã thị trường hiện nay')) {
        return (
          <span
            key={index}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-300 shadow-2xs mx-1"
          >
            <span className="w-2 h-2 rounded-full bg-purple-500" />
            Mã thị trường hiện nay
          </span>
        );
      }

      return (
        <strong key={index} className="font-bold text-slate-900">
          {renderInlineFormatted(boldText)}
        </strong>
      );
    }

    // Italic text
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={index} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>
      );
    }

    // Check for raw emoji status tokens in plain string
    if (token.includes('🟢') || token.includes('🟣')) {
      const parts = token.split(/(🟢|🟣)/g);
      return (
        <React.Fragment key={index}>
          {parts.map((p, pIdx) => {
            if (p === '🟢') {
              return (
                <span
                  key={pIdx}
                  className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1 align-middle shadow-2xs"
                  title="Có sẵn trong kho SAGO"
                />
              );
            }
            if (p === '🟣') {
              return (
                <span
                  key={pIdx}
                  className="inline-block w-2.5 h-2.5 rounded-full bg-purple-500 mr-1 align-middle shadow-2xs"
                  title="Mã thương mại thị trường"
                />
              );
            }
            return p;
          })}
        </React.Fragment>
      );
    }

    return token;
  });
}

export default function WordDocumentRenderer({
  content,
  documentTitle = 'Báo Cáo Kỹ Thuật & Dự Toán Bóc Tách Vật Tư',
  documentNumber = 'DOC-SAGO-2026',
  engineName = 'Gemini 1.5 Flash Hybrid',
  confidenceScore = 98,
  customerName = 'Dự Án SAGO Ecosystem',
  onPushToOrder,
}: WordDocumentRendererProps) {
  const [copied, setCopied] = useState(false);
  const [fontSizeMode, setFontSizeMode] = useState<'normal' | 'large'>('normal');

  const blocks = parseMarkdownToBlocks(content);

  const handleCopyText = () => {
    // Clean markdown symbols for pure clipboard copy
    const cleanText = content
      .replace(/###/g, '')
      .replace(/####/g, '')
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .trim();

    navigator.clipboard.writeText(cleanText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full space-y-3 font-sans">
      {/* WORD DOCUMENT TOP CONTROL RIBBON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-100/90 border border-slate-200/90 px-3.5 py-2 rounded-xl text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-700 text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
            W
          </div>
          <span className="font-bold text-slate-800">
            Chế độ trình bày: Văn bản Word (Khổ A4 Báo Cáo Kỹ Thuật)
          </span>
          <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold hidden md:inline-block">
            Trang 1 / 1
          </span>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          {/* Font Size Toggle */}
          <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white text-[11px]">
            <button
              onClick={() => setFontSizeMode('normal')}
              className={`px-2 py-1 font-semibold transition-colors ${
                fontSizeMode === 'normal'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Cỡ chữ tiêu chuẩn"
            >
              A
            </button>
            <button
              onClick={() => setFontSizeMode('large')}
              className={`px-2 py-1 font-bold text-xs transition-colors ${
                fontSizeMode === 'large'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Cỡ chữ lớn"
            >
              A+
            </button>
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopyText}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-semibold flex items-center gap-1 transition-all shadow-2xs cursor-pointer active:scale-95"
            title="Sao chép toàn bộ văn bản để dán vào Word"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-bold">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Sao chép văn bản</span>
              </>
            )}
          </button>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg font-semibold flex items-center gap-1 transition-all shadow-2xs cursor-pointer active:scale-95"
            title="In hoặc xuất PDF theo định dạng Word"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">In văn bản</span>
          </button>
        </div>
      </div>

      {/* A4 WORD DOCUMENT PAPER CANVAS */}
      <div className="bg-slate-200/60 p-2 sm:p-5 rounded-2xl border border-slate-300/80 shadow-inner">
        <div
          className={`bg-white max-w-5xl mx-auto rounded-xl shadow-lg border border-slate-300/90 transition-all ${
            fontSizeMode === 'large' ? 'text-sm' : 'text-[13px]'
          } text-slate-800 p-5 sm:p-10 leading-relaxed`}
        >
          {/* WORD DOCUMENT OFFICIAL HEADER */}
          <div className="border-b-2 border-slate-800 pb-3 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-extrabold text-blue-900 tracking-wider uppercase text-[11px] sm:text-xs">
                  CÔNG TY CỔ PHẦN THÉP SAGO • PHÒNG KỸ THUẬT &amp; BÓC TÁCH BOM
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {documentTitle} • Hệ Thống Bóc Tách Bản Vẽ Tự Động SAGO
                </div>
              </div>

              <div className="text-left sm:text-right font-mono text-[10px] text-slate-600">
                <div>
                  Số văn bản: <strong>{documentNumber}</strong>
                </div>
                <div>
                  Ngày lập: <strong>23/10/2026</strong>
                </div>
              </div>
            </div>

            {/* Decorative Double Rule in Official Word Formats */}
            <div className="mt-2.5 pt-0.5 border-t border-slate-300" />
          </div>

          {/* DOCUMENT BODY CONTENT */}
          <div className="space-y-4">
            {blocks.map((block, bIdx) => {
              // 1. Heading 1
              if (block.type === 'h1') {
                return (
                  <h1
                    key={bIdx}
                    className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight pb-2 border-b-2 border-indigo-600 mt-5 mb-3"
                  >
                    {renderInlineFormatted(block.text)}
                  </h1>
                );
              }

              // 2. Heading 2
              if (block.type === 'h2') {
                return (
                  <h2
                    key={bIdx}
                    className="text-base sm:text-lg font-bold text-slate-900 tracking-tight pb-1.5 border-b border-slate-200 mt-4 mb-2"
                  >
                    {renderInlineFormatted(block.text)}
                  </h2>
                );
              }

              // 3. Heading 3 (Word Styled Section Header with Indigo accent)
              if (block.type === 'h3') {
                return (
                  <div
                    key={bIdx}
                    className="bg-indigo-50/80 border-l-4 border-indigo-600 px-3.5 py-2 rounded-r-lg my-4 flex items-center justify-between flex-wrap gap-2"
                  >
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>{renderInlineFormatted(block.text)}</span>
                    </h3>
                    <span className="text-[10px] font-bold text-indigo-700 bg-white border border-indigo-200 px-2 py-0.5 rounded-full font-mono">
                      Mục I • Bóc tách tự động
                    </span>
                  </div>
                );
              }

              // 4. Heading 4 (Subtopic Header)
              if (block.type === 'h4') {
                return (
                  <h4
                    key={bIdx}
                    className="font-bold text-slate-900 text-xs sm:text-sm mt-4 mb-2 flex items-center gap-1.5 text-indigo-950"
                  >
                    <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    <span>{renderInlineFormatted(block.text)}</span>
                  </h4>
                );
              }

              // 5. Word Styled Structured Table
              if (block.type === 'table') {
                return (
                  <div
                    key={bIdx}
                    className="my-5 overflow-hidden rounded-xl border border-slate-300 shadow-xs bg-white"
                  >
                    <div className="overflow-x-auto">
                      <table data-no-enhance="true" className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100/90 text-slate-800 font-bold border-b-2 border-slate-300">
                            {block.headers.map((h, hIdx) => {
                              const align = block.alignments[hIdx] || 'left';
                              return (
                                <th
                                  key={hIdx}
                                  className={`py-3 px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-700 border-r last:border-r-0 border-slate-200 ${
                                    align === 'center'
                                      ? 'text-center'
                                      : align === 'right'
                                      ? 'text-right'
                                      : 'text-left'
                                  }`}
                                >
                                  {renderInlineFormatted(h)}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-slate-700">
                          {block.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={`transition-colors hover:bg-indigo-50/40 ${
                                rIdx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'
                              }`}
                            >
                              {row.map((cell, cIdx) => {
                                const align = block.alignments[cIdx] || 'left';
                                return (
                                  <td
                                    key={cIdx}
                                    className={`py-2.5 px-3 border-r last:border-r-0 border-slate-200/80 align-middle ${
                                      align === 'center'
                                        ? 'text-center'
                                        : align === 'right'
                                        ? 'text-right'
                                        : 'text-left'
                                    }`}
                                  >
                                    {renderInlineFormatted(cell)}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="bg-slate-50 px-3 py-1.5 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between">
                      <span>Bảng kê chi tiết đã chuẩn hóa theo quy cách sản xuất &amp; bóc tách BOM</span>
                      <span className="font-semibold text-slate-700 font-mono">
                        {block.rows.length} dòng vật tư
                      </span>
                    </div>
                  </div>
                );
              }

              // 6. Bullet lists
              if (block.type === 'list') {
                return (
                  <ul key={bIdx} className="space-y-1.5 my-2.5 pl-1">
                    {block.items.map((item, itemIdx) => {
                      const isNested = item.indent > 0;
                      return (
                        <li
                          key={itemIdx}
                          className={`flex items-start gap-2 text-slate-700 leading-relaxed ${
                            isNested ? 'ml-6 text-slate-600' : ''
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-2 shrink-0" />
                          <div className="flex-1">{renderInlineFormatted(item.text)}</div>
                        </li>
                      );
                    })}
                  </ul>
                );
              }

              // 7. Callout / Action Recommendation
              if (block.type === 'callout') {
                return (
                  <div
                    key={bIdx}
                    className="my-4 p-4 bg-gradient-to-r from-amber-50/90 to-indigo-50/70 border-l-4 border-indigo-600 rounded-r-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="text-slate-800 font-medium leading-relaxed flex items-start gap-2.5">
                      <span className="text-lg leading-none shrink-0">👉</span>
                      <div>{renderInlineFormatted(block.text.replace(/^[👉💡⚠️]\s*/, ''))}</div>
                    </div>

                    {onPushToOrder && (
                      <button
                        onClick={onPushToOrder}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all shadow-xs shrink-0 cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Đẩy Vào Tạo Đơn Hàng</span>
                      </button>
                    )}
                  </div>
                );
              }

              // 8. Regular paragraph
              return (
                <p key={bIdx} className="text-slate-700 leading-relaxed my-2">
                  {renderInlineFormatted(block.text)}
                </p>
              );
            })}
          </div>

          {/* WORD DOCUMENT FOOTER SIGNATURE & VERIFICATION */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>
                Chứng chỉ xác thực AI: <strong>{engineName}</strong> (Độ tin cậy: {confidenceScore}%)
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span>Đối tác: <strong>{customerName}</strong></span>
              <span>•</span>
              <span className="font-mono text-slate-400">Trang 1 / 1</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
