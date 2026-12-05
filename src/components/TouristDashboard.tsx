import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Compass,
  HelpCircle,
  MapPin,
  MessageCircle,
  MessageSquare,
  Star,
  Ticket,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildAdminWhatsAppLink } from '../lib/whatsapp';
import type { BookingStatus } from '../types';
import {
  canReviewBooking,
  formatDateId,
  formatRupiah,
  getTouristTabCategory,
  type TouristTabKey,
} from '../utils/bookingLogic';
import { formatPackageDisplayTitle, resolvePackageImageUrl } from '../utils/packageDisplay';
import { validateReviewForm, validateWhatsApp } from '../utils/validation';
import { ImageWithFallback } from './ImageWithFallback';
import {
  CursorSpotlightCard,
  EditorialModal,
  EmptyStateCard,
  GorgaDivider,
  PageTransitionShell,
  ScrollReveal,
} from './MotionPrimitives';
import { StatusBadge } from './StatusBadge';

const STATUS_TABS: TouristTabKey[] = [
  'Semua',
  'Menunggu',
  'Siap Bayar / Proses',
  'Tiket Aktif',
  'Selesai',
  'Dibatalkan / Ditolak',
];

const JOURNEY_STEPS = ['Diajukan', 'Diterima', 'Verifikasi', 'Tiket Aktif'];

function getBookingStepIndex(status: BookingStatus): number {
  if (status === 'Menunggu Konfirmasi Guide') return 0;
  if (status === 'Diterima · Siap Dibayar') return 1;
  if (status === 'Menunggu Verifikasi Admin' || status === 'Perlu Revisi') return 2;
  if (status === 'Tiket Aktif · Lunas' || status === 'Selesai') return 3;
  return -1;
}

