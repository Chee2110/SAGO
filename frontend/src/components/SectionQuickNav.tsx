'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface QuickNavItem {
  label: string;
  href: string;
}

export default function SectionQuickNav({
  title = 'Chuyển nhanh:',
  items,
}: {
  title?: string;
  items: QuickNavItem[];
}) {
  const pathname = usePathname();
  if (!items || items.length === 0) return null;

  return (
    <nav
      aria-label="Chuyển nhanh trong phân hệ"
      className="flex items-center gap-1.5 flex-wrap px-3 py-2 rounded-xl bg-white/90 border border-slate-200/90 shadow-2xs text-xs"
    >
      <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">
        {title}
      </span>
      {items.map((it) => {
        const active = pathname === it.href;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`px-2.5 py-1 rounded-lg font-semibold transition whitespace-nowrap ${
              active
                ? 'bg-[#2563EB] text-white shadow-2xs'
                : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-[#2563EB] border border-slate-200/80'
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
