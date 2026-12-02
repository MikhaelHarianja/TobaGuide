import React from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { BookingStatus, GuideVerificationStatus } from '../types';

export function StatusBadge({
  status,
}: {
  status: BookingStatus | GuideVerificationStatus;
}) {
  const styles: Record<string, { bg: string; icon: React.ReactNode }> = {
    'Menunggu Konfirmasi Guide': {
      bg: 'bg-[#FBF5E8] text-[#8A5612] border-[#EAD4A5]',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Menunggu Verifikasi': {
      bg: 'bg-[#FBF5E8] text-[#8A5612] border-[#EAD4A5]',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Diterima · Siap Dibayar': {
      bg: 'bg-[#EDF5F4] text-[#1D5451] border-[#BFDCD9]',
      icon: <CreditCard className="w-3.5 h-3.5 shrink-0" />,
    },
    'Menunggu Verifikasi Admin': {
      bg: 'bg-[#EEF2F7] text-[#1F4568] border-[#C5D4E5]',
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    'Tiket Aktif · Lunas': {
      bg: 'bg-[#EEF5F0] text-[#224D3A] border-[#C1D8C8]',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Selesai: {
      bg: 'bg-[#EEF5F0] text-[#224D3A] border-[#C1D8C8]',
      icon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    Terverifikasi: {
      bg: 'bg-[#EEF5F0] text-[#224D3A] border-[#C1D8C8]',
      icon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    'Perlu Revisi': {
      bg: 'bg-[#FDF4F3] text-[#8E2B24] border-[#EBC9C6]',
      icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    'Ditolak · Tidak Ditagih': {
      bg: 'bg-[#FDF4F3] text-[#8E2B24] border-[#EBC9C6]',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Dibatalkan: {
      bg: 'bg-[#FDF4F3] text-[#8E2B24] border-[#EBC9C6]',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Ditolak: {
      bg: 'bg-[#FDF4F3] text-[#8E2B24] border-[#EBC9C6]',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const current = styles[status] ?? {
    bg: 'bg-[#F6F3EC] text-[#526063] border-[#E2D9C8]',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 ${current.bg}`}
    >
      {current.icon}
      <span>{status}</span>
    </span>
  );
}