export function TouristDashboard() {
  const {
    state,
    currentUser,
    dashboardTab,
    navigate,
    submitReview,
    cancelBooking,
    updateTouristProfile,
  } = useApp();

  const [section, setSection] = useState<'bookings' | 'reviews' | 'profile' | 'help'>('bookings');
  const [statusTab, setStatusTab] = useState<TouristTabKey>('Semua');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Review Modal State
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewErrors, setReviewErrors] = useState<{ rating?: string; comment?: string }>({});

  // Cancel Modal State
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Profile Edit State
  const [profName, setProfName] = useState(currentUser?.name ?? '');
  const [profPhone, setProfPhone] = useState(currentUser?.phone ?? '');
  const [profCity, setProfCity] = useState(currentUser?.city ?? '');
  const [profErr, setProfErr] = useState<{ name?: string; phone?: string }>({});

  useEffect(() => {
    if (
      dashboardTab === 'bookings' ||
      dashboardTab === 'reviews' ||
      dashboardTab === 'profile' ||
      dashboardTab === 'help'
    ) {
      setSection(dashboardTab);
    }
  }, [dashboardTab]);

  useEffect(() => {
    if (currentUser) {
      setProfName(currentUser.name);
      setProfPhone(currentUser.phone);
      setProfCity(currentUser.city ?? '');
    }
  }, [currentUser?.id]);

  if (!currentUser || currentUser.role !== 'wisatawan') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyStateCard
          title="Silakan masuk sebagai Wisatawan untuk melihat dashboard ini."
          description="Kelola pemesanan tur Danau Toba, tiket digital QR, dan ulasan Anda di satu tempat."
          icon={<User className="w-5 h-5" />}
          actionLabel="Masuk Akun"
          onAction={() => navigate('auth', { authTab: 'login' })}
        />
      </div>
    );
  }

  const myBookings = state.bookings.filter((b) => b.touristId === currentUser.id);
  const myReviews = state.reviews.filter((r) => r.touristId === currentUser.id);
  const activeTicketsCount = myBookings.filter((b) => b.status === 'Tiket Aktif · Lunas').length;
  const actionRequiredCount = myBookings.filter(
    (b) =>
      b.status === 'Diterima · Siap Dibayar' ||
      b.status === 'Perlu Revisi' ||
      b.status === 'Menunggu Verifikasi Admin'
  ).length;
  const completedCount = myBookings.filter((b) => b.status === 'Selesai').length;
  const loyaltyTarget = 3;
  const loyaltyProgress = Math.min(completedCount, loyaltyTarget);
  const loyaltyPct = Math.round((loyaltyProgress / loyaltyTarget) * 100);

  const countForTab = (tab: TouristTabKey) => {
    if (tab === 'Semua') return myBookings.length;
    return myBookings.filter((b) => getTouristTabCategory(b.status) === tab).length;
  };

  const filteredBookings =
    statusTab === 'Semua'
      ? myBookings
      : myBookings.filter((b) => getTouristTabCategory(b.status) === statusTab);

  const handleOpenReview = (bookingId: string) => {
    setReviewTargetId(bookingId);
    setReviewRating(5);
    setReviewComment('');
    setReviewErrors({});
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTargetId || isSubmitting) return;
    const errs = validateReviewForm(reviewRating, reviewComment);
    setReviewErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSubmitting(true);
    try {
      const res = await submitReview(reviewTargetId, reviewRating, reviewComment);
      if (res.ok) {
        setReviewTargetId(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errs: { name?: string; phone?: string } = {};
    if (!profName.trim() || profName.trim().length < 3) {
      errs.name = 'Nama lengkap minimal 3 karakter.';
    }
    const phoneErr = validateWhatsApp(profPhone);
    if (phoneErr) errs.phone = phoneErr;
    setProfErr(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSubmitting(true);
    try {
      await updateTouristProfile(currentUser.id, {
        name: profName.trim(),
        phone: profPhone.trim(),
        city: profCity.trim() || 'Indonesia',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const navItems: {
    key: 'bookings' | 'reviews' | 'profile' | 'help';
    label: string;
    count?: number;
    icon: typeof Ticket;
  }[] = [
    { key: 'bookings', label: 'Pesanan Saya', count: myBookings.length, icon: Ticket },
    { key: 'reviews', label: 'Ulasan Saya', count: myReviews.length, icon: MessageSquare },
    { key: 'profile', label: 'Profil Akun', icon: User },
    { key: 'help', label: 'Pusat Bantuan', icon: HelpCircle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Sticky Workspace Rail */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          {/* Identity Panel */}
          <CursorSpotlightCard
            lift={false}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F7774]">
                Akun Wisatawan
              </p>
              <h1 className="font-editorial text-xl font-semibold text-[#153B46] mt-1">
                {currentUser.name}
              </h1>
              <p className="text-xs text-[#526063] mt-0.5 truncate">
                {currentUser.city || 'Indonesia'} · {currentUser.email}
              </p>
            </div>

            {/* Sidebar Workspace Navigation */}
            <nav
              className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 pt-3 border-t border-[#E2D9C8]"
              aria-label="Menu Dashboard Wisatawan"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSection(item.key)}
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
                    {typeof item.count === 'number' && (
                      <span
                        className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                          active ? 'bg-[#FCFBF8]/15 text-[#FCFBF8]' : 'bg-[#F6F3EC] text-[#526063]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#E2D9C8] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate('guides')}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                <Compass className="w-4 h-4" />
                <span>Cari Pemandu Baru</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('packages')}
                className="w-full py-2 px-4 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
              >
                Lihat Katalog Paket
              </button>
            </div>
          </CursorSpotlightCard>

          {/* Loyalty Progress Card */}
          <CursorSpotlightCard
            lift={false}
            className="bg-[#EDF5F4] border border-[#BFDCD9] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D5451]">
                  <Award className="w-3.5 h-3.5" />
                  <span>TobaGuide Member</span>
                </div>
                <h2 className="font-editorial text-base font-semibold text-[#153B46] mt-1">
                  Progres Loyalitas
                </h2>
              </div>
              <span className="text-xs font-bold text-[#1D5451] tabular-nums shrink-0">
                {loyaltyProgress} / {loyaltyTarget} Selesai
              </span>
            </div>

            <div className="w-full h-2 bg-[#FCFBF8] rounded-full overflow-hidden border border-[#BFDCD9]">
              <div
                className="h-full bg-[#2F7774] transition-all duration-300"
                style={{ width: `${loyaltyPct}%` }}
              />
            </div>

            <p className="text-xs text-[#202A2C] leading-relaxed">
              {completedCount >= loyaltyTarget
                ? 'Selamat! Voucher Diskon Rp 50.000 terbuka (kode: HORAS50) untuk tur berikutnya.'
                : `Selesaikan ${loyaltyTarget - loyaltyProgress} perjalanan lagi untuk membuka Voucher Diskon Rp 50.000.`}
            </p>
          </CursorSpotlightCard>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 space-y-6">
          {/* Top KPI Overview Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Tiket Aktif Siap Jalan</span>
                <Ticket className="w-4 h-4 text-[#315B48]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {activeTicketsCount}
              </p>
              <p className="text-xs text-[#526063] mt-1">E-Ticket QR terbit &amp; lunas</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Dalam Proses / Pembayaran</span>
                <Calendar className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {actionRequiredCount}
              </p>
              <p className="text-xs text-[#526063] mt-1">Menunggu bayar atau verifikasi</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Perjalanan Selesai</span>
                <CheckCircle2 className="w-4 h-4 text-[#B99A62]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {completedCount}
              </p>
              <p className="text-xs text-[#526063] mt-1 tabular-nums">
                {myReviews.length} ulasan terkirim
              </p>
            </CursorSpotlightCard>
          </div>

          <PageTransitionShell transitionKey={section}>
            {/* BOOKINGS SECTION */}
            {section === 'bookings' && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#FCFBF8] border border-[#E2D9C8] rounded-xl">
                  {STATUS_TABS.map((tab) => {
                    const count = countForTab(tab);
                    const active = statusTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setStatusTab(tab)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                          active
                            ? 'bg-[#2F7774] text-[#FCFBF8]'
                            : 'text-[#526063] hover:text-[#153B46] hover:bg-[#F6F3EC]'
                        }`}
                      >
                        {tab} ({count})
                      </button>
                    );
                  })}
                </div>

                {filteredBookings.length === 0 ? (
                  <EmptyStateCard
                    title={`Belum ada pesanan pada kategori "${statusTab}".`}
                    description="Jelajahi paket wisata terkurasi di sekitar Samosir, Parapat, Balige, dan Tele."
                    icon={<Ticket className="w-5 h-5" />}
                    actionLabel="Jelajahi Paket Wisata"
                    onAction={() => navigate('packages')}
                  />
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((b, idx) => {
                      const guide = state.guides.find((g) => g.id === b.guideId);
                      const pkg = state.packages.find((p) => p.id === b.packageId);
                      const displayPkgTitle = pkg ? formatPackageDisplayTitle(pkg) : b.packageTitle;
                      const thumbSrc = pkg
                        ? resolvePackageImageUrl(pkg)
                        : '/images/real-hero-toba.jpg';
                      const stepIdx = getBookingStepIndex(b.status);
                      const reviewEligible = canReviewBooking(b, state.reviews);
                      const alreadyReviewed = state.reviews.some((r) => r.bookingId === b.id);
                      const cancellable =
                        b.status === 'Menunggu Konfirmasi Guide' ||
                        b.status === 'Diterima · Siap Dibayar' ||
                        b.status === 'Menunggu Verifikasi Admin' ||
                        b.status === 'Perlu Revisi';

                      return (
                        <ScrollReveal key={b.id} delayMs={Math.min(idx * 45, 180)}>
                          <CursorSpotlightCard
                            as="article"
                            className="group bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 sm:p-6 space-y-4"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-mono text-sm font-bold text-[#153B46] tabular-nums">
                                  {b.code}
                                </span>
                                <StatusBadge status={b.status} />
                              </div>
                              <p className="text-base font-bold text-[#2F7774] tabular-nums">
                                {formatRupiah(b.totalAmount)}
                              </p>
                            </div>

                            {/* Booking Info Row with Real Package Photo */}
                            <div className="flex flex-col sm:flex-row gap-4 pt-3 border-t border-[#E2D9C8]">
                              <div className="sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-[#EDE6D6] shrink-0">
                                <ImageWithFallback
                                  src={thumbSrc}
                                  alt={displayPkgTitle}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </div>

                              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <h3 className="text-base font-bold text-[#153B46] leading-snug">
                                    {displayPkgTitle}
                                  </h3>
                                  <p className="text-xs text-[#526063] mt-1">
                                    Pemandu:{' '}
                                    <span className="font-semibold text-[#153B46]">
                                      {guide?.name}
                                    </span>
                                  </p>
                                  <p className="text-xs text-[#526063] mt-1 tabular-nums">
                                    Peserta: {b.participants} orang · Paket per rombongan {formatRupiah(b.packagePrice)}
                                    {' '}· Layanan {formatRupiah(b.serviceFee)}
                                  </p>
                                  {(b.discountAmount ?? 0) > 0 && (
                                    <p className="text-xs text-[#315B48] mt-1 font-semibold tabular-nums">
                                      Promo {b.discountCode || (b.discountType === 'welcome' ? 'Pengguna Baru' : b.discountType === 'early_bird' ? 'Early Bird' : 'TobaGuide')}: −{formatRupiah(b.discountAmount ?? 0)}
                                    </p>
                                  )}
                                </div>

                                <div className="text-xs text-[#526063] space-y-1.5">
                                  <p className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-[#2F7774] shrink-0" />
                                    <span>
                                      {formatDateId(b.travelDate)} · {b.startTime}
                                    </span>
                                  </p>
                                  <p className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-[#B96D52] shrink-0" />
                                    <span>Titik kumpul: {pkg?.meetingPoint || b.location}</span>
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Visual Journey Stepper (when active) */}
                            {stepIdx >= 0 && (
                              <div className="pt-2">
                                <div className="grid grid-cols-4 gap-2">
                                  {JOURNEY_STEPS.map((label, idxStep) => {
                                    const done = idxStep <= stepIdx;
                                    return (
                                      <div key={label} className="space-y-1">
                                        <div
                                          className={`h-1.5 rounded-full transition-colors ${
                                            done ? 'bg-[#2F7774]' : 'bg-[#E2D9C8]'
                                          }`}
                                        />
                                        <p
                                          className={`text-[11px] truncate ${
                                            done
                                              ? 'font-semibold text-[#153B46]'
                                              : 'text-[#526063]'
                                          }`}
                                        >
                                          {idxStep + 1}. {label}
                                        </p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {b.revisionNote && b.status === 'Perlu Revisi' && (
                              <div className="p-3.5 bg-[#FBF0EF] border border-[#E8C2BF] rounded-xl text-xs text-[#8E2B24]">
                                <span className="font-bold">Catatan Admin:</span> {b.revisionNote}
                              </div>
                            )}

                            {b.rejectionReason && b.status === 'Ditolak · Tidak Ditagih' && (
                              <div className="p-3.5 bg-[#FBF0EF] border border-[#E8C2BF] rounded-xl text-xs text-[#8E2B24]">
                                <span className="font-bold">Alasan Penolakan Guide:</span>{' '}
                                {b.rejectionReason}
                              </div>
                            )}

                            {/* Action Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2D9C8]">
                              <div className="flex flex-wrap items-center gap-2">
                                {b.status === 'Diterima · Siap Dibayar' && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('booking-flow', { bookingId: b.id })}
                                    className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] rounded-xl cursor-pointer transition-colors"
                                  >
                                    Bayar Sekarang
                                  </button>
                                )}
                                {b.status === 'Perlu Revisi' && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('booking-flow', { bookingId: b.id })}
                                    className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] rounded-xl cursor-pointer transition-colors"
                                  >
                                    Unggah Ulang Bukti Bayar
                                  </button>
                                )}
                                {(b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai') && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('booking-flow', { bookingId: b.id })}
                                    className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] rounded-xl cursor-pointer transition-colors"
                                  >
                                    Lihat Tiket Digital &amp; Titik Kumpul
                                  </button>
                                )}
                                {(b.status === 'Menunggu Konfirmasi Guide' ||
                                  b.status === 'Menunggu Verifikasi Admin') && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('booking-flow', { bookingId: b.id })}
                                    className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
                                  >
                                    Lihat Detail Pesanan
                                  </button>
                                )}
                                {b.status === 'Menunggu Verifikasi Admin' && (
                                  <a
                                    href={buildAdminWhatsAppLink({
                                      code: b.code,
                                      touristName: b.touristName,
                                      packageTitle: displayPkgTitle,
                                      totalAmount: b.totalAmount,
                                      paymentMethod: b.paymentProof?.method,
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#315B48] px-4 py-2 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#264738]"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    Hubungi Admin
                                  </a>
                                )}

                                {reviewEligible && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenReview(b.id)}
                                    className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] rounded-xl cursor-pointer transition-colors"
                                  >
                                    Beri Ulasan
                                  </button>
                                )}
                                {alreadyReviewed && (
                                  <span className="text-xs font-semibold text-[#224D3A]">
                                    Ulasan telah dikirim
                                  </span>
                                )}
                              </div>

                              {cancellable && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancelTargetId(b.id);
                                    setCancelReason('');
                                  }}
                                  className="px-3.5 py-2 text-xs font-semibold text-[#8E2B24] hover:bg-[#FBF0EF] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                                >
                                  Batalkan
                                </button>
                              )}
                            </div>
                          </CursorSpotlightCard>
                        </ScrollReveal>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* MY REVIEWS SECTION */}
            {section === 'reviews' && (
              <div className="space-y-4">
                {myReviews.length === 0 ? (
                  <EmptyStateCard
                    title="Anda belum mengirim ulasan."
                    description="Ulasan dapat ditulis setelah perjalanan Anda berstatus Selesai."
                    icon={<Star className="w-5 h-5" />}
                  />
                ) : (
                  myReviews.map((rev, idx) => {
                    const guide = state.guides.find((g) => g.id === rev.guideId);
                    const matchedPkg = state.packages.find((p) => p.id === rev.packageId);
                    const displayTitle = matchedPkg
                      ? formatPackageDisplayTitle(matchedPkg)
                      : rev.packageTitle;
                    return (
                      <ScrollReveal key={rev.id} delayMs={Math.min(idx * 45, 180)}>
                        <CursorSpotlightCard
                          lift={false}
                          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-[#153B46]">{displayTitle}</h3>
                              <p className="text-xs text-[#526063]">
                                Pemandu: {guide?.name} · {formatDateId(rev.createdAt.slice(0, 10))}
                              </p>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < rev.rating
                                      ? 'fill-[#B99A62] text-[#B99A62]'
                                      : 'text-[#E2D9C8]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-sm text-[#202A2C] leading-relaxed">{rev.comment}</p>
                        </CursorSpotlightCard>
                      </ScrollReveal>
                    );
                  })
                )}
              </div>
            )}

            {/* PROFILE SECTION */}
            {section === 'profile' && (
              <form
                onSubmit={handleProfileSave}
                noValidate
                className="max-w-xl bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                  Pengaturan Profil Wisatawan
                </h2>
                <GorgaDivider tone="warm" />
                <div>
                  <label htmlFor="tp-name" className="block text-xs font-semibold text-[#153B46] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    id="tp-name"
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {profErr.name && <p className="mt-1 text-xs text-[#8E2B24]">{profErr.name}</p>}
                </div>
                <div>
                  <label
                    htmlFor="tp-phone"
                    className="block text-xs font-semibold text-[#153B46] mb-1"
                  >
                    Nomor WhatsApp
                  </label>
                  <input
                    id="tp-phone"
                    type="tel"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {profErr.phone && <p className="mt-1 text-xs text-[#8E2B24]">{profErr.phone}</p>}
                </div>
                <div>
                  <label htmlFor="tp-city" className="block text-xs font-semibold text-[#153B46] mb-1">
                    Kota Asal
                  </label>
                  <input
                    id="tp-city"
                    type="text"
                    value={profCity}
                    onChange={(e) => setProfCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer transition-all"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                </button>
              </form>
            )}

            {/* HELP SECTION */}
            {section === 'help' && (
              <CursorSpotlightCard
                lift={false}
                className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                  Pusat Bantuan Wisatawan
                </h2>
                <p className="text-sm text-[#526063] leading-relaxed">
                  Butuh bantuan terkait jadwal kapal penyeberangan Danau Toba, revisi bukti transfer,
                  atau koordinasi titik kumpul?
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl">
                    <p className="font-bold text-[#153B46]">Layanan Pelanggan TobaGuide</p>
                    <p className="text-[#526063] mt-1">
                      WhatsApp: 0811-6000-7788 (07.00 – 21.00 WIB)
                    </p>
                    <p className="text-[#526063]">Email: bantuan@tobaguide.id</p>
                  </div>
                  <div className="p-4 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl">
                    <p className="font-bold text-[#153B46]">Kebijakan Pembatalan</p>
                    <p className="text-[#526063] mt-1">
                      Pesanan dapat dibatalkan kapan saja sebelum status menjadi Tiket Aktif ·
                      Lunas.
                    </p>
                  </div>
                </div>
              </CursorSpotlightCard>
            )}
          </PageTransitionShell>
        </div>
      </div>

      {/* REVIEW MODAL */}
      <EditorialModal
        open={Boolean(reviewTargetId)}
        onClose={() => setReviewTargetId(null)}
        labelledBy="review-modal-title"
      >
        <form
          onSubmit={handleReviewSubmit}
          noValidate
          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl"
        >
          <h3
            id="review-modal-title"
            className="font-editorial text-lg font-semibold text-[#153B46]"
          >
            Beri Ulasan Perjalanan
          </h3>
          <div>
            <span className="block text-xs font-semibold text-[#153B46] mb-2">
              Rating Pengalaman (1–5 Bintang)
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} bintang`}
                  onClick={() => setReviewRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= reviewRating
                        ? 'fill-[#B99A62] text-[#B99A62]'
                        : 'text-[#D8CEB8]'
                    }`}
                  />
                </button>
              ))}
            </div>
            {reviewErrors.rating && (
              <p className="mt-1 text-xs text-[#8E2B24]">{reviewErrors.rating}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="rev-comment"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Komentar Ulasan
            </label>
            <textarea
              id="rev-comment"
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Ceritakan pengalaman Anda bersama pemandu lokal..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
            {reviewErrors.comment && (
              <p className="mt-1 text-xs text-[#8E2B24]">{reviewErrors.comment}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewTargetId(null)}
              className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer"
            >
              {isSubmitting ? 'Mengirim...' : 'Publikasikan Ulasan'}
            </button>
          </div>
        </form>
      </EditorialModal>

      {/* CANCEL MODAL */}
      <EditorialModal
        open={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        labelledBy="tourist-cancel-title"
      >
        {cancelTargetId && (
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl">
            <h3
              id="tourist-cancel-title"
              className="font-editorial text-lg font-semibold text-[#153B46]"
            >
              Konfirmasi Pembatalan Pesanan
            </h3>
            <p className="text-sm text-[#526063]">
              Apakah Anda yakin ingin membatalkan pesanan ini?
            </p>
            <textarea
              rows={3}
              placeholder="Alasan pembatalan (opsional)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelBooking(cancelTargetId, cancelReason || 'Dibatalkan oleh wisatawan');
                  setCancelTargetId(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] rounded-xl cursor-pointer"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        )}
      </EditorialModal>
    </div>
  );
}
