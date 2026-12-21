'use client';

import React from 'react';

export default function UserGuidePage() {
  return (
    <div className="w-full h-full min-h-[calc(100dvh-1px)] bg-[#F3F6FB] overflow-hidden">
      <iframe
        src="/guide/huong-dan.html?embed=1"
        title="Hướng dẫn sử dụng hệ thống SAGO"
        className="w-full h-full min-h-[calc(100dvh-1px)] border-0 block"
      />
    </div>
  );
}
