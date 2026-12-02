import React from 'react';

export const TOBAGUIDE_LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-11-12_at_14.07.09_12312d4b.jpeg';

export function TobaGuideLogo({
  className = 'h-10 w-auto',
  variant = 'lockup',
  tone = 'dark',
}: {
  className?: string;
  variant?: 'lockup' | 'image';
  tone?: 'dark' | 'light';
}) {
  if (variant === 'image') {
    return (
      <img
        src={TOBAGUIDE_LOGO_SRC}
        alt="TobaGuide — Satu Langkah, Beribu Keajaiban Toba"
        className={`${className} object-contain select-none shrink-0 rounded-md`}
      />
    );
  }

  return (
    <span className="group/logo inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-full overflow-hidden border border-[#E2D9C8] bg-[#FCFBF8] shrink-0 transition-transform duration-200 group-hover/logo:scale-105">
        <img
          src={TOBAGUIDE_LOGO_SRC}
          alt="Logo TobaGuide"
          className="w-full h-full object-cover scale-125"
        />
      </span>
      <span
        className={`font-editorial text-xl font-bold tracking-tight transition-colors ${
          tone === 'light' ? 'text-[#F6F3EC]' : 'text-[#153B46]'
        }`}
      >
        TobaGuide
      </span>
    </span>
  );
}
