import React from 'react';
import { BadgeCheck } from 'lucide-react';

const PALETTES = [
  'from-[#153B46] to-[#2F7774]',
  'from-[#245F5C] to-[#315B48]',
  'from-[#153B46] to-[#B99A62]',
  'from-[#315B48] to-[#2F7774]',
  'from-[#1D5451] to-[#B99A62]',
  'from-[#202A2C] to-[#2F7774]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function GuideAvatar({
  name,
  verified = false,
  size = 'md',
}: {
  name: string;
  verified?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const gradient = PALETTES[hash % PALETTES.length];
  const sizeClass =
    size === 'lg'
      ? 'w-20 h-20 text-xl'
      : size === 'sm'
      ? 'w-10 h-10 text-xs'
      : 'w-14 h-14 text-base';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} text-white font-semibold flex items-center justify-center ring-2 ring-[#F6F3EC] shadow-sm select-none`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
      {verified && (
        <span
          title="Pemandu Terverifikasi"
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-sm"
        >
          <BadgeCheck className="w-4 h-4 text-[#2F7774]" />
        </span>
      )}
    </div>
  );
}
