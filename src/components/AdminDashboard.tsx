import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Maximize2,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  BarChart3,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Booking } from '../types';
import { AdminFinancePromotions } from './AdminFinancePromotions';
import { formatDateId, formatRupiah } from '../utils/bookingLogic';
import { formatPackageDisplayTitle, resolvePackageImageUrl } from '../utils/packageDisplay';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import {
  CursorSpotlightCard,
  EditorialModal,
  EmptyStateCard,
  PageTransitionShell,
  ScrollReveal,
} from './MotionPrimitives';
import { StatusBadge } from './StatusBadge';

export function AdminDashboard() {
  const {
    state,
    currentUser,
    navigate,
    approveGuideApplicant,
    rejectGuideApplicant,
    verifyPaymentLunas,
    requestPaymentRevision,
  } = useApp();

  const [tab, setTab] = useState<
    'payments' | 'guide-verify' | 'guides' | 'tourists' | 'bookings' | 'finance'
  >('payments');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Proof Lightbox Modal
  const [proofPreviewBooking, setProofPreviewBooking] = useState<Booking | null>(null);

  // Revision Modal
  const [revTargetId, setRevTargetId] = useState<string | null>(null);
  const [revNote, setRevNote] = useState('');
  const [revErr, setRevErr] = useState('');

  // Reject Guide Modal
  const [rejGuideId, setRejGuideId] = useState<string | null>(null);
  const [rejGuideReason, setRejGuideReason] = useState('');
  const [rejGuideErr, setRejGuideErr] = useState('');

  // Search & Filters
  const [guideQuery, setGuideQuery] = useState('');
  const [touristQuery, setTouristQuery] = useState('');
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('Semua');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyStateCard
          title="Halaman ini khusus untuk Admin TobaGuide."
          description="Masuk menggunakan akun Admin untuk memverifikasi pembayaran, memvalidasi pendaftaran guide, dan memantau transaksi."
          icon={<ShieldCheck className="w-5 h-5" />}
          actionLabel="Masuk Akun Admin"
          onAction={() => navigate('auth', { authTab: 'login' })}
        />
      </div>
    );
  }

  const tourists = state.users.filter((u) => u.role === 'wisatawan');
  const verifiedGuides = state.guides.filter((g) => g.verificationStatus === 'Terverifikasi');
  const pendingGuides = state.guides.filter((g) => g.verificationStatus === 'Menunggu Verifikasi');
  const pendingPayments = state.bookings.filter(
    (b) => b.status === 'Menunggu Verifikasi Admin'
  );
  const paidBookings = state.bookings.filter(
    (b) => b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai'
  );
  const totalGmv = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalServiceRevenue = paidBookings.reduce((sum, b) => sum + b.serviceFee, 0);
  const totalCommissionRevenue = paidBookings.reduce((sum, b) => sum + (b.commissionAmount ?? Math.round(b.packagePrice * 0.10)), 0);
  const totalPromotionCosts = paidBookings.reduce((sum, b) => sum + (b.discountAmount ?? 0), 0);
  const totalPlatformRevenue = totalServiceRevenue + totalCommissionRevenue - totalPromotionCosts;

  const filteredGuides = state.guides.filter((g) => {
    const q = guideQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      g.email.toLowerCase().includes(q) ||
      g.areaLabel.toLowerCase().includes(q)
    );
  });

  const filteredTourists = tourists.filter((t) => {
    const q = touristQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.phone.toLowerCase().includes(q) ||
      (t.city || '').toLowerCase().includes(q)
    );
  });

  const monitoredBookings = state.bookings.filter((b) => {
    if (bookingStatusFilter !== 'Semua' && b.status !== bookingStatusFilter) return false;
    const q = bookingQuery.trim().toLowerCase();
    if (!q) return true;
    const g = state.guides.find((x) => x.id === b.guideId);
    return (
      b.code.toLowerCase().includes(q) ||
      b.touristName.toLowerCase().includes(q) ||
      b.packageTitle.toLowerCase().includes(q) ||
      (g?.name.toLowerCase().includes(q) ?? false)
    );
  });

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTargetId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await requestPaymentRevision(revTargetId, revNote);
      if (!res.ok && res.error) {
        setRevErr(res.error);
        return;
      }
      setRevTargetId(null);
      setRevNote('');
      setRevErr('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectGuideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejGuideId || isSubmitting) return;
    if (rejGuideReason.trim().length < 5) {
      setRejGuideErr('Alasan penolakan wajib diisi minimal 5 karakter.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await rejectGuideApplicant(rejGuideId, rejGuideReason);
      if (!res.ok) {
        setRejGuideErr(res.error ?? 'Gagal menolak pendaftaran.');
        return;
      }
      setRejGuideId(null);
      setRejGuideReason('');
      setRejGuideErr('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const navQueues: {
    key: typeof tab;
    label: string;
    count: number;
    urgent?: boolean;
    icon: typeof CreditCard;
  }[] = [
    {
      key: 'payments',
      label: 'Konfirmasi Bayar',
      count: pendingPayments.length,
      urgent: pendingPayments.length > 0,
      icon: CreditCard,
    },
    {
      key: 'guide-verify',
      label: 'Verifikasi Guide',
      count: pendingGuides.length,
      urgent: pendingGuides.length > 0,
      icon: ShieldCheck,
    },
    {
      key: 'guides',
      label: 'Data Guide & Paket',
      count: state.guides.length,
      icon: UserCheck,
    },
    {
      key: 'tourists',
      label: 'Data Wisatawan',
      count: tourists.length,
      icon: Users,
    },
    {
      key: 'bookings',
      label: 'Monitoring Pesanan',
      count: state.bookings.length,
      icon: ClipboardList,
    },
    { key: 'finance', label: 'Keuangan & Promo', count: paidBookings.length, icon: BarChart3 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Sticky Operations Sidebar */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          <CursorSpotlightCard
            lift={false}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F7774]">
                Panel Kontrol Platform
              </p>
              <h1 className="font-editorial text-xl font-semibold text-[#153B46] mt-1">
                Operasional Admin
              </h1>
              <p className="text-xs text-[#526063] mt-0.5 truncate">{currentUser.email}</p>
            </div>

            <nav
              className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 pt-3 border-t border-[#E2D9C8]"
              aria-label="Menu Operasional Admin"
            >
              {navQueues.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#153B46] text-[#FCFBF8] shadow-xs'
                        : 'text-[#153B46] hover:bg-[#F6F3EC]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                        active
                          ? 'bg-[#FCFBF8]/15 text-[#FCFBF8]'
                          : item.urgent
                          ? 'bg-[#FBF0EF] text-[#8E2B24] border border-[#E8C2BF]'
                          : 'bg-[#F6F3EC] text-[#526063]'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </CursorSpotlightCard>

          {/* Financial Summary Rail Card */}
          <CursorSpotlightCard
            lift={false}
            className="bg-[#153B46] text-[#FCFBF8] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between text-xs text-[#D5E3E2]">
              <span>Kontribusi Platform Setelah Promo</span>
              <Wallet className="w-4 h-4 text-[#B99A62]" />
            </div>
            <p className="font-editorial text-2xl font-semibold tabular-nums">
              {formatRupiah(totalPlatformRevenue)}
            </p>
            <div className="pt-2.5 border-t border-[#FCFBF8]/15 space-y-1 text-xs text-[#D5E3E2] tabular-nums">
              <div className="flex justify-between">
                <span>Biaya Layanan</span>
                <span className="font-semibold text-[#FCFBF8]">
                  {formatRupiah(totalServiceRevenue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Komisi Platform (10%)</span>
                <span className="font-semibold text-[#FCFBF8]">{formatRupiah(totalCommissionRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span>Diskon ditanggung platform</span>
                <span className="font-semibold text-[#FCFBF8]">−{formatRupiah(totalPromotionCosts)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total dibayar wisatawan</span>
                <span className="font-semibold text-[#FCFBF8]">{formatRupiah(totalGmv)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tiket Lunas / Selesai</span>
                <span className="font-semibold text-[#FCFBF8]">{paidBookings.length} tiket</span>
              </div>
            </div>
          </CursorSpotlightCard>
        </aside>

        {/* Main Operations Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Total Wisatawan</span>
                <Users className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {tourists.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Akun terdaftar aktif</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Guide Terverifikasi</span>
                <BadgeCheck className="w-4 h-4 text-[#315B48]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {verifiedGuides.length}
              </p>
              <p className="text-xs text-[#526063] mt-1 tabular-nums">
                +{pendingGuides.length} menunggu verifikasi
              </p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Antrean Verifikasi Bayar</span>
                <CreditCard className="w-4 h-4 text-[#1F4568]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {pendingPayments.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Perlu diperiksa Admin</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Pendapatan Platform</span>
                <Wallet className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {formatRupiah(totalPlatformRevenue)}
              </p>
              <p className="text-xs text-[#224D3A] font-semibold tabular-nums mt-1">
                Komisi + layanan − biaya promo
              </p>
            </CursorSpotlightCard>
          </div>

          <PageTransitionShell transitionKey={tab}>
            {/* TAB 1: KONFIRMASI PEMBAYARAN */}
            {tab === 'payments' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Konfirmasi Pembayaran Masuk
                  </h2>
                  <p className="text-xs text-[#526063] mt-0.5">
                    Periksa nominal transfer dan kesesuaian nama pengirim sebelum menerbitkan
                    E-Ticket QR wisatawan.
                  </p>
                </div>

                {pendingPayments.length === 0 ? (
                  <EmptyStateCard
                    title="Tidak ada bukti pembayaran yang menunggu verifikasi saat ini."
                    description="Semua bukti transfer wisatawan yang masuk sudah selesai diperiksa."
                    icon={<CreditCard className="w-5 h-5" />}
                  />
                ) : (
                  pendingPayments.map((b, idx) => {
                    const guide = state.guides.find((g) => g.id === b.guideId);
                    const pkg = state.packages.find((p) => p.id === b.packageId);
                    const displayTitle = pkg ? formatPackageDisplayTitle(pkg) : b.packageTitle;
                    const thumbSrc = pkg ? resolvePackageImageUrl(pkg) : '/images/real-hero-toba.jpg';
                    return (
                      <ScrollReveal key={b.id} delayMs={Math.min(idx * 45, 180)}>
                        <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                          <div className="lg:col-span-7 space-y-4">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="font-mono text-sm font-bold text-[#153B46] tabular-nums">
                                {b.code}
                              </span>
                              <StatusBadge status={b.status} />
                            </div>

                            <div className="flex items-start gap-3">
                              <div className="w-20 aspect-[4/3] rounded-xl overflow-hidden bg-[#EDE6D6] shrink-0">
                                <ImageWithFallback
                                  src={thumbSrc}
                                  alt={displayTitle}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <h3 className="text-base font-bold text-[#153B46] leading-snug">
                                  {displayTitle}
                                </h3>
                                <p className="text-xs text-[#526063] mt-1">
                                  Pemandu:{' '}
                                  <span className="font-semibold text-[#153B46]">
                                    {guide?.name}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#526063] pt-3 border-t border-[#E2D9C8]">
                              <p>
                                Wisatawan:{' '}
                                <span className="font-semibold text-[#153B46]">
                                  {b.touristName}
                                </span>
                              </p>
                              <p>
                                Tanggal Tur:{' '}
                                <span className="font-semibold text-[#153B46]">
                                  {formatDateId(b.travelDate)}
                                </span>
                              </p>
                              <p>
                                Metode:{' '}
                                <span className="font-semibold text-[#153B46]">
                                  {b.paymentProof?.method}
                                </span>
                              </p>
                              <p>
                                Pengirim:{' '}
                                <span className="font-semibold text-[#153B46]">
                                  {b.paymentProof?.senderName}
                                </span>
                              </p>
                              <p className="sm:col-span-2">
                                Total Tagihan:{' '}
                                <span className="text-sm font-bold text-[#2F7774] tabular-nums">
                                  {formatRupiah(b.totalAmount)}
                                </span>
                              </p>
                            </div>

                            <div className="pt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => verifyPaymentLunas(b.id)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Verifikasi Lunas</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRevTargetId(b.id);
                                  setRevNote('');
                                  setRevErr('');
                                }}
                                className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                              >
                                Minta Revisi
                              </button>
                            </div>
                          </div>

                          <div className="lg:col-span-5 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#153B46] truncate">
                                Bukti: {b.paymentProof?.fileName}
                              </p>
                              {b.paymentProof?.fileDataUrl &&
                                !b.paymentProof.fileName.toLowerCase().endsWith('.pdf') && (
                                  <button
                                    type="button"
                                    onClick={() => setProofPreviewBooking(b)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F7774] hover:text-[#153B46] whitespace-nowrap cursor-pointer"
                                  >
                                    <Maximize2 className="w-3.5 h-3.5" />
                                    <span>Perbesar</span>
                                  </button>
                                )}
                            </div>
                            {b.paymentProof?.fileDataUrl ? (
                              b.paymentProof.fileName.toLowerCase().endsWith('.pdf') ? (
                                <a
                                  href={b.paymentProof.fileDataUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-block text-xs font-semibold text-[#2F7774] underline"
                                >
                                  Buka bukti pembayaran PDF
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setProofPreviewBooking(b)}
                                  className="block w-full text-left cursor-zoom-in rounded-xl overflow-hidden border border-[#D8CEB8] bg-[#FCFBF8] transition-transform hover:scale-[1.01]"
                                >
                                  <img
                                    src={b.paymentProof.fileDataUrl}
                                    alt={`Bukti transfer ${b.code}`}
                                    className="w-full max-h-56 object-contain"
                                  />
                                </button>
                              )
                            ) : (
                              <p className="text-xs text-[#526063]">Preview tidak tersedia.</p>
                            )}
                          </div>
                        </CursorSpotlightCard>
                      </ScrollReveal>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 2: VERIFIKASI GUIDE BARU */}
            {tab === 'guide-verify' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Verifikasi Pendaftaran Pemandu Baru
                  </h2>
                  <p className="text-xs text-[#526063] mt-0.5">
                    Tinjau dokumen identitas dan spesialisasi sebelum mengaktifkan profil pemandu di
                    direktori publik.
                  </p>
                </div>

                {pendingGuides.length === 0 ? (
                  <EmptyStateCard
                    title="Semua pengajuan pendaftaran pemandu lokal sudah diproses."
                    description="Calon pemandu baru yang mendaftar melalui form registrasi akan tampil di sini."
                    icon={<ShieldCheck className="w-5 h-5" />}
                  />
                ) : (
                  pendingGuides.map((g, idx) => (
                    <ScrollReveal key={g.id} delayMs={Math.min(idx * 45, 180)}>
                      <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <GuideAvatar name={g.name} verified={false} size="md" />
                            <div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <h3 className="text-lg font-bold text-[#153B46]">{g.name}</h3>
                                <StatusBadge status={g.verificationStatus} />
                              </div>
                              <p className="text-xs text-[#526063] mt-1">
                                {g.areaLabel} · {g.email} · WhatsApp: {g.phone}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => approveGuideApplicant(g.id)}
                              className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
                            >
                              Setujui Guide
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejGuideId(g.id);
                                setRejGuideReason('');
                                setRejGuideErr('');
                              }}
                              className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                            >
                              Tolak
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-[#202A2C] leading-relaxed">{g.bio}</p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4 text-xs text-[#526063]">
                          <div>
                            <p className="font-semibold text-[#153B46]">Spesialisasi &amp; Bahasa</p>
                            <p className="mt-1">
                              {g.specialties.join(', ')} · {g.languages.join(', ')}
                            </p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#153B46]">Sertifikasi / Komunitas</p>
                            <p className="mt-1">{g.certification}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#153B46]">Dokumen Verifikasi</p>
                            <p className="mt-1 flex items-center gap-1 text-[#2F7774] font-medium">
                              <FileText className="w-3.5 h-3.5" />
                              <span>{g.documentName || 'dokumen_verifikasi.pdf'}</span>
                            </p>
                          </div>
                        </div>
                      </CursorSpotlightCard>
                    </ScrollReveal>
                  ))
                )}
              </div>
            )}

            {/* TAB 3: DATA GUIDE & PAKET */}
            {tab === 'guides' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Data Pemandu &amp; Paket ({filteredGuides.length})
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guideQuery}
                      onChange={(e) => setGuideQuery(e.target.value)}
                      placeholder="Cari nama, email, atau area..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                    />
                  </div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F6F3EC] border-b border-[#E2D9C8] text-xs font-semibold text-[#526063]">
                          <th className="py-3.5 px-4">Nama Guide</th>
                          <th className="py-3.5 px-4">Area</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4 text-right">Paket</th>
                          <th className="py-3.5 px-4 text-right">Rating</th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2D9C8]">
                        {filteredGuides.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#526063]">
                              Tidak ada pemandu yang sesuai dengan pencarian "{guideQuery}".
                            </td>
                          </tr>
                        ) : (
                          filteredGuides.map((g) => {
                            const pkgCount = state.packages.filter((p) => p.guideId === g.id).length;
                            return (
                              <tr key={g.id} className="hover:bg-[#F6F3EC]/60 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <GuideAvatar
                                      name={g.name}
                                      verified={g.verificationStatus === 'Terverifikasi'}
                                      size="sm"
                                    />
                                    <div>
                                      <p className="font-semibold text-[#153B46]">{g.name}</p>
                                      <p className="text-xs text-[#526063]">{g.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-xs text-[#526063]">{g.areaLabel}</td>
                                <td className="py-3 px-4">
                                  <StatusBadge status={g.verificationStatus} />
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums text-xs font-semibold text-[#153B46]">
                                  {pkgCount}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums text-xs font-semibold text-[#153B46]">
                                  ★ {g.rating.toFixed(1)} ({g.reviewCount})
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => navigate('guide-profile', { guideId: g.id })}
                                    className="text-xs font-semibold text-[#2F7774] hover:text-[#153B46] hover:underline cursor-pointer whitespace-nowrap"
                                  >
                                    Profil Publik
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: DATA WISATAWAN */}
            {tab === 'tourists' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Data Akun Wisatawan ({filteredTourists.length})
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={touristQuery}
                      onChange={(e) => setTouristQuery(e.target.value)}
                      placeholder="Cari nama, email, kota..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                    />
                  </div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F6F3EC] border-b border-[#E2D9C8] text-xs font-semibold text-[#526063]">
                          <th className="py-3.5 px-4">Nama Wisatawan</th>
                          <th className="py-3.5 px-4">Email</th>
                          <th className="py-3.5 px-4">WhatsApp</th>
                          <th className="py-3.5 px-4">Kota</th>
                          <th className="py-3.5 px-4 text-right">Total Pesanan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2D9C8]">
                        {filteredTourists.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 px-4 text-center text-xs text-[#526063]">
                              Tidak ada data wisatawan yang sesuai dengan pencarian "{touristQuery}".
                            </td>
                          </tr>
                        ) : (
                          filteredTourists.map((t) => {
                            const count = state.bookings.filter((b) => b.touristId === t.id).length;
                            return (
                              <tr key={t.id} className="hover:bg-[#F6F3EC]/60 transition-colors">
                                <td className="py-3 px-4 font-semibold text-[#153B46]">{t.name}</td>
                                <td className="py-3 px-4 text-xs text-[#526063]">{t.email}</td>
                                <td className="py-3 px-4 text-xs text-[#526063] tabular-nums">
                                  {t.phone}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#526063]">{t.city || '-'}</td>
                                <td className="py-3 px-4 text-right font-semibold text-[#153B46] tabular-nums">
                                  {count}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: MONITORING PEMESANAN */}
            {tab === 'bookings' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Monitoring Pemesanan ({monitoredBookings.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-56">
                      <Search className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bookingQuery}
                        onChange={(e) => setBookingQuery(e.target.value)}
                        placeholder="Kode, wisatawan, paket..."
                        className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                      />
                    </div>
                    <select
                      aria-label="Filter status pemesanan"
                      value={bookingStatusFilter}
                      onChange={(e) => setBookingStatusFilter(e.target.value)}
                      className="px-3.5 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                    >
                      <option value="Semua">Semua Status</option>
                      <option value="Menunggu Konfirmasi Guide">Menunggu Konfirmasi Guide</option>
                      <option value="Diterima · Siap Dibayar">Diterima · Siap Dibayar</option>
                      <option value="Menunggu Verifikasi Admin">Menunggu Verifikasi Admin</option>
                      <option value="Perlu Revisi">Perlu Revisi</option>
                      <option value="Tiket Aktif · Lunas">Tiket Aktif · Lunas</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Ditolak · Tidak Ditagih">Ditolak · Tidak Ditagih</option>
                      <option value="Dibatalkan">Dibatalkan</option>
                    </select>
                  </div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F6F3EC] border-b border-[#E2D9C8] text-xs font-semibold text-[#526063]">
                          <th className="py-3.5 px-4">Kode</th>
                          <th className="py-3.5 px-4">Wisatawan</th>
                          <th className="py-3.5 px-4">Paket &amp; Guide</th>
                          <th className="py-3.5 px-4">Tanggal</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2D9C8]">
                        {monitoredBookings.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#526063]">
                              Tidak ada data pemesanan yang sesuai dengan filter.
                            </td>
                          </tr>
                        ) : (
                          monitoredBookings.map((b) => {
                            const g = state.guides.find((x) => x.id === b.guideId);
                            const pkg = state.packages.find((p) => p.id === b.packageId);
                            const displayTitle = pkg ? formatPackageDisplayTitle(pkg) : b.packageTitle;
                            return (
                              <tr key={b.id} className="hover:bg-[#F6F3EC]/60 transition-colors">
                                <td className="py-3 px-4 font-mono text-xs font-bold text-[#153B46] tabular-nums whitespace-nowrap">
                                  {b.code}
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  <p className="font-semibold text-[#153B46]">{b.touristName}</p>
                                  <p className="text-[#526063] tabular-nums">{b.touristPhone}</p>
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  <p className="font-semibold text-[#153B46]">{displayTitle}</p>
                                  <p className="text-[#526063]">{g?.name}</p>
                                </td>
                                <td className="py-3 px-4 text-xs text-[#526063] whitespace-nowrap">
                                  {formatDateId(b.travelDate)}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <StatusBadge status={b.status} />
                                </td>
                                <td className="py-3 px-4 text-right font-bold text-[#153B46] tabular-nums text-xs whitespace-nowrap">
                                  {formatRupiah(b.totalAmount)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
            {tab === 'finance' && (
              <AdminFinancePromotions
                bookings={paidBookings}
                packages={state.packages}
                bookablePackageIds={state.guides.filter((guide) => guide.isBookable).map((guide) => guide.id)}
                adminUserId={currentUser.id}
              />
            )}
          </PageTransitionShell>
        </div>
      </div>

      {/* PROOF LIGHTBOX MODAL */}
      <EditorialModal
        open={Boolean(proofPreviewBooking && proofPreviewBooking.paymentProof?.fileDataUrl)}
        onClose={() => setProofPreviewBooking(null)}
        labelledBy="proof-lightbox-title"
        maxWidthClass="max-w-2xl"
      >
        {proofPreviewBooking && proofPreviewBooking.paymentProof?.fileDataUrl && (
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3
                  id="proof-lightbox-title"
                  className="font-editorial text-lg font-semibold text-[#153B46]"
                >
                  Bukti Transfer {proofPreviewBooking.code}
                </h3>
                <p className="text-xs text-[#526063]">
                  {proofPreviewBooking.paymentProof.senderName} ·{' '}
                  {proofPreviewBooking.paymentProof.method} ·{' '}
                  <span className="font-bold text-[#2F7774] tabular-nums">
                    {formatRupiah(proofPreviewBooking.totalAmount)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewBooking(null)}
                aria-label="Tutup pratinjau bukti transfer"
                className="p-2 rounded-xl bg-[#F6F3EC] text-[#153B46] hover:bg-[#E7DDCC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-3 flex items-center justify-center max-h-[65vh] overflow-auto">
              <img
                src={proofPreviewBooking.paymentProof.fileDataUrl}
                alt={`Bukti transfer ${proofPreviewBooking.code}`}
                className="max-w-full max-h-[58vh] object-contain rounded-lg"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = proofPreviewBooking.id;
                  setProofPreviewBooking(null);
                  setRevTargetId(target);
                  setRevNote('');
                  setRevErr('');
                }}
                className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer"
              >
                Minta Revisi
              </button>
              <button
                type="button"
                onClick={() => {
                  verifyPaymentLunas(proofPreviewBooking.id);
                  setProofPreviewBooking(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] rounded-xl cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Verifikasi Lunas</span>
              </button>
            </div>
          </div>
        )}
      </EditorialModal>

      {/* PAYMENT REVISION MODAL */}
      <EditorialModal
        open={Boolean(revTargetId)}
        onClose={() => setRevTargetId(null)}
        labelledBy="rev-modal-title"
      >
        <form
          onSubmit={handleRevisionSubmit}
          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl"
        >
          <h3 id="rev-modal-title" className="font-editorial text-lg font-semibold text-[#153B46]">
            Minta Revisi Bukti Pembayaran
          </h3>
          <p className="text-xs text-[#526063]">
            Wisatawan akan menerima catatan ini dan dapat mengunggah ulang bukti pembayaran yang
            benar.
          </p>
          <div>
            <textarea
              rows={3}
              value={revNote}
              onChange={(e) => setRevNote(e.target.value)}
              placeholder="Contoh: Nominal transfer kurang sesuai atau foto bukti buram."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
            {revErr && <p className="mt-1 text-xs text-[#8E2B24]">{revErr}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevTargetId(null)}
              className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer"
            >
              {isSubmitting ? 'Mengirim...' : 'Kirim Catatan Revisi'}
            </button>
          </div>
        </form>
      </EditorialModal>

      {/* REJECT GUIDE APPLICANT MODAL */}
      <EditorialModal
        open={Boolean(rejGuideId)}
        onClose={() => setRejGuideId(null)}
        labelledBy="rej-guide-title"
      >
        <form
          onSubmit={handleRejectGuideSubmit}
          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl"
        >
          <h3 id="rej-guide-title" className="font-editorial text-lg font-semibold text-[#153B46]">
            Tolak Pengajuan Pemandu
          </h3>
          <div>
            <textarea
              rows={3}
              value={rejGuideReason}
              onChange={(e) => setRejGuideReason(e.target.value)}
              placeholder="Tuliskan alasan penolakan (minimal 5 karakter)..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
            {rejGuideErr && <p className="mt-1 text-xs text-[#8E2B24]">{rejGuideErr}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejGuideId(null)}
              className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer"
            >
              {isSubmitting ? 'Memproses...' : 'Konfirmasi Tolak'}
            </button>
          </div>
        </form>
      </EditorialModal>
    </div>
  );
}
