import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarOff,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  ExternalLink,
  MapPin,
  Package,
  Plus,
  Star,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  HERO_IMAGE,
  IMG_BALIGE_HERITAGE,
  IMG_EFRATA_WATERFALL,
  IMG_PARAPAT_LAKE,
  IMG_SAMOSIR_CULTURE,
  IMG_SAMOSIR_SIDIHONI,
  IMG_TELE_SIPINSUR,
  IMG_TUKTUK_SUNSET,
  IMG_ULOS_KULINER,
} from '../data/seedData';
import type { GuideLanguage, GuideSpecialty, TobaLocation, TourPackage } from '../types';
import { formatDateId, formatRupiah, getTodayIso } from '../utils/bookingLogic';
import {
  formatDurationLabel,
  formatPackageDisplayTitle,
  resolvePackageImageUrl,
} from '../utils/packageDisplay';
import { validatePackageForm, validateWhatsApp } from '../utils/validation';
import { GuideAvatar } from './GuideAvatar';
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

const LOCATIONS: TobaLocation[] = [
  'Samosir',
  'Tuktuk',
  'Tomok',
  'Parapat',
  'Balige',
  'Tele & Sipinsur',
];
const CATEGORIES: GuideSpecialty[] = [
  'Budaya Batak',
  'Kuliner Lokal',
  'Wisata Alam',
  'Trekking',
  'Fotografi',
];
const LANGUAGES: GuideLanguage[] = ['Indonesia', 'Inggris', 'Batak'];
const IMAGE_PRESETS = [
  { label: 'Desa Tomok & Huta Siallagan (Samosir)', url: IMG_SAMOSIR_CULTURE },
  { label: 'Senja Semenanjung Tuktuk', url: IMG_TUKTUK_SUNSET },
  { label: 'Danau Sidihoni & Pulau Samosir', url: IMG_SAMOSIR_SIDIHONI },
  { label: 'Tepian Danau Parapat', url: IMG_PARAPAT_LAKE },
  { label: 'Museum TB Silalahi & Balige', url: IMG_BALIGE_HERITAGE },
  { label: 'Tenun Ulos & Budaya Batak', url: IMG_ULOS_KULINER },
  { label: 'Pagi Hutan Pinus Menara Tele', url: IMG_TELE_SIPINSUR },
  { label: 'Bukit Holbung & Efrata', url: IMG_EFRATA_WATERFALL },
  { label: 'Panorama Luas Kaldera Toba', url: HERO_IMAGE },
];

type GuideBookingFilter = 'Semua' | 'Menunggu Konfirmasi' | 'Tiket Aktif' | 'Selesai';

function getMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  return cells;
}

