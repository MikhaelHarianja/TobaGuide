import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Package,
  Plus,
  Star,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  HERO_IMAGE,
  IMG_BALIGE_HERITAGE,
  IMG_EFRATA_WATERFALL,
  IMG_SAMOSIR_CULTURE,
  IMG_TELE_SIPINSUR,
} from '../data/seedData';
import type { GuideLanguage, GuideSpecialty, TobaLocation, TourPackage } from '../types';
import { formatDateId, formatRupiah, getTodayIso } from '../utils/bookingLogic';
import { validatePackageForm, validateWhatsApp } from '../utils/validation';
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
  { label: 'Rumah Bolon & Budaya Samosir', url: IMG_SAMOSIR_CULTURE },
  { label: 'Panorama Danau Toba', url: HERO_IMAGE },
  { label: 'Dataran Tinggi Tele & Sipinsur', url: IMG_TELE_SIPINSUR },
  { label: 'Air Terjun Efrata & Alam', url: IMG_EFRATA_WATERFALL },
  { label: 'Tenun Ulos & Balige', url: IMG_BALIGE_HERITAGE },
];

function getMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1).getDay(); // 0=Sun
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

  // Calendar month navigation
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>({
    year: 2026,
    month: 10, // November 2026 (0-indexed)
  });

  const guide = state.guides.find((g) => g.id === currentUser?.guideId);

  // Profile Edit State
  const [pName, setPName] = useState(guide?.name ?? '');
  const [pPhone, setPPhone] = useState(guide?.phone ?? '');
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
    setPArea(guide.areaLabel);
    setPCert(guide.certification);
    setPBio(guide.bio);
    setPSpecs(guide.specialties);
    setPLangs(guide.languages);
  }, [guide?.id]);

  if (!currentUser || currentUser.role !== 'guide' || !guide) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">
          Silakan masuk menggunakan akun Pemandu (Guide) untuk mengakses dashboard ini.
        </p>
        <button
          type="button"
          onClick={() => navigate('auth', { authTab: 'login' })}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
        >
          Masuk Akun
        </button>
      </div>
    );
  }

  const guideBookings = state.bookings.filter((b) => b.guideId === guide.id);
  const guidePackages = state.packages.filter((p) => p.guideId === guide.id);
  const guideReviews = state.reviews.filter((r) => r.guideId === guide.id);

  const incomingBookings = guideBookings.filter((b) => b.status === 'Menunggu Konfirmasi Guide');
  const activeBookings = guideBookings.filter((b) => b.status === 'Tiket Aktif · Lunas');
  const totalRevenue = guideBookings
    .filter((b) => b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai')
    .reduce((sum, b) => sum + b.packagePrice, 0);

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
    setPkgImageUrl(pkg.imageUrl);
    setPkgErrors({});
    setPkgModalOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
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
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetId) return;
    const res = await rejectBooking(rejectTargetId, rejectReason);
    if (!res.ok && res.error) {
      setRejectErr(res.error);
      return;
    }
    setRejectTargetId(null);
    setRejectReason('');
    setRejectErr('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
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

    await saveGuideProfile(guide.id, {
      name: pName.trim(),
      phone: pPhone.trim(),
      areaLabel: pArea.trim(),
      bio: pBio.trim(),
      certification: pCert.trim(),
      specialties: pSpecs,
      languages: pLangs,
    });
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Verification Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0077C8]">Dashboard Pemandu Wisata</p>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">{guide.name}</h1>
            <StatusBadge status={guide.verificationStatus} />
          </div>
          <p className="text-sm text-slate-600 mt-1">{guide.areaLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('guide-profile', { guideId: guide.id })}
          className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B3B60] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Lihat Profil Publik Saya
        </button>
      </div>

      {guide.verificationStatus === 'Menunggu Verifikasi' && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
          Akun pemandu Anda sedang berstatus <span className="font-bold">Menunggu Verifikasi Admin</span>.
          Paket wisata Anda akan tampil di katalog publik setelah Admin menyetujui pendaftaran Anda.
        </div>
      )}

      {guide.verificationStatus === 'Ditolak' && (
        <div className="mb-6 bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-900">
          Pengajuan verifikasi pemandu ditolak oleh Admin. Alasan:{' '}
          <span className="font-semibold">{guide.rejectionReason}</span>
        </div>
      )}

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pesanan Masuk</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {incomingBookings.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Menunggu konfirmasi Anda</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Perjalanan Aktif</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {activeBookings.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Tiket aktif siap jalan</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Pendapatan Paket</span>
            <Wallet className="w-4 h-4 text-[#0077C8]" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {formatRupiah(totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Dari pesanan lunas &amp; selesai</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rating Rata-rata</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {guide.rating.toFixed(1)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Dari {guide.reviewCount} ulasan wisatawan
          </p>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3 mb-6">
        {[
          {
            key: 'bookings',
            label: `Log Pemesanan & Riwayat (${guideBookings.length})`,
            icon: ClipboardList,
          },
          {
            key: 'packages',
            label: `Kelola Paket Wisata (${guidePackages.length})`,
            icon: Package,
          },
          { key: 'schedule', label: 'Jadwal Guide', icon: Calendar },
          { key: 'profile', label: `Profil & Ulasan (${guideReviews.length})`, icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                tab === item.key
                  ? 'bg-[#0B3B60] text-white'
                  : 'bg-white text-[#0B3B60] border border-[#E2E8F0] hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOG PEMESANAN & RIWAYAT */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          {guideBookings.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-600">
              Belum ada permintaan pemesanan masuk untuk paket wisata Anda.
            </div>
          ) : (
            guideBookings.map((b) => (
              <article
                key={b.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-bold text-[#0B3B60] tabular-nums">
                      {b.code}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-base font-bold text-[#0B3B60] tabular-nums">
                    {formatRupiah(b.packagePrice)}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E2E8F0] text-sm">
                  <div>
                    <p className="font-bold text-[#0B3B60]">{b.packageTitle}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Wisatawan: <span className="font-semibold">{b.touristName}</span> (
                      {b.touristPhone})
                    </p>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      Tanggal: <span className="font-semibold">{formatDateId(b.travelDate)}</span>
                    </p>
                    <p>
                      Jam Mulai: <span className="font-semibold">{b.startTime}</span>
                    </p>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="tabular-nums">Jumlah Peserta: {b.participants} orang</p>
                    {b.notes && <p className="italic text-slate-500">Catatan: "{b.notes}"</p>}
                  </div>
                </div>

                {b.status === 'Menunggu Konfirmasi Guide' && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => acceptBooking(b.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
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
                      className="px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                    >
                      Tolak Pesanan
                    </button>
                  </div>
                )}

                {b.status === 'Tiket Aktif · Lunas' && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-700">
                      Pembayaran sudah lunas diverifikasi Admin. Siap berangkat!
                    </span>
                    <button
                      type="button"
                      onClick={() => completeTrip(b.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      Tandai Perjalanan Selesai
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 2: KELOLA PAKET WISATA */}
      {tab === 'packages' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0B3B60]">Daftar Paket Wisata Anda</h2>
              <p className="text-xs text-slate-600">
                Tambah, ubah harga, durasi, atau titik kumpul paket wisata Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddPackage}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Paket Baru</span>
            </button>
          </div>

          {guidePackages.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-600">
              Anda belum memiliki paket wisata. Klik "Tambah Paket Baru" untuk mulai menawarkan
              pengalaman Danau Toba.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {guidePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#0077C8]">
                          {pkg.location} · {pkg.category}
                        </p>
                        <h3 className="text-base font-bold text-[#0B3B60] mt-0.5">{pkg.title}</h3>
                      </div>
                      <span className="text-base font-bold text-[#0B3B60] tabular-nums shrink-0">
                        {formatRupiah(pkg.price)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                      {pkg.shortDescription}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 tabular-nums">
                      {pkg.durationHours} jam · {pkg.distanceKm} km · Maks {pkg.maxParticipants}{' '}
                      peserta · Kumpul: {pkg.meetingPoint}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditPackage(pkg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Ubah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetPkg(pkg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: JADWAL GUIDE (INTERACTIVE MONTHLY CALENDAR) */}
      {tab === 'schedule' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0B3B60]">
                Kalender Ketersediaan Jadwal
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Klik tanggal untuk mengubah status <span className="font-semibold text-emerald-700">Tersedia</span> atau{' '}
                <span className="font-semibold text-rose-700">Tidak Tersedia</span>. Tanggal merah
                otomatis memblokir pemesanan wisatawan pada tanggal tersebut.
              </p>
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
                className="px-3 py-1.5 text-xs font-semibold border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                ← Bulan Lalu
              </button>
              <span className="text-sm font-bold text-[#0B3B60] min-w-[140px] text-center whitespace-nowrap">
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
                className="px-3 py-1.5 text-xs font-semibold border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Bulan Depan →
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400 inline-block" />
              <span>Tersedia (Bisa Dipesan)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-rose-100 border border-rose-400 inline-block" />
              <span>Tidak Tersedia (Diblokir)</span>
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
              <div key={day} className="text-xs font-semibold text-slate-500 py-1">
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
                  className={`py-2.5 px-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    isPast
                      ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed'
                      : isUnavailable
                      ? 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100 cursor-pointer'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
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
      )}

      {/* TAB 4: PROFIL & ULASAN */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveProfile}
            noValidate
            className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0B3B60]">Kelola Profil Pemandu</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gp-name" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="gp-name"
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pErrors.name && <p className="mt-1 text-xs text-rose-600">{pErrors.name}</p>}
              </div>
              <div>
                <label htmlFor="gp-phone" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  id="gp-phone"
                  type="tel"
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pErrors.phone && <p className="mt-1 text-xs text-rose-600">{pErrors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gp-area" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Label Area Layanan
                </label>
                <input
                  id="gp-area"
                  type="text"
                  value={pArea}
                  onChange={(e) => setPArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pErrors.areaLabel && (
                  <p className="mt-1 text-xs text-rose-600">{pErrors.areaLabel}</p>
                )}
              </div>
              <div>
                <label htmlFor="gp-cert" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Sertifikasi Lokal
                </label>
                <input
                  id="gp-cert"
                  type="text"
                  value={pCert}
                  onChange={(e) => setPCert(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="gp-bio" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                Biografi Singkat
              </label>
              <textarea
                id="gp-bio"
                rows={4}
                value={pBio}
                onChange={(e) => setPBio(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
              {pErrors.bio && <p className="mt-1 text-xs text-rose-600">{pErrors.bio}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                  Spesialisasi
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() =>
                        setPSpecs((prev) =>
                          prev.includes(spec) ? prev.filter((x) => x !== spec) : [...prev, spec]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        pSpecs.includes(spec)
                          ? 'bg-[#EAF4FC] text-[#0077C8] border-[#0077C8]'
                          : 'bg-[#F8FAFC] text-slate-600 border-[#E2E8F0]'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
                {pErrors.specialties && (
                  <p className="mt-1 text-xs text-rose-600">{pErrors.specialties}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0B3B60] mb-1.5">Bahasa</span>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() =>
                        setPLangs((prev) =>
                          prev.includes(lang) ? prev.filter((x) => x !== lang) : [...prev, lang]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        pLangs.includes(lang)
                          ? 'bg-[#EAF4FC] text-[#0077C8] border-[#0077C8]'
                          : 'bg-[#F8FAFC] text-slate-600 border-[#E2E8F0]'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                {pErrors.languages && (
                  <p className="mt-1 text-xs text-rose-600">{pErrors.languages}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
            >
              Simpan Perubahan Profil
            </button>
          </form>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-lg font-bold text-[#0B3B60]">
              Ulasan Wisatawan ({guideReviews.length})
            </h2>
            {guideReviews.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 text-sm text-slate-600">
                Belum ada ulasan dari wisatawan.
              </div>
            ) : (
              guideReviews.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#0B3B60]">{r.touristName}</p>
                    <span className="text-xs font-bold text-amber-600 tabular-nums">
                      ★ {r.rating}/5
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{r.packageTitle}</p>
                  <p className="text-sm text-slate-700">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* REJECT BOOKING MODAL */}
      {rejectTargetId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-booking-title"
        >
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 id="reject-booking-title" className="text-lg font-bold text-[#0B3B60]">
              Tolak Permintaan Pesanan
            </h3>
            <p className="text-xs text-slate-600">
              Wisatawan tidak akan ditagih biaya apa pun. Wajib tuliskan alasan penolakan yang
              jelas.
            </p>
            <div>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Jadwal pada tanggal tersebut bentrok dengan perjalanan lain."
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
              {rejectErr && <p className="mt-1 text-xs text-rose-600">{rejectErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD / EDIT PACKAGE MODAL */}
      {pkgModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-modal-title"
        >
          <form
            onSubmit={handleSavePackage}
            noValidate
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8"
          >
            <h3 id="pkg-modal-title" className="text-lg font-bold text-[#0B3B60]">
              {editingPkgId ? 'Ubah Paket Wisata' : 'Tambah Paket Wisata Baru'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="pkg-title" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Judul Paket
                </label>
                <input
                  id="pkg-title"
                  type="text"
                  value={pkgTitle}
                  onChange={(e) => setPkgTitle(e.target.value)}
                  placeholder="Contoh: Eksplorasi Pagi Bukit Beta & Tuktuk"
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pkgErrors.title && <p className="mt-1 text-xs text-rose-600">{pkgErrors.title}</p>}
              </div>

              <div>
                <label htmlFor="pkg-loc" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Lokasi
                </label>
                <select
                  id="pkg-loc"
                  value={pkgLocation}
                  onChange={(e) => setPkgLocation(e.target.value as TobaLocation)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pkg-cat" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Kategori
                </label>
                <select
                  id="pkg-cat"
                  value={pkgCategory}
                  onChange={(e) => setPkgCategory(e.target.value as GuideSpecialty)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pkg-price" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Harga Paket (Rp)
                </label>
                <input
                  id="pkg-price"
                  type="number"
                  step={5000}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg tabular-nums"
                />
                {pkgErrors.price && <p className="mt-1 text-xs text-rose-600">{pkgErrors.price}</p>}
              </div>

              <div>
                <label htmlFor="pkg-start" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Jam Mulai Standar
                </label>
                <input
                  id="pkg-start"
                  type="text"
                  value={pkgStartTime}
                  onChange={(e) => setPkgStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pkgErrors.startTime && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.startTime}</p>
                )}
              </div>

              <div>
                <label htmlFor="pkg-dur" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Durasi (Jam)
                </label>
                <input
                  id="pkg-dur"
                  type="number"
                  step={0.5}
                  value={pkgDuration}
                  onChange={(e) => setPkgDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg tabular-nums"
                />
                {pkgErrors.durationHours && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.durationHours}</p>
                )}
              </div>

              <div>
                <label htmlFor="pkg-dist" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Estimasi Jarak (km)
                </label>
                <input
                  id="pkg-dist"
                  type="number"
                  value={pkgDistance}
                  onChange={(e) => setPkgDistance(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg tabular-nums"
                />
                {pkgErrors.distanceKm && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.distanceKm}</p>
                )}
              </div>

              <div>
                <label htmlFor="pkg-max" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Maksimal Peserta
                </label>
                <input
                  id="pkg-max"
                  type="number"
                  value={pkgMaxPart}
                  onChange={(e) => setPkgMaxPart(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg tabular-nums"
                />
                {pkgErrors.maxParticipants && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.maxParticipants}</p>
                )}
              </div>

              <div>
                <label htmlFor="pkg-img" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Foto Sampul Paket
                </label>
                <select
                  id="pkg-img"
                  value={pkgImageUrl}
                  onChange={(e) => setPkgImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                >
                  {IMAGE_PRESETS.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pkg-mp" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Titik Kumpul
                </label>
                <input
                  id="pkg-mp"
                  type="text"
                  value={pkgMeetingPoint}
                  onChange={(e) => setPkgMeetingPoint(e.target.value)}
                  placeholder="Contoh: Pelabuhan Tomok"
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pkgErrors.meetingPoint && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.meetingPoint}</p>
                )}
              </div>

              <div>
                <label htmlFor="pkg-mpd" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Detail Alamat Titik Kumpul
                </label>
                <input
                  id="pkg-mpd"
                  type="text"
                  value={pkgMeetingDetail}
                  onChange={(e) => setPkgMeetingDetail(e.target.value)}
                  placeholder="Patokan spesifik tempat bertemu"
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pkgErrors.meetingPointDetail && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.meetingPointDetail}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pkg-desc" className="block text-xs font-semibold text-[#0B3B60] mb-1">
                  Deskripsi Singkat Paket
                </label>
                <textarea
                  id="pkg-desc"
                  rows={3}
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                />
                {pkgErrors.shortDescription && (
                  <p className="mt-1 text-xs text-rose-600">{pkgErrors.shortDescription}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
              >
                {editingPkgId ? 'Simpan Perubahan' : 'Publikasikan Paket'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE PACKAGE CONFIRM MODAL */}
      {deleteTargetPkg && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-pkg-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 id="del-pkg-title" className="text-lg font-bold text-[#0B3B60]">
              Hapus Paket Wisata?
            </h3>
            <p className="text-sm text-slate-600">
              Anda akan menghapus paket <span className="font-bold">{deleteTargetPkg.title}</span>{' '}
              dari katalog publik.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetPkg(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePackage(deleteTargetPkg.id);
                  setDeleteTargetPkg(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus Paket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
