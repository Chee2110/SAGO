"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function PageTransition3D({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const startTimer = setTimeout(() => {
      setIsTransitioning(true);
    }, 0);
    const endTimer = setTimeout(() => {
      setIsTransitioning(false);
    }, 420);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, [pathname]);

  return (
    <div className="relative w-full">
      {/* Top 3D Cobalt Blue & Sky Cyan Shimmer Progress Indicator on Route Change */}
      <div
        className={`pointer-events-none fixed top-0 left-0 right-0 z-[120] h-[3px] transition-opacity duration-300 ${
          isTransitioning ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="h-full w-full bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#4F46E5] shadow-[0_0_14px_rgba(37,99,235,0.75)] animate-gold-progress" />
      </div>

      {/* Animated Page Container (removes transform class after transition so fixed modals bind to viewport) */}
      <div
        key={pathname}
        className={`w-full ${isTransitioning ? "sago-page-transition-3d" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}