export function GuideDashboard() {
  const {
    state,
    currentUser,
    navigate,
    acceptBooking,
    rejectBooking,
    completeTrip,
    toggleGuideUnavailableDate,
    upsertPackage,
    deletePackage,
    saveGuideProfile,
  } = useApp();

  const [tab, setTab] = useState<'bookings' | 'packages' | 'schedule' | 'profile'>('bookings');
  const [bookingFilter, setBookingFilter] = useState<GuideBookingFilter>('Semua');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reject Booking Modal
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectErr, setRejectErr] = useState('');

  // Package Form Modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgLocation, setPkgLocation] = useState<TobaLocation>('Samosir');
  const [pkgCategory, setPkgCategory] = useState<GuideSpecialty>('Budaya Batak');
  const [pkgPrice, setPkgPrice] = useState(350000);
  const [pkgDuration, setPkgDuration] = useState(4);
  const [pkgDistance, setPkgDistance] = useState(15);
  const [pkgMaxPart, setPkgMaxPart] = useState(4);
  const [pkgMeetingPoint, setPkgMeetingPoint] = useState('');
  const [pkgMeetingDetail, setPkgMeetingDetail] = useState('');
  const [pkgStartTime, setPkgStartTime] = useState('08:30 WIB');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgImageUrl, setPkgImageUrl] = useState(IMG_SAMOSIR_CULTURE);
  const [pkgErrors, setPkgErrors] = useState<Record<string, string>>({});

  // Delete Package Modal
  const [deleteTargetPkg, setDeleteTargetPkg] = useState<TourPackage | null>(null);

  // Calendar month navigation (always defaults to current month)
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
    };
  });

  const guide = state.guides.find((g) => g.id === currentUser?.guideId);

  // Profile Edit State
  const [pName, setPName] = useState(guide?.name ?? '');
  const [pPhone, setPPhone] = useState(guide?.phone ?? '');
  const [pIsWhatsappPublic, setPIsWhatsappPublic] = useState(guide?.isWhatsappPublic ?? false);
  const [pArea, setPArea] = useState(guide?.areaLabel ?? '');
  const [pCert, setPCert] = useState(guide?.certification ?? '');
  const [pBio, setPBio] = useState(guide?.bio ?? '');
  const [pSpecs, setPSpecs] = useState<GuideSpecialty[]>(guide?.specialties ?? ['Budaya Batak']);
  const [pLangs, setPLangs] = useState<GuideLanguage[]>(guide?.languages ?? ['Indonesia']);
  const [pErrors, setPErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!guide) return;
    setPName(guide.name);
    setPPhone(guide.phone);
    setPIsWhatsappPublic(Boolean(guide.isWhatsappPublic));
    setPArea(guide.areaLabel);
    setPCert(guide.certification);
    setPBio(guide.bio);
    setPSpecs(guide.specialties);
    setPLangs(guide.languages);
  }, [guide?.id, guide?.isWhatsappPublic]);

  if (!currentUser || currentUser.role !== 'guide' || !guide) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyStateCard
          title="Silakan masuk menggunakan akun Pemandu (Guide) untuk mengakses dashboard ini."
          description="Kelola permintaan pemesanan, kalender ketersediaan, paket wisata, dan profil publik pemandu Anda."
          icon={<User className="w-5 h-5" />}
          actionLabel="Masuk Akun"
          onAction={() => navigate('auth', { authTab: 'login' })}
        />
      </div>
    );
  }

  const guideBookings = state.bookings.filter((b) => b.guideId === guide.id);
  const guidePackages = state.packages.filter((p) => p.guideId === guide.id);
  const guideReviews = state.reviews.filter((r) => r.guideId === guide.id);

  const incomingBookings = guideBookings.filter((b) => b.status === 'Menunggu Konfirmasi Guide');
  const activeBookings = guideBookings.filter((b) => b.status === 'Tiket Aktif · Lunas');
  const completedBookings = guideBookings.filter((b) => b.status === 'Selesai');
  const totalRevenue = guideBookings
    .filter((b) => b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai')
    .reduce((sum, b) => sum + (b.guidePayoutAmount ?? (b.packagePrice - Math.round(b.packagePrice * 0.10))), 0);

  const filteredGuideBookings = guideBookings.filter((b) => {
    if (bookingFilter === 'Semua') return true;
    if (bookingFilter === 'Menunggu Konfirmasi') {
      return b.status === 'Menunggu Konfirmasi Guide';
    }
    if (bookingFilter === 'Tiket Aktif') return b.status === 'Tiket Aktif · Lunas';
    return b.status === 'Selesai';
  });

  const sortedBlockedDates = [...guide.unavailableDates].sort();

  const openAddPackage = () => {
    setEditingPkgId(null);
    setPkgTitle('');
    setPkgLocation(guide.location);
    setPkgCategory(guide.specialties[0] ?? 'Budaya Batak');
    setPkgPrice(350000);
    setPkgDuration(4);
    setPkgDistance(15);
    setPkgMaxPart(4);
    setPkgMeetingPoint('');
    setPkgMeetingDetail('');
    setPkgStartTime('08:30 WIB');
    setPkgDesc('');
    setPkgImageUrl(IMG_SAMOSIR_CULTURE);
    setPkgErrors({});
    setPkgModalOpen(true);
  };

  const openEditPackage = (pkg: TourPackage) => {
    setEditingPkgId(pkg.id);
    setPkgTitle(pkg.title);
    setPkgLocation(pkg.location);
    setPkgCategory(pkg.category);
    setPkgPrice(pkg.price);
    setPkgDuration(pkg.durationHours);
    setPkgDistance(pkg.distanceKm);
    setPkgMaxPart(pkg.maxParticipants);
    setPkgMeetingPoint(pkg.meetingPoint);
    setPkgMeetingDetail(pkg.meetingPointDetail);
    setPkgStartTime(pkg.startTime);
    setPkgDesc(pkg.shortDescription);
    setPkgImageUrl(resolvePackageImageUrl(pkg));
    setPkgErrors({});
    setPkgModalOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errs = validatePackageForm({
      title: pkgTitle,
      location: pkgLocation,
      category: pkgCategory,
      price: pkgPrice,
      durationHours: pkgDuration,
      distanceKm: pkgDistance,
      maxParticipants: pkgMaxPart,
      meetingPoint: pkgMeetingPoint,
      meetingPointDetail: pkgMeetingDetail,
      startTime: pkgStartTime,
      shortDescription: pkgDesc,
    });
    setPkgErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const existing = editingPkgId ? guidePackages.find((p) => p.id === editingPkgId) : undefined;
    setIsSubmitting(true);
    try {
      const saveResult = await upsertPackage(
        guide.id,
        {
          title: pkgTitle.trim(),
          location: pkgLocation,
          category: pkgCategory,
          price: Number(pkgPrice),
          durationHours: Number(pkgDuration),
          distanceKm: Number(pkgDistance),
          maxParticipants: Number(pkgMaxPart),
          meetingPoint: pkgMeetingPoint.trim(),
          meetingPointDetail: pkgMeetingDetail.trim(),
          startTime: pkgStartTime.trim(),
          shortDescription: pkgDesc.trim(),
          itinerary: existing?.itinerary ?? [
            `${pkgStartTime} — Kumpul di ${pkgMeetingPoint.trim()}`,
            'Eksplorasi destinasi utama bersama pemandu lokal',
            'Tur selesai & rekomendasi kuliner setempat',
          ],
          includes: existing?.includes ?? [
            `Pemandu lokal terverifikasi (${pkgDuration} jam)`,
            'Pendampingan narasi & dokumentasi foto',
          ],
          excludes: existing?.excludes ?? [
            'Tiket masuk destinasi wisata',
            'Transportasi pribadi & makan siang',
          ],
          imageUrl: pkgImageUrl,
          isFeatured: existing?.isFeatured ?? false,
        },
        editingPkgId ?? undefined
      );
      if (saveResult.ok) setPkgModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await rejectBooking(rejectTargetId, rejectReason);
      if (!res.ok && res.error) {
        setRejectErr(res.error);
        return;
      }
      setRejectTargetId(null);
      setRejectReason('');
      setRejectErr('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errs: Record<string, string> = {};
    if (!pName.trim() || pName.trim().length < 3) errs.name = 'Nama lengkap minimal 3 karakter.';
    const phoneErr = validateWhatsApp(pPhone);
    if (phoneErr) errs.phone = phoneErr;
    if (!pArea.trim()) errs.areaLabel = 'Area layanan wajib diisi.';
    if (!pBio.trim() || pBio.trim().length < 20) errs.bio = 'Bio minimal 20 karakter.';
    if (pSpecs.length === 0) errs.specialties = 'Pilih minimal 1 spesialisasi.';
    if (pLangs.length === 0) errs.languages = 'Pilih minimal 1 bahasa.';
    setPErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      await saveGuideProfile(guide.id, {
        name: pName.trim(),
        phone: pPhone.trim(),
        isWhatsappPublic: pIsWhatsappPublic,
        areaLabel: pArea.trim(),
        bio: pBio.trim(),
        certification: pCert.trim(),
        specialties: pSpecs,
        languages: pLangs,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const calCells = getMonthGrid(calMonth.year, calMonth.month);
  const todayIso = getTodayIso();

  const navItems: {
    key: 'bookings' | 'packages' | 'schedule' | 'profile';
    label: string;
    count?: number;
    icon: typeof ClipboardList;
  }[] = [
    { key: 'bookings', label: 'Pesanan & Riwayat', count: guideBookings.length, icon: ClipboardList },
    { key: 'packages', label: 'Paket Wisata', count: guidePackages.length, icon: Package },
    { key: 'schedule', label: 'Jadwal Guide', icon: Calendar },
    { key: 'profile', label: 'Profil & Ulasan', count: guideReviews.length, icon: User },
  ];

  const bookingFilters: { key: GuideBookingFilter; label: string; count: number }[] = [
    { key: 'Semua', label: 'Semua', count: guideBookings.length },
    {
      key: 'Menunggu Konfirmasi',
      label: 'Menunggu Konfirmasi',
      count: incomingBookings.length,
    },
    { key: 'Tiket Aktif', label: 'Tiket Aktif', count: activeBookings.length },
    { key: 'Selesai', label: 'Selesai', count: completedBookings.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Sticky Guide Workspace Rail */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          <CursorSpotlightCard
            lift={false}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <GuideAvatar
                name={guide.name}
                verified={guide.verificationStatus === 'Terverifikasi'}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F7774]">
                  Pemandu Lokal
                </p>
                <h1 className="font-editorial text-lg font-semibold text-[#153B46] leading-snug mt-0.5">
                  {guide.name}
                </h1>
                <p className="text-xs text-[#526063] mt-0.5 truncate">{guide.areaLabel}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <StatusBadge status={guide.verificationStatus} />
              <span className="text-xs font-semibold text-[#153B46] tabular-nums">
                ★ {guide.rating.toFixed(1)} ({guide.reviewCount})
              </span>
            </div>

            <nav
              className="grid grid-cols-2 lg:grid-cols-1 gap-1.5 pt-3 border-t border-[#E2D9C8]"
              aria-label="Menu Dashboard Pemandu"
            >
              {navItems.map((item) => {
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
                onClick={openAddPackage}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Paket Baru</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('guide-profile', { guideId: guide.id })}
                className="w-full py-2 px-4 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat Profil Publik Saya</span>
              </button>
            </div>
          </CursorSpotlightCard>

          {/* Schedule Summary Card */}
          <CursorSpotlightCard
            lift={false}
            className="bg-[#EDF5F4] border border-[#BFDCD9] rounded-2xl p-5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D5451]">
                <CalendarOff className="w-3.5 h-3.5" />
                <span>Status Jadwal</span>
              </span>
              <span className="text-xs font-bold text-[#1D5451] tabular-nums">
                {sortedBlockedDates.length} Blokir
              </span>
            </div>
            <p className="text-xs text-[#202A2C] leading-relaxed">
              {sortedBlockedDates.length === 0
                ? 'Semua tanggal ke depan saat ini terbuka untuk pemesanan wisatawan.'
                : `Ada ${sortedBlockedDates.length} tanggal yang Anda blokir di kalender ketersediaan.`}
            </p>
            <button
              type="button"
              onClick={() => setTab('schedule')}
              className="text-xs font-semibold text-[#1D5451] hover:underline cursor-pointer"
            >
              Atur Kalender Ketersediaan →
            </button>
          </CursorSpotlightCard>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 space-y-6">
          {guide.verificationStatus === 'Menunggu Verifikasi' && (
            <div className="bg-[#FDF6EA] border border-[#EAD4AD] rounded-2xl p-4 text-sm text-[#8A5612]">
              Akun pemandu Anda sedang berstatus{' '}
              <span className="font-bold">Menunggu Verifikasi Admin</span>. Paket wisata Anda akan
              tampil di katalog publik setelah Admin menyetujui pendaftaran Anda.
            </div>
          )}

          {guide.verificationStatus === 'Ditolak' && (
            <div className="bg-[#FBF0EF] border border-[#E8C2BF] rounded-2xl p-4 text-sm text-[#8E2B24]">
              Pengajuan verifikasi pemandu ditolak oleh Admin. Alasan:{' '}
              <span className="font-semibold">{guide.rejectionReason}</span>
            </div>
          )}

          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Pesanan Masuk</span>
                <Clock className="w-4 h-4 text-[#8A5612]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {incomingBookings.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Menunggu konfirmasi</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Perjalanan Aktif</span>
                <CheckCircle2 className="w-4 h-4 text-[#315B48]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {activeBookings.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Tiket lunas siap jalan</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Pendapatan Paket</span>
                <Wallet className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {formatRupiah(totalRevenue)}
              </p>
              <p className="text-xs text-[#526063] mt-1">Dari tiket lunas &amp; selesai</p>
            </CursorSpotlightCard>

            <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Rating Rata-rata</span>
                <Star className="w-4 h-4 text-[#B99A62] fill-[#B99A62]" />
              </div>
              <p className="font-editorial text-3xl font-semibold text-[#153B46] tabular-nums mt-2">
                {guide.rating.toFixed(1)}
              </p>
              <p className="text-xs text-[#526063] mt-1 tabular-nums">
                {guide.reviewCount} ulasan wisatawan
              </p>
            </CursorSpotlightCard>
          </div>

          <PageTransitionShell transitionKey={tab}>
            {/* TAB 1: LOG PEMESANAN & RIWAYAT */}
            {tab === 'bookings' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                      Log Pemesanan &amp; Riwayat
                    </h2>
                    <p className="text-xs text-[#526063] mt-0.5">
                      Konfirmasi permintaan baru dan tandai perjalanan selesai setelah tur berakhir.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-1 bg-[#FCFBF8] border border-[#E2D9C8] rounded-xl">
                    {bookingFilters.map((f) => {
                      const active = bookingFilter === f.key;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setBookingFilter(f.key)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[#2F7774] text-[#FCFBF8]'
                              : 'text-[#526063] hover:text-[#153B46] hover:bg-[#F6F3EC]'
                          }`}
                        >
                          {f.label} ({f.count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {filteredGuideBookings.length === 0 ? (
                  <EmptyStateCard
                    title={`Belum ada pemesanan pada filter "${bookingFilter}".`}
                    description="Permintaan pemesanan baru dari wisatawan akan muncul di daftar ini untuk Anda konfirmasi."
                    icon={<ClipboardList className="w-5 h-5" />}
                  />
                ) : (
                  <div className="space-y-4">
                    {filteredGuideBookings.map((b, idx) => {
                      const pkg = state.packages.find((p) => p.id === b.packageId);
                      const displayTitle = pkg ? formatPackageDisplayTitle(pkg) : b.packageTitle;
                      const thumbSrc = pkg
                        ? resolvePackageImageUrl(pkg)
                        : '/images/real-hero-toba.jpg';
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
                                {formatRupiah(b.guidePayoutAmount ?? (b.packagePrice - Math.round(b.packagePrice * 0.10)))}
                              </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 pt-3 border-t border-[#E2D9C8]">
                              <div className="sm:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#EDE6D6] shrink-0">
                                <ImageWithFallback
                                  src={thumbSrc}
                                  alt={displayTitle}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </div>

                              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                <div>
                                  <p className="font-bold text-[#153B46] leading-snug">
                                    {displayTitle}
                                  </p>
                                  <p className="text-xs text-[#526063] mt-1">
                                    Wisatawan:{' '}
                                    <span className="font-semibold text-[#153B46]">
                                      {b.touristName}
                                    </span>{' '}
                                    ({b.touristPhone})
                                  </p>
                                </div>
                                <div className="text-xs text-[#526063] space-y-1">
                                  <p>
                                    Tanggal:{' '}
                                    <span className="font-semibold text-[#153B46]">
                                      {formatDateId(b.travelDate)}
                                    </span>
                                  </p>
                                  <p>
                                    Jam Mulai:{' '}
                                    <span className="font-semibold text-[#153B46]">
                                      {b.startTime}
                                    </span>
                                  </p>
                                </div>
                                <div className="text-xs text-[#526063] space-y-1">
                                  <p className="tabular-nums">
                                    Jumlah Peserta: {b.participants} orang
                                  </p>
                                  {b.notes && (
                                    <p className="italic text-[#526063]">Catatan: "{b.notes}"</p>
                                  )}
                                </div>
                              </div>
                            </div>

                            {b.status === 'Menunggu Konfirmasi Guide' && (
                              <div className="pt-3 border-t border-[#E2D9C8] flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => acceptBooking(b.id)}
                                  className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
                                >
                                  Terima Pesanan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTargetId(b.id);
                                    setRejectReason('');
                                    setRejectErr('');
                                  }}
                                  className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                                >
                                  Tolak Pesanan
                                </button>
                              </div>
                            )}

                            {b.status === 'Tiket Aktif · Lunas' && (
                              <div className="pt-3 border-t border-[#E2D9C8] flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-medium text-[#224D3A]">
                                  Pembayaran sudah lunas diverifikasi Admin. Siap berangkat!
                                </span>
                                <button
                                  type="button"
                                  onClick={() => completeTrip(b.id)}
                                  className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
                                >
                                  Tandai Perjalanan Selesai
                                </button>
                              </div>
                            )}
                          </CursorSpotlightCard>
                        </ScrollReveal>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: KELOLA PAKET WISATA */}
            {tab === 'packages' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                      Kelola Paket Wisata Anda
                    </h2>
                    <p className="text-xs text-[#526063] mt-0.5">
                      Tambah, ubah foto sampul, tarif, durasi, atau titik kumpul paket wisata Anda.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddPackage}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Paket Baru</span>
                  </button>
                </div>

                {guidePackages.length === 0 ? (
                  <EmptyStateCard
                    title="Anda belum memiliki paket wisata."
                    description="Klik Tambah Paket Baru untuk mulai menawarkan pengalaman lokal Danau Toba kepada wisatawan."
                    icon={<Package className="w-5 h-5" />}
                    actionLabel="Tambah Paket Baru"
                    onAction={openAddPackage}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {guidePackages.map((pkg, idx) => (
                      <ScrollReveal key={pkg.id} delayMs={Math.min(idx * 50, 200)}>
                        <CursorSpotlightCard className="group bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden flex flex-col justify-between h-full">
                          <div>
                            <div className="relative aspect-[16/9] bg-[#EDE6D6] overflow-hidden">
                              <ImageWithFallback
                                src={resolvePackageImageUrl(pkg)}
                                alt={formatPackageDisplayTitle(pkg)}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#153B46]/65 via-transparent to-transparent" />
                              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-[#FCFBF8]">
                                <span className="inline-flex items-center gap-1 text-xs font-medium">
                                  <MapPin className="w-3.5 h-3.5 text-[#E7DDCC]" />
                                  {pkg.location} · {pkg.category}
                                </span>
                                <span className="text-sm font-bold tabular-nums bg-[#153B46]/80 px-2.5 py-1 rounded-lg">
                                  {formatRupiah(pkg.price)}
                                </span>
                              </div>
                            </div>

                            <div className="p-5 space-y-2">
                              <h3 className="text-base font-bold text-[#153B46] leading-snug">
                                {formatPackageDisplayTitle(pkg)}
                              </h3>
                              <p className="text-xs text-[#526063] line-clamp-2 leading-relaxed">
                                {pkg.shortDescription}
                              </p>
                              <p className="text-xs text-[#526063] tabular-nums pt-1">
                                {formatDurationLabel(pkg.durationHours)} · {pkg.distanceKm} km · Maks{' '}
                                {pkg.maxParticipants} peserta · Kumpul: {pkg.meetingPoint}
                              </p>
                            </div>
                          </div>

                          <div className="px-5 py-3.5 border-t border-[#E2D9C8] bg-[#F6F3EC]/50 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => navigate('package-detail', { packageId: pkg.id })}
                              className="text-xs font-semibold text-[#2F7774] hover:text-[#153B46] hover:underline cursor-pointer"
                            >
                              Pratinjau Halaman
                            </button>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditPackage(pkg)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#153B46] bg-[#FCFBF8] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Ubah</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTargetPkg(pkg)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>
                        </CursorSpotlightCard>
                      </ScrollReveal>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: JADWAL GUIDE (INTERACTIVE MONTHLY CALENDAR + BLOCKED SUMMARY) */}
            {tab === 'schedule' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-5">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                      Kalender Ketersediaan Jadwal
                    </h2>
                    <p className="text-xs text-[#526063] mt-1">
                      Klik tanggal untuk mengubah status{' '}
                      <span className="font-semibold text-[#224D3A]">Tersedia</span> atau{' '}
                      <span className="font-semibold text-[#8E2B24]">Tidak Tersedia</span>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl px-4 py-2.5">
                    <div className="flex flex-wrap gap-4 text-xs text-[#526063]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded bg-[#EAF2ED] border border-[#C2D8CC] inline-block" />
                        <span>Tersedia</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded bg-[#FBF0EF] border border-[#E8C2BF] inline-block" />
                        <span>Diblokir</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCalMonth((prev) =>
                            prev.month === 0
                              ? { year: prev.year - 1, month: 11 }
                              : { year: prev.year, month: prev.month - 1 }
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-[#153B46] bg-[#FCFBF8] border border-[#D8CEB8] rounded-lg hover:bg-[#E7DDCC] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        ← Bulan Lalu
                      </button>
                      <span className="text-sm font-bold text-[#153B46] min-w-[130px] text-center whitespace-nowrap">
                        {monthNames[calMonth.month]} {calMonth.year}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCalMonth((prev) =>
                            prev.month === 11
                              ? { year: prev.year + 1, month: 0 }
                              : { year: prev.year, month: prev.month + 1 }
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-[#153B46] bg-[#FCFBF8] border border-[#D8CEB8] rounded-lg hover:bg-[#E7DDCC] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Bulan Depan →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2 text-center">
                    {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                      <div key={day} className="text-xs font-semibold text-[#526063] py-1">
                        {day}
                      </div>
                    ))}
                    {calCells.map((dateStr, idx) => {
                      if (!dateStr) return <div key={`empty-${idx}`} />;
                      const isPast = dateStr < todayIso;
                      const isUnavailable = guide.unavailableDates.includes(dateStr);
                      const dayNum = Number(dateStr.split('-')[2]);

                      return (
                        <button
                          key={dateStr}
                          type="button"
                          disabled={isPast}
                          onClick={() => toggleGuideUnavailableDate(guide.id, dateStr)}
                          aria-label={`${formatDateId(dateStr)} ${
                            isUnavailable ? 'Tidak Tersedia' : 'Tersedia'
                          }`}
                          className={`py-2.5 px-1 rounded-xl border text-xs font-semibold tabular-nums transition-all ${
                            isPast
                              ? 'bg-[#F6F3EC]/50 text-[#526063]/40 border-[#E2D9C8]/50 cursor-not-allowed'
                              : isUnavailable
                              ? 'bg-[#FBF0EF] text-[#8E2B24] border-[#E8C2BF] hover:bg-[#F5DFDD] active:scale-[0.97] cursor-pointer'
                              : 'bg-[#EAF2ED] text-[#224D3A] border-[#C2D8CC] hover:bg-[#DCE9E1] active:scale-[0.97] cursor-pointer'
                          }`}
                        >
                          <span className="block">{dayNum}</span>
                          {!isPast && (
                            <span className="block text-[10px] font-normal mt-0.5">
                              {isUnavailable ? 'Penuh' : 'Buka'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <CursorSpotlightCard
                  lift={false}
                  className="xl:col-span-4 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-4"
                >
                  <div>
                    <h3 className="font-editorial text-base font-semibold text-[#153B46]">
                      Tanggal Diblokir ({sortedBlockedDates.length})
                    </h3>
                    <p className="text-xs text-[#526063] mt-1">
                      Tanggal terblokir otomatis mencegah wisatawan memilih hari tersebut saat
                      pemesanan.
                    </p>
                  </div>

                  {sortedBlockedDates.length === 0 ? (
                    <p className="text-xs text-[#526063] bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4">
                      Belum ada tanggal yang diblokir. Klik tanggal mana pun di kalender untuk
                      menandai jadwal penuh.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                      {sortedBlockedDates.map((d) => (
                        <li
                          key={d}
                          className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FBF0EF] border border-[#E8C2BF] rounded-xl text-xs"
                        >
                          <span className="font-medium text-[#8E2B24] tabular-nums">
                            {formatDateId(d)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleGuideUnavailableDate(guide.id, d)}
                            className="text-xs font-semibold text-[#153B46] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Buka
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CursorSpotlightCard>
              </div>
            )}

            {/* TAB 4: PROFIL & ULASAN */}
            {tab === 'profile' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveProfile}
                  noValidate
                  className="xl:col-span-7 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Kelola Profil Pemandu
                  </h2>
                  <GorgaDivider tone="warm" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="gp-name" className="block text-xs font-semibold text-[#153B46] mb-1">
                        Nama Lengkap
                      </label>
                      <input
                        id="gp-name"
                        type="text"
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                      />
                      {pErrors.name && <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.name}</p>}
                    </div>
                    <div>
                      <label htmlFor="gp-phone" className="block text-xs font-semibold text-[#153B46] mb-1">
                        Nomor WhatsApp (+62)
                      </label>
                      <input
                        id="gp-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+62 812 3456 7890"
                        value={pPhone}
                        onChange={(e) => setPPhone(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                      />
                      {pErrors.phone && (
                        <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.phone}</p>
                      )}
                      <p className="mt-1 text-[11px] leading-relaxed text-[#526063]">Boleh masukkan 08… atau +62 8…. Nomor yang dibagikan ke publik akan ditampilkan dalam format +62.</p>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 rounded-xl border border-[#BFDCD9] bg-[#EDF5F4] px-4 py-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pIsWhatsappPublic}
                      onChange={(event) => setPIsWhatsappPublic(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#2F7774]"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#153B46]">Tampilkan nomor WhatsApp di profil publik</span>
                      <span className="block mt-1 text-[11px] leading-relaxed text-[#526063]">Aktifkan hanya jika Anda bersedia dihubungi calon wisatawan. Anda dapat mematikan pengaturan ini kapan saja; nomor tidak dibuka untuk Guide yang belum memberi izin.</span>
                    </span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="gp-area" className="block text-xs font-semibold text-[#153B46] mb-1">
                        Label Area Layanan
                      </label>
                      <input
                        id="gp-area"
                        type="text"
                        value={pArea}
                        onChange={(e) => setPArea(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                      />
                      {pErrors.areaLabel && (
                        <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.areaLabel}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="gp-cert" className="block text-xs font-semibold text-[#153B46] mb-1">
                        Sertifikasi Lokal
                      </label>
                      <input
                        id="gp-cert"
                        type="text"
                        value={pCert}
                        onChange={(e) => setPCert(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gp-bio" className="block text-xs font-semibold text-[#153B46] mb-1">
                      Biografi Singkat
                    </label>
                    <textarea
                      id="gp-bio"
                      rows={4}
                      value={pBio}
                      onChange={(e) => setPBio(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                    />
                    {pErrors.bio && <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.bio}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-xs font-semibold text-[#153B46] mb-1.5">
                        Spesialisasi
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((spec) => {
                          const selected = pSpecs.includes(spec);
                          return (
                            <button
                              key={spec}
                              type="button"
                              onClick={() =>
                                setPSpecs((prev) =>
                                  prev.includes(spec)
                                    ? prev.filter((x) => x !== spec)
                                    : [...prev, spec]
                                )
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[#E5F1EF] text-[#1D5451] border-[#2F7774] font-semibold'
                                  : 'bg-[#F6F3EC] text-[#526063] border-[#D8CEB8] hover:border-[#2F7774]/40'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                              <span>{spec}</span>
                            </button>
                          );
                        })}
                      </div>
                      {pErrors.specialties && (
                        <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.specialties}</p>
                      )}
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#153B46] mb-1.5">
                        Bahasa
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {LANGUAGES.map((lang) => {
                          const selected = pLangs.includes(lang);
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() =>
                                setPLangs((prev) =>
                                  prev.includes(lang)
                                    ? prev.filter((x) => x !== lang)
                                    : [...prev, lang]
                                )
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                                selected
                                  ? 'bg-[#E5F1EF] text-[#1D5451] border-[#2F7774] font-semibold'
                                  : 'bg-[#F6F3EC] text-[#526063] border-[#D8CEB8] hover:border-[#2F7774]/40'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                              <span>{lang}</span>
                            </button>
                          );
                        })}
                      </div>
                      {pErrors.languages && (
                        <p className="mt-1 text-xs text-[#8E2B24]">{pErrors.languages}</p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer transition-all"
                  >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                  </button>
                </form>

                <div className="xl:col-span-5 space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                    Ulasan Wisatawan ({guideReviews.length})
                  </h2>
                  {guideReviews.length === 0 ? (
                    <EmptyStateCard
                      title="Belum ada ulasan dari wisatawan."
                      description="Ulasan terverifikasi akan tampil di sini setelah wisatawan menyelesaikan perjalanan bersama Anda."
                      icon={<Star className="w-5 h-5" />}
                    />
                  ) : (
                    guideReviews.map((r, idx) => {
                      const matchedPkg = state.packages.find((p) => p.id === r.packageId);
                      const displayTitle = matchedPkg
                        ? formatPackageDisplayTitle(matchedPkg)
                        : r.packageTitle;
                      return (
                        <ScrollReveal key={r.id} delayMs={Math.min(idx * 45, 180)}>
                          <CursorSpotlightCard
                            lift={false}
                            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-4 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-bold text-[#153B46]">{r.touristName}</p>
                              <span className="text-xs font-bold text-[#B99A62] tabular-nums">
                                ★ {r.rating}/5
                              </span>
                            </div>
                            <p className="text-xs text-[#526063]">{displayTitle}</p>
                            <p className="text-sm text-[#202A2C] leading-relaxed">{r.comment}</p>
                          </CursorSpotlightCard>
                        </ScrollReveal>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </PageTransitionShell>
        </div>
      </div>

      {/* REJECT BOOKING MODAL */}
      <EditorialModal
        open={Boolean(rejectTargetId)}
        onClose={() => setRejectTargetId(null)}
        labelledBy="reject-booking-title"
      >
        <form
          onSubmit={handleRejectSubmit}
          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl"
        >
          <h3
            id="reject-booking-title"
            className="font-editorial text-lg font-semibold text-[#153B46]"
          >
            Tolak Permintaan Pesanan
          </h3>
          <p className="text-xs text-[#526063]">
            Wisatawan tidak akan ditagih biaya apa pun. Wajib tuliskan alasan penolakan yang jelas.
          </p>
          <div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Jadwal pada tanggal tersebut bentrok dengan perjalanan lain."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
            {rejectErr && <p className="mt-1 text-xs text-[#8E2B24]">{rejectErr}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTargetId(null)}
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

      {/* ADD / EDIT PACKAGE MODAL */}
      <EditorialModal
        open={pkgModalOpen}
        onClose={() => setPkgModalOpen(false)}
        labelledBy="pkg-modal-title"
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={handleSavePackage}
          noValidate
          className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between gap-3">
            <h3
              id="pkg-modal-title"
              className="font-editorial text-lg font-semibold text-[#153B46]"
            >
              {editingPkgId ? 'Ubah Paket Wisata' : 'Tambah Paket Wisata Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setPkgModalOpen(false)}
              aria-label="Tutup modal paket"
              className="p-1.5 rounded-lg text-[#526063] hover:text-[#153B46] hover:bg-[#F6F3EC] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="pkg-title" className="block text-xs font-semibold text-[#153B46] mb-1">
                Judul Paket
              </label>
              <input
                id="pkg-title"
                type="text"
                value={pkgTitle}
                onChange={(e) => setPkgTitle(e.target.value)}
                placeholder="Contoh: Eksplorasi Pagi Bukit Beta & Tuktuk"
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {pkgErrors.title && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.title}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-loc" className="block text-xs font-semibold text-[#153B46] mb-1">
                Lokasi
              </label>
              <select
                id="pkg-loc"
                value={pkgLocation}
                onChange={(e) => setPkgLocation(e.target.value as TobaLocation)}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pkg-cat" className="block text-xs font-semibold text-[#153B46] mb-1">
                Kategori
              </label>
              <select
                id="pkg-cat"
                value={pkgCategory}
                onChange={(e) => setPkgCategory(e.target.value as GuideSpecialty)}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pkg-price" className="block text-xs font-semibold text-[#153B46] mb-1">
                Harga Paket (Rp)
              </label>
              <input
                id="pkg-price"
                type="number"
                step={5000}
                value={pkgPrice}
                onChange={(e) => setPkgPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums"
              />
              {pkgErrors.price && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.price}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-start" className="block text-xs font-semibold text-[#153B46] mb-1">
                Jam Mulai Standar
              </label>
              <input
                id="pkg-start"
                type="text"
                value={pkgStartTime}
                onChange={(e) => setPkgStartTime(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {pkgErrors.startTime && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.startTime}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-dur" className="block text-xs font-semibold text-[#153B46] mb-1">
                Durasi (Jam)
              </label>
              <input
                id="pkg-dur"
                type="number"
                step={0.5}
                value={pkgDuration}
                onChange={(e) => setPkgDuration(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums"
              />
              {pkgErrors.durationHours && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.durationHours}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-dist" className="block text-xs font-semibold text-[#153B46] mb-1">
                Estimasi Jarak (km)
              </label>
              <input
                id="pkg-dist"
                type="number"
                value={pkgDistance}
                onChange={(e) => setPkgDistance(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums"
              />
              {pkgErrors.distanceKm && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.distanceKm}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-max" className="block text-xs font-semibold text-[#153B46] mb-1">
                Maksimal Peserta
              </label>
              <input
                id="pkg-max"
                type="number"
                value={pkgMaxPart}
                onChange={(e) => setPkgMaxPart(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums"
              />
              {pkgErrors.maxParticipants && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.maxParticipants}</p>
              )}
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label htmlFor="pkg-img" className="block text-xs font-semibold text-[#153B46] mb-1">
                  Foto Sampul Paket
                </label>
                <select
                  id="pkg-img"
                  value={pkgImageUrl}
                  onChange={(e) => setPkgImageUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                >
                  {IMAGE_PRESETS.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-16 aspect-[4/3] rounded-lg overflow-hidden border border-[#D8CEB8] bg-[#EDE6D6] shrink-0">
                <ImageWithFallback
                  src={pkgImageUrl}
                  alt="Preview sampul paket"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pkg-mp" className="block text-xs font-semibold text-[#153B46] mb-1">
                Titik Kumpul
              </label>
              <input
                id="pkg-mp"
                type="text"
                value={pkgMeetingPoint}
                onChange={(e) => setPkgMeetingPoint(e.target.value)}
                placeholder="Contoh: Pelabuhan Tomok"
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {pkgErrors.meetingPoint && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.meetingPoint}</p>
              )}
            </div>

            <div>
              <label htmlFor="pkg-mpd" className="block text-xs font-semibold text-[#153B46] mb-1">
                Detail Alamat Titik Kumpul
              </label>
              <input
                id="pkg-mpd"
                type="text"
                value={pkgMeetingDetail}
                onChange={(e) => setPkgMeetingDetail(e.target.value)}
                placeholder="Patokan spesifik tempat bertemu"
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {pkgErrors.meetingPointDetail && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.meetingPointDetail}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pkg-desc" className="block text-xs font-semibold text-[#153B46] mb-1">
                Deskripsi Singkat Paket
              </label>
              <textarea
                id="pkg-desc"
                rows={3}
                value={pkgDesc}
                onChange={(e) => setPkgDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {pkgErrors.shortDescription && (
                <p className="mt-1 text-xs text-[#8E2B24]">{pkgErrors.shortDescription}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPkgModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl cursor-pointer"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : editingPkgId
                ? 'Simpan Perubahan'
                : 'Publikasikan Paket'}
            </button>
          </div>
        </form>
      </EditorialModal>

      {/* DELETE PACKAGE CONFIRM MODAL */}
      <EditorialModal
        open={Boolean(deleteTargetPkg)}
        onClose={() => setDeleteTargetPkg(null)}
        labelledBy="del-pkg-title"
      >
        {deleteTargetPkg && (
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl w-full p-6 space-y-4 shadow-xl">
            <h3 id="del-pkg-title" className="font-editorial text-lg font-semibold text-[#153B46]">
              Hapus Paket Wisata?
            </h3>
            <p className="text-sm text-[#526063]">
              Anda akan menghapus paket{' '}
              <span className="font-bold text-[#153B46]">
                {formatPackageDisplayTitle(deleteTargetPkg)}
              </span>{' '}
              dari katalog publik.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetPkg(null)}
                className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePackage(deleteTargetPkg.id);
                  setDeleteTargetPkg(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] rounded-xl cursor-pointer"
              >
                Ya, Hapus Paket
              </button>
            </div>
          </div>
        )}
      </EditorialModal>
    </div>
  );
}
