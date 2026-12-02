"use client";

import React from "react";

interface HscBrandProps {
  logoDataUrl?: string;
  companyName?: string;
  editionYear?: string;
  compact?: boolean;
}

export function HscBrand({
  logoDataUrl,
  companyName = "HSC",
  editionYear = "2026",
  compact = false,
}: HscBrandProps) {
  const logoSrc = logoDataUrl?.trim() || "/logo-hsc.png";

  return (
    <div className="inline-flex items-center gap-4 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt={`Logo ${companyName}`}
        className={
          compact
            ? "h-8 sm:h-9 w-auto max-w-[140px] object-contain"
            : "h-11 sm:h-13 w-auto max-w-[180px] object-contain"
        }
      />

      <div className="h-8 w-px bg-gradient-to-b from-transparent via-[#D4AF37]/50 to-transparent" />

      <div className="flex flex-col text-left">
        <span
          className={`font-heading font-bold uppercase tracking-[0.18em] gold-gradient-text ${
            compact ? "text-[11px]" : "text-xs sm:text-sm"
          }`}
        >
          Melhores do Ano
        </span>
        <span
          className={`text-slate-400 font-medium ${
            compact ? "text-[11px]" : "text-xs"
          }`}
        >
          Edição {editionYear}
        </span>
      </div>
    </div>
  );
}
