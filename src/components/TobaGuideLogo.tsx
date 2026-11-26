import React from 'react';

export const TOBAGUIDE_LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-11-12_at_14.07.09_12312d4b.jpeg';

export function TobaGuideLogo({
  className = 'h-12 w-auto',
}: {
  className?: string;
}) {
  return (
    <img
      src={TOBAGUIDE_LOGO_SRC}
      alt="TobaGuide — Satu Langkah, Beribu Keajaiban Toba"
      className={`${className} object-contain mix-blend-multiply select-none shrink-0`}
    />
  );
}
