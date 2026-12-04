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
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Menunggu Verifikasi': {
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Diterima · Siap Dibayar': {
      bg: 'bg-[#F6F3EC] text-[#2F7774] border-[#D8CEB8]',
      icon: <CreditCard className="w-3.5 h-3.5 shrink-0" />,
    },
    'Menunggu Verifikasi Admin': {
      bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    'Tiket Aktif · Lunas': {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Selesai: {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    Terverifikasi: {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <BadgeCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    'Perlu Revisi': {
      bg: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    'Ditolak · Tidak Ditagih': {
      bg: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Dibatalkan: {
      bg: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Ditolak: {
      bg: 'bg-rose-50 text-rose-800 border-rose-200',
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
