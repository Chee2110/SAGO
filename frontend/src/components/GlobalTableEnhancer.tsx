'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowDownAZ, ArrowUpZA, Check, Filter, RotateCcw, Search, X } from 'lucide-react';

interface ColumnFilterState {
  search: string;
  selectedValues: string[] | null; // null = tất cả
}

interface PopoverState {
  table: HTMLTableElement;
  tableKey: string;
  colIndex: number;
  headerLabel: string;
  rect: DOMRect;
  uniqueValues: Array<{ value: string; count: number }>;
  isNumeric: boolean;
  currentFilter: ColumnFilterState;
  currentSort: { colIndex: number; dir: 'asc' | 'desc' } | null;
}

const SKIP_FILTER_HEADER_RE = /^(ảnh|hình|hình ảnh|thao tác|hành động|stt|#)$/i;
const STORAGE_PREFIX = 'sago_tbl_widths_v1::';

function getTableKey(table: HTMLTableElement, pathname: string, idx: number): string {
  const ths = Array.from(table.querySelectorAll('thead tr:first-child th'));
  const sig = ths
    .map((th) => (th.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 18))
    .join('|');
  return `${pathname}::${idx}::${sig}`;
}

function getCleanCellText(td: Element | undefined): string {
  if (!td) return '';
  const clone = td.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('button, svg, input, select').forEach((el) => el.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}

function parseLooseNumber(s: string): number {
  const cleaned = s
    .replace(/[^\d.,-]/g, '')
    .replace(/\.(?=\d{3}(?:[.,]|$))/g, '')
    .replace(',', '.');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function loadWidths(key: string): Record<number, number> {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveWidths(key: string, widths: Record<number, number>) {
  try {
    if (Object.keys(widths).length === 0) {
      localStorage.removeItem(STORAGE_PREFIX + key);
    } else {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(widths));
    }
  } catch {
    // ignore quota errors
  }
}

function clearWidths(key: string) {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    // ignore
  }
}

export default function GlobalTableEnhancer() {
  const pathname = usePathname() || '/';
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const [draftSearch, setDraftSearch] = useState('');
  const [draftSelected, setDraftSelected] = useState<Set<string> | null>(null);

  const filtersRef = useRef<Map<string, Map<number, ColumnFilterState>>>(new Map());
  const sortsRef = useRef<Map<string, { colIndex: number; dir: 'asc' | 'desc' }>>(new Map());
  const tableKeyMapRef = useRef<WeakMap<HTMLTableElement, string>>(new WeakMap());
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Close popover on outside click / Escape
  useEffect(() => {
    if (!popover) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest?.('.sago-col-filter-btn')) return;
      setPopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopover(null);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [popover]);

  // Reset open popover on route change
  useEffect(() => {
    setPopover(null);
  }, [pathname]);

  useEffect(() => {
    const applyFilterAndSort = (table: HTMLTableElement, key: string) => {
      if (table.dataset.serverFilter === 'true') return;
      const tbody = table.querySelector('tbody');
      if (!tbody) return;
      const rows = Array.from(tbody.querySelectorAll(':scope > tr')) as HTMLTableRowElement[];
      const colFilters = filtersRef.current.get(key);

      // Apply filter visibility non-destructively
      rows.forEach((tr) => {
        if (!colFilters || colFilters.size === 0) {
          if (tr.dataset.sagoHidden === '1') {
            tr.style.display = '';
            delete tr.dataset.sagoHidden;
          }
          return;
        }
        // Skip single colspan placeholder rows
        if (tr.children.length === 1 && (tr.children[0] as HTMLTableCellElement).colSpan > 1) {
          return;
        }
        let visible = true;
        for (const [colIdx, flt] of colFilters.entries()) {
          const text = getCleanCellText(tr.children[colIdx]);
          if (flt.search && !text.toLowerCase().includes(flt.search.toLowerCase())) {
            visible = false;
            break;
          }
          if (flt.selectedValues !== null && !flt.selectedValues.includes(text)) {
            visible = false;
            break;
          }
        }
        if (visible) {
          if (tr.dataset.sagoHidden === '1') {
            tr.style.display = '';
            delete tr.dataset.sagoHidden;
          }
        } else {
          tr.style.display = 'none';
          tr.dataset.sagoHidden = '1';
        }
      });

      // Update funnel icon active states
      const ths = table.querySelectorAll('thead tr:first-child th');
      ths.forEach((th, idx) => {
        const btn = th.querySelector('.sago-col-filter-btn') as HTMLButtonElement | null;
        if (!btn) return;
        const active = !!colFilters?.has(idx);
        btn.classList.toggle('sago-col-filter-active', active);
      });
    };

    const enhanceAllTables = () => {
      const tables = Array.from(document.querySelectorAll('table'));
      tables.forEach((table, tIdx) => {
        if (table.dataset.noEnhance === 'true') return;
        // Skip tiny chat/word/document tables inside widgets
        if (table.closest('[data-no-enhance="true"], .sago-word-doc')) return;

        const headerRow = table.querySelector('thead tr:first-child');
        if (!headerRow) return;
        const ths = Array.from(headerRow.querySelectorAll(':scope > th')) as HTMLTableCellElement[];
        if (ths.length < 2) return;

        let key = tableKeyMapRef.current.get(table);
        if (!key) {
          key = getTableKey(table, pathname, tIdx);
          tableKeyMapRef.current.set(table, key);
        }

        const savedWidths = loadWidths(key);
        const hasSavedWidths = Object.keys(savedWidths).length > 0;
        if (hasSavedWidths) {
          table.style.tableLayout = 'fixed';
        }

        const isServerFilter = table.dataset.serverFilter === 'true';

        ths.forEach((th, colIdx) => {
          // Apply saved width if present
          if (savedWidths[colIdx]) {
            th.style.width = `${savedWidths[colIdx]}px`;
            th.style.minWidth = `${Math.min(50, savedWidths[colIdx])}px`;
          }

          if (th.dataset.sagoEnhanced === '1') return;
          th.dataset.sagoEnhanced = '1';
          th.classList.add('sago-enhanced-th');
          if (!isServerFilter) {
            th.classList.add('sago-has-filter-btn');
          }

          const rawLabel = (th.textContent || '').replace(/\s+/g, ' ').trim();
          const hasCheckboxOnly = !rawLabel && !!th.querySelector('input[type="checkbox"]');

          // 1) Add drag-to-resize handle on every th except last? Actually allow every th!
          const resizer = document.createElement('div');
          resizer.className = 'sago-col-resizer';
          resizer.title = 'Kéo để chỉnh độ rộng cột (nhấn đúp để đặt lại)';
          resizer.addEventListener('pointerdown', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const startX = ev.clientX;
            const startW = th.getBoundingClientRect().width;
            const tableKey = tableKeyMapRef.current.get(table) || key!;

            // Lock all column widths on first drag so resizing one column feels rock-solid
            table.style.tableLayout = 'fixed';
            const widths = loadWidths(tableKey);
            ths.forEach((cell, i) => {
              if (!cell.style.width) {
                const w = Math.round(cell.getBoundingClientRect().width);
                cell.style.width = `${w}px`;
              }
              if (!widths[i]) {
                widths[i] = Math.round(cell.getBoundingClientRect().width);
              }
            });

            resizer.classList.add('is-dragging');
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';

            const onMove = (moveEv: PointerEvent) => {
              const delta = moveEv.clientX - startX;
              const nextW = Math.max(44, Math.min(680, Math.round(startW + delta)));
              th.style.width = `${nextW}px`;
              widths[colIdx] = nextW;
            };
            const onUp = () => {
              resizer.classList.remove('is-dragging');
              document.body.style.cursor = '';
              document.body.style.userSelect = '';
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
              saveWidths(tableKey, widths);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
          });
          resizer.addEventListener('dblclick', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const tableKey = tableKeyMapRef.current.get(table) || key!;
            const widths = loadWidths(tableKey);
            delete widths[colIdx];
            th.style.width = '';
            saveWidths(tableKey, widths);
            if (Object.keys(widths).length === 0) {
              table.style.tableLayout = '';
            }
          });
          th.appendChild(resizer);

          // 2) Add compact filter button for client-side tables (skip image/action/empty headers)
          if (
            !isServerFilter &&
            !hasCheckboxOnly &&
            rawLabel.length > 0 &&
            !SKIP_FILTER_HEADER_RE.test(rawLabel)
          ) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sago-col-filter-btn';
            btn.title = `Lọc / sắp xếp cột "${rawLabel}"`;
            btn.innerHTML =
              '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>';
            btn.addEventListener('click', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              const tableKey = tableKeyMapRef.current.get(table) || key!;
              const tbody = table.querySelector('tbody');
              const rows = tbody ? Array.from(tbody.querySelectorAll(':scope > tr')) : [];
              const counts = new Map<string, number>();
              let numericHits = 0;
              let nonEmpty = 0;
              rows.forEach((tr) => {
                if (tr.children.length === 1 && (tr.children[0] as HTMLTableCellElement).colSpan > 1)
                  return;
                const val = getCleanCellText(tr.children[colIdx]);
                if (!val) return;
                nonEmpty++;
                if (!Number.isNaN(parseLooseNumber(val))) numericHits++;
                counts.set(val, (counts.get(val) || 0) + 1);
              });
              const uniqueValues = Array.from(counts.entries())
                .map(([value, count]) => ({ value, count }))
                .sort((a, b) => a.value.localeCompare(b.value, 'vi'));

              const currentFilter = filtersRef.current.get(tableKey)?.get(colIdx) || {
                search: '',
                selectedValues: null,
              };
              const currentSort = sortsRef.current.get(tableKey) || null;
              setDraftSearch(currentFilter.search || '');
              setDraftSelected(
                currentFilter.selectedValues ? new Set(currentFilter.selectedValues) : null,
              );
              setPopover({
                table,
                tableKey,
                colIndex: colIdx,
                headerLabel: rawLabel,
                rect: th.getBoundingClientRect(),
                uniqueValues,
                isNumeric: nonEmpty > 0 && numericHits / nonEmpty >= 0.7,
                currentFilter,
                currentSort,
              });
            });
            th.appendChild(btn);
          }
        });

        applyFilterAndSort(table, key);
      });
    };

    // Delay first DOM enhancement so React finishes hydrating all sibling SSR subtrees cleanly
    let observer: MutationObserver | null = null;
    const initTimer = window.setTimeout(() => {
      enhanceAllTables();
      observer = new MutationObserver(() => {
        window.clearTimeout((observer as any).__t);
        (observer as any).__t = window.setTimeout(enhanceAllTables, 150);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }, 350);

    return () => {
      window.clearTimeout(initTimer);
      if (observer) {
        window.clearTimeout((observer as any).__t);
        observer.disconnect();
      }
    };
  }, [pathname]);

  const applyPopoverFilter = () => {
    if (!popover) return;
    const { table, tableKey, colIndex } = popover;
    let map = filtersRef.current.get(tableKey);
    if (!map) {
      map = new Map();
      filtersRef.current.set(tableKey, map);
    }

    const searchTrim = draftSearch.trim();
    const selArr = draftSelected ? Array.from(draftSelected) : null;
    if (!searchTrim && selArr === null) {
      map.delete(colIndex);
    } else {
      map.set(colIndex, { search: searchTrim, selectedValues: selArr });
    }

    // Re-apply visibility
    const tbody = table.querySelector('tbody');
    if (tbody) {
      (Array.from(tbody.querySelectorAll(':scope > tr')) as HTMLTableRowElement[]).forEach((tr) => {
        if (tr.children.length === 1 && (tr.children[0] as HTMLTableCellElement).colSpan > 1) return;
        let visible = true;
        for (const [cIdx, flt] of map!.entries()) {
          const text = getCleanCellText(tr.children[cIdx]);
          if (flt.search && !text.toLowerCase().includes(flt.search.toLowerCase())) {
            visible = false;
            break;
          }
          if (flt.selectedValues !== null && !flt.selectedValues.includes(text)) {
            visible = false;
            break;
          }
        }
        if (visible) {
          tr.style.display = '';
          delete tr.dataset.sagoHidden;
        } else {
          tr.style.display = 'none';
          tr.dataset.sagoHidden = '1';
        }
      });
    }

    const th = table.querySelectorAll('thead tr:first-child th')[colIndex];
    const btn = th?.querySelector('.sago-col-filter-btn');
    if (btn) btn.classList.toggle('sago-col-filter-active', map.has(colIndex));
    setPopover(null);
  };

  const clearColumnFilter = () => {
    if (!popover) return;
    setDraftSearch('');
    setDraftSelected(null);
    const map = filtersRef.current.get(popover.tableKey);
    map?.delete(popover.colIndex);

    const tbody = popover.table.querySelector('tbody');
    if (tbody) {
      (Array.from(tbody.querySelectorAll(':scope > tr')) as HTMLTableRowElement[]).forEach((tr) => {
        if (tr.children.length === 1 && (tr.children[0] as HTMLTableCellElement).colSpan > 1) return;
        let visible = true;
        if (map) {
          for (const [cIdx, flt] of map.entries()) {
            const text = getCleanCellText(tr.children[cIdx]);
            if (flt.search && !text.toLowerCase().includes(flt.search.toLowerCase())) {
              visible = false;
              break;
            }
            if (flt.selectedValues !== null && !flt.selectedValues.includes(text)) {
              visible = false;
              break;
            }
          }
        }
        if (visible) {
          tr.style.display = '';
          delete tr.dataset.sagoHidden;
        } else {
          tr.style.display = 'none';
          tr.dataset.sagoHidden = '1';
        }
      });
    }
    const th = popover.table.querySelectorAll('thead tr:first-child th')[popover.colIndex];
    th?.querySelector('.sago-col-filter-btn')?.classList.remove('sago-col-filter-active');
    setPopover(null);
  };

  const sortColumn = (dir: 'asc' | 'desc') => {
    if (!popover) return;
    const { table, tableKey, colIndex, isNumeric } = popover;
    const tbody = table.querySelector('tbody');
    if (!tbody) return;
    const rows = Array.from(tbody.querySelectorAll(':scope > tr'));
    rows.sort((a, b) => {
      const ta = getCleanCellText(a.children[colIndex]);
      const tb = getCleanCellText(b.children[colIndex]);
      if (isNumeric) {
        const na = parseLooseNumber(ta);
        const nb = parseLooseNumber(tb);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) {
          return dir === 'asc' ? na - nb : nb - na;
        }
      }
      return dir === 'asc' ? ta.localeCompare(tb, 'vi') : tb.localeCompare(ta, 'vi');
    });
    rows.forEach((r) => tbody.appendChild(r));
    sortsRef.current.set(tableKey, { colIndex, dir });
    setPopover(null);
  };

  const resetTableWidths = () => {
    if (!popover) return;
    clearWidths(popover.tableKey);
    popover.table.style.tableLayout = '';
    popover.table.querySelectorAll('thead tr:first-child th').forEach((th) => {
      (th as HTMLTableCellElement).style.width = '';
      (th as HTMLTableCellElement).style.minWidth = '';
    });
    setPopover(null);
  };

  const visibleOptions = popover
    ? popover.uniqueValues.filter(
        (opt) =>
          !draftSearch.trim() ||
          opt.value.toLowerCase().includes(draftSearch.trim().toLowerCase()),
      )
    : [];

  const toggleValue = (val: string) => {
    if (!popover) return;
    const base =
      draftSelected !== null
        ? new Set(draftSelected)
        : new Set(popover.uniqueValues.map((u) => u.value));
    if (base.has(val)) base.delete(val);
    else base.add(val);
    setDraftSelected(base);
  };

  const popoverTop = popover
    ? Math.min(window.innerHeight - 360, Math.max(8, popover.rect.bottom + 6))
    : 0;
  const popoverLeft = popover
    ? Math.min(window.innerWidth - 270, Math.max(8, popover.rect.left))
    : 0;

  return (
    <>
      <style jsx global>{`
        table:not([data-no-enhance="true"]) thead th,
        table:not([data-no-enhance="true"]) thead tr:first-child th {
          text-align: center !important;
          vertical-align: middle !important;
        }
        th.sago-enhanced-th {
          position: relative;
        }
        th.sago-enhanced-th.sago-has-filter-btn {
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
        .sago-col-resizer {
          position: absolute;
          top: 0;
          right: -3px;
          width: 7px;
          height: 100%;
          cursor: col-resize;
          user-select: none;
          touch-action: none;
          z-index: 6;
        }
        th.sago-enhanced-th:last-child .sago-col-resizer {
          right: 0;
          width: 5px;
        }
        .sago-col-resizer::after {
          content: '';
          position: absolute;
          top: 20%;
          bottom: 20%;
          left: 3px;
          width: 2px;
          border-radius: 2px;
          background: transparent;
          transition: background 0.12s ease;
        }
        th.sago-enhanced-th:hover .sago-col-resizer::after,
        .sago-col-resizer.is-dragging::after {
          background: #0d9488;
        }
        .sago-col-filter-btn {
          position: absolute;
          top: 50%;
          right: 5px;
          transform: translateY(-50%);
          width: 16px;
          height: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          border: none;
          background: transparent;
          color: #94a3b8;
          cursor: pointer;
          opacity: 0.55;
          transition: all 0.12s ease;
          padding: 0;
          z-index: 5;
        }
        th.sago-enhanced-th:hover .sago-col-filter-btn,
        .sago-col-filter-btn:hover,
        .sago-col-filter-btn.sago-col-filter-active {
          opacity: 1;
          color: #0f766e;
          background: #ccfbf1;
        }
        .sago-col-filter-btn.sago-col-filter-active {
          background: #0d9488;
          color: #ffffff;
        }
      `}</style>

      {popover && (
        <div
          ref={popoverRef}
          style={{ top: popoverTop, left: popoverLeft }}
          className="fixed z-[9998] w-[260px] max-w-[calc(100vw-16px)] rounded-xl bg-white border border-slate-200 shadow-2xl p-2.5 text-xs text-slate-800 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-1.5 min-w-0 font-extrabold text-slate-900">
              <Filter className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="truncate">{popover.headerLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => setPopover(null)}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => sortColumn('asc')}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                popover.currentSort?.colIndex === popover.colIndex &&
                popover.currentSort?.dir === 'asc'
                  ? 'bg-teal-50 border-teal-400 text-teal-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ArrowDownAZ className="w-3.5 h-3.5" />
              <span>{popover.isNumeric ? 'Tăng dần' : 'A → Z'}</span>
            </button>
            <button
              type="button"
              onClick={() => sortColumn('desc')}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                popover.currentSort?.colIndex === popover.colIndex &&
                popover.currentSort?.dir === 'desc'
                  ? 'bg-teal-50 border-teal-400 text-teal-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ArrowUpZA className="w-3.5 h-3.5" />
              <span>{popover.isNumeric ? 'Giảm dần' : 'Z → A'}</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyPopoverFilter();
              }}
              placeholder="Tìm nhanh trong cột..."
              className="w-full h-7.5 pl-7 pr-2 rounded-lg border border-slate-200 text-[11.5px] outline-none focus:border-teal-500"
            />
          </div>

          {popover.uniqueValues.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 px-0.5">
                <button
                  type="button"
                  onClick={() => setDraftSelected(null)}
                  className="text-teal-700 hover:underline cursor-pointer"
                >
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setDraftSelected(new Set())}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto border border-slate-100 rounded-lg divide-y divide-slate-50">
                {visibleOptions.slice(0, 80).map((opt) => {
                  const checked = draftSelected === null || draftSelected.has(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleValue(opt.value)}
                      className="w-full px-2 py-1 text-left flex items-center gap-2 hover:bg-teal-50/60 cursor-pointer"
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span className="truncate flex-1 text-[11px]">{opt.value}</span>
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
            <button
              type="button"
              onClick={resetTableWidths}
              title="Đặt lại độ rộng các cột"
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10.5px] font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Cột</span>
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearColumnFilter}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                Xóa lọc
              </button>
              <button
                type="button"
                onClick={applyPopoverFilter}
                className="px-2.5 py-1 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[11px] font-bold text-white cursor-pointer"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
