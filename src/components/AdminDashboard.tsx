import React, { useEffect, useState } from 'react';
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
  Tag,
  Plus,
  PauseCircle,
  PlayCircle,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import type { Booking } from '../types';
import { formatDateId, formatRupiah, getTodayIso } from '../utils/bookingLogic';
import { formatPackageDisplayTitle, resolvePackageImageUrl } from '../utils/packageDisplay';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import { StatusBadge } from './StatusBadge';

type DiscountCampaignRecord = {
  id: string;
  name: string;
  code: string;
  description: string;
  discount_percent: number;
  max_discount: number;
  min_order_amount: number;
  starts_at: string;
  ends_at: string;
  usage_limit: number;
  usage_count: number;
  package_ids: string[];
  is_active: boolean;
};

function getDateAfter(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const GUIDE_ONLY_PRICE_REFERENCES: Record<string, number> = {
  'pkg-sunset-tuktuk': 329000,
  'pkg-ulos-kuliner': 369000,
  'pkg-jelajah-samosir': 399000,
  'pkg-balige-heritage': 429000,
  'pkg-parapat-tour': 449000,
  'pkg-efrata-holbung': 549000,
  'pkg-trekking-tele': 579000,
  'pkg-keliling-samosir': 649000,
};

export function AdminDashboard() {
  const {
    state,
    currentUser,
    navigate,
    approveGuideApplicant,
    rejectGuideApplicant,
    verifyPaymentLunas,
    requestPaymentRevision,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<
    'payments' | 'guide-verify' | 'guides' | 'tourists' | 'bookings' | 'promos'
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
  const [campaigns, setCampaigns] = useState<DiscountCampaignRecord[]>([]);
  const [campaignName, setCampaignName] = useState('Promo TobaGuide');
  const [campaignCode, setCampaignCode] = useState('TOBAHEMAT');
  const [campaignDescription, setCampaignDescription] = useState('Promo khusus paket wisata pilihan.');
  const [campaignPercent, setCampaignPercent] = useState(3);
  const [campaignStart, setCampaignStart] = useState(getTodayIso());
  const [campaignEnd, setCampaignEnd] = useState(getDateAfter(14));
  const [campaignUsageLimit, setCampaignUsageLimit] = useState(100);
  const [campaignPackageId, setCampaignPackageId] = useState('');
  const [campaignSaving, setCampaignSaving] = useState(false);
  const [campaignError, setCampaignError] = useState('');

  useEffect(() => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') return;
    let active = true;
    const loadCampaigns = async () => {
      const { data, error } = await client.from('discount_campaigns').select('*').order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        showToast(`Gagal memuat promo: ${error.message}`, 'error');
        return;
      }
      setCampaigns((data ?? []) as DiscountCampaignRecord[]);
    };
    void loadCampaigns();
    return () => { active = false; };
  }, [currentUser?.id, currentUser?.role, showToast]);

  const handleCreateCampaign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !currentUser || campaignSaving) return;
    const code = campaignCode.trim().toUpperCase();
    if (!campaignName.trim() || !/^[A-Z0-9_-]{4,24}$/.test(code)) {
      setCampaignError('Nama promo wajib diisi. Kode harus 4–24 karakter A-Z, angka, tanda hubung, atau underscore.');
      return;
    }
    if (campaignEnd < campaignStart) {
      setCampaignError('Tanggal akhir harus sama atau setelah tanggal mulai.');
      return;
    }
    setCampaignSaving(true);
    setCampaignError('');
    try {
      const startIso = new Date(`${campaignStart}T00:00:00+07:00`).toISOString();
      const endIso = new Date(`${campaignEnd}T23:59:59+07:00`).toISOString();
      const { data, error } = await supabase.from('discount_campaigns').insert({
        name: campaignName.trim(), code, description: campaignDescription.trim(),
        discount_percent: campaignPercent, max_discount: 25000, min_order_amount: 350000,
        starts_at: startIso, ends_at: endIso, usage_limit: campaignUsageLimit,
        package_ids: campaignPackageId ? [campaignPackageId] : [], created_by: currentUser.id, is_active: true,
      }).select('*').single();
      if (error) throw error;
      setCampaigns((prev) => [data as DiscountCampaignRecord, ...prev]);
      setCampaignName('Promo TobaGuide');
      setCampaignCode('');
      setCampaignDescription('');
      setCampaignPercent(3);
      setCampaignUsageLimit(100);
      setCampaignPackageId('');
      showToast('Kampanye promo berhasil dibuat.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat promo.';
      setCampaignError(message);
    } finally {
      setCampaignSaving(false);
    }
  };

  const toggleCampaign = async (campaign: DiscountCampaignRecord) => {
    if (!supabase) return;
    const { error } = await supabase.from('discount_campaigns').update({ is_active: !campaign.is_active }).eq('id', campaign.id);
    if (error) { showToast(`Gagal memperbarui promo: ${error.message}`, 'error'); return; }
    setCampaigns((prev) => prev.map((item) => item.id === campaign.id ? { ...item, is_active: !item.is_active } : item));
    showToast(campaign.is_active ? 'Promo dinonaktifkan.' : 'Promo diaktifkan kembali.');
  };

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="font-editorial text-lg font-semibold text-[#153B46]">
          Halaman ini khusus untuk Admin TobaGuide.
        </p>
        <button
          type="button"
          onClick={() => navigate('auth', { authTab: 'login' })}
          className="mt-4 px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] rounded-xl cursor-pointer"
        >
          Masuk Akun Admin
        </button>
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
  const totalServiceRevenue = paidBookings.reduce((sum, b) => sum + (b.pricingVersion === 2 ? (b.platformNetAmount ?? 0) : b.serviceFee), 0);
  const totalDiscountGiven = paidBookings.reduce((sum, b) => sum + (b.discountAmount ?? 0), 0);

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
    { key: 'promos', label: 'Harga & Promo', count: campaigns.filter((c) => c.is_active).length, icon: Tag },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Sticky Operations Sidebar */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-4">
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
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#153B46] text-[#FCFBF8]'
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
          </div>

          {/* Financial Summary Rail Card */}
          <div className="bg-[#153B46] text-[#FCFBF8] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#D5E3E2]">
              <span>Total Pembayaran Pelanggan</span>
              <Wallet className="w-4 h-4 text-[#B99A62]" />
            </div>
            <p className="font-editorial text-2xl font-semibold tabular-nums">
              {formatRupiah(totalGmv)}
            </p>
            <div className="pt-2.5 border-t border-[#FCFBF8]/15 space-y-1 text-xs text-[#D5E3E2] tabular-nums">
              <div className="flex justify-between">
                <span>Pendapatan bruto platform</span>
                <span className="font-semibold text-[#FCFBF8]">
                  {formatRupiah(totalServiceRevenue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tiket Lunas / Selesai</span>
                <span className="font-semibold text-[#FCFBF8]">{paidBookings.length} tiket</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Operations Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Total Wisatawan</span>
                <Users className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="text-2xl font-bold text-[#153B46] tabular-nums mt-2">
                {tourists.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Akun terdaftar aktif</p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Guide Terverifikasi</span>
                <BadgeCheck className="w-4 h-4 text-[#315B48]" />
              </div>
              <p className="text-2xl font-bold text-[#153B46] tabular-nums mt-2">
                {verifiedGuides.length}
              </p>
              <p className="text-xs text-[#526063] mt-1 tabular-nums">
                +{pendingGuides.length} menunggu verifikasi
              </p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Antrean Verifikasi Bayar</span>
                <CreditCard className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="text-2xl font-bold text-[#153B46] tabular-nums mt-2">
                {pendingPayments.length}
              </p>
              <p className="text-xs text-[#526063] mt-1">Perlu diperiksa Admin</p>
            </div>

            <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#526063]">
                <span>Pendapatan Bruto Platform</span>
                <Wallet className="w-4 h-4 text-[#2F7774]" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#153B46] tabular-nums mt-2">
                {formatRupiah(totalServiceRevenue)}
              </p>
              <p className="text-xs text-[#224D3A] font-semibold tabular-nums mt-1">
                {paidBookings.length} tiket · Diskon promo {formatRupiah(totalDiscountGiven)}
              </p>
            </div>
          </div>

          {/* TAB 1: KONFIRMASI PEMBAYARAN */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                  Konfirmasi Pembayaran Masuk
                </h2>
                <p className="text-xs text-[#526063] mt-0.5">
                  Periksa nominal transfer dan kesesuaian nama pengirim sebelum menerbitkan E-Ticket
                  QR wisatawan.
                </p>
              </div>

              {pendingPayments.length === 0 ? (
                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-10 text-center text-sm text-[#526063]">
                  Tidak ada bukti pembayaran yang menunggu verifikasi saat ini.
                </div>
              ) : (
                pendingPayments.map((b) => {
                  const guide = state.guides.find((g) => g.id === b.guideId);
                  const pkg = state.packages.find((p) => p.id === b.packageId);
                  const displayTitle = pkg ? formatPackageDisplayTitle(pkg) : b.packageTitle;
                  const thumbSrc = pkg ? resolvePackageImageUrl(pkg) : '/images/hero_lake_toba_1795261278571.jpg';
                  return (
                    <div
                      key={b.id}
                      className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                    >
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
                              <span className="font-semibold text-[#153B46]">{guide?.name}</span>
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#526063] pt-3 border-t border-[#E2D9C8]">
                          <p>
                            Wisatawan:{' '}
                            <span className="font-semibold text-[#153B46]">{b.touristName}</span>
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
                          {b.pricingVersion === 2 && (
                            <div className="sm:col-span-2 rounded-lg border border-[#E2D9C8] bg-[#F6F3EC] p-3 space-y-1.5">
                              <p className="font-semibold text-[#153B46]">Transparansi pembagian transaksi</p>
                              <p>Komisi TobaGuide (12%): <strong>{formatRupiah(b.platformCommissionAmount ?? 0)}</strong></p>
                              <p>Hak pendapatan Guide (88%): <strong>{formatRupiah(b.guidePayoutAmount ?? 0)}</strong></p>
                              <p>Dana promo dari TobaGuide: <strong>{formatRupiah(b.discountAmount ?? 0)}</strong></p>
                              <p className="font-semibold text-[#315B48]">Pendapatan bruto platform setelah promo: {formatRupiah(b.platformNetAmount ?? 0)}</p>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => verifyPaymentLunas(b.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] rounded-xl cursor-pointer transition-colors"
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
                              className="block w-full text-left cursor-zoom-in rounded-xl overflow-hidden border border-[#D8CEB8] bg-[#FCFBF8]"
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
                    </div>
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
                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-10 text-center text-sm text-[#526063]">
                  Semua pengajuan pendaftaran pemandu lokal sudah diproses.
                </div>
              ) : (
                pendingGuides.map((g) => (
                  <div
                    key={g.id}
                    className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-4"
                  >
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
                          className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#315B48] hover:bg-[#264738] rounded-xl cursor-pointer transition-colors"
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
                  </div>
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
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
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
                      {filteredGuides.map((g) => {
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
                      })}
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
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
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
                      {filteredTourists.map((t) => {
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
                      })}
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
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                    />
                  </div>
                  <select
                    aria-label="Filter status pemesanan"
                    value={bookingStatusFilter}
                    onChange={(e) => setBookingStatusFilter(e.target.value)}
                    className="px-3.5 py-2 text-xs bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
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
                      {monitoredBookings.map((b) => {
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
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'promos' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#153B46]">Harga, Komisi &amp; Program Promo</h2>
                <p className="mt-1 text-xs text-[#526063]">Aturan harga transparan untuk pelanggan, Guide, dan TobaGuide. Diskon pada tahap ini ditanggung platform, bukan memotong hak pendapatan Guide.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-4"><p className="text-xs text-[#526063]">Komisi TobaGuide</p><p className="mt-1 text-2xl font-bold text-[#153B46]">12%</p><p className="text-[11px] text-[#526063]">Dari harga dasar paket</p></div>
                <div className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-4"><p className="text-xs text-[#526063]">Biaya layanan</p><p className="mt-1 text-2xl font-bold text-[#153B46]">Rp5.000</p><p className="text-[11px] text-[#526063]">Per pemesanan</p></div>
                <div className="rounded-2xl border border-[#BFDCD9] bg-[#EDF5F4] p-4"><p className="text-xs text-[#315B48]">Batas diskon platform</p><p className="mt-1 text-2xl font-bold text-[#153B46]">Rp25.000</p><p className="text-[11px] text-[#526063]">Minimal paket Rp350.000</p></div>
              </div>

              <div className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-2">
                <h3 className="font-semibold text-[#153B46]">Pedoman harga paket Guide-only</h3>
                <p className="text-xs leading-relaxed text-[#526063]">Harga paket saat ini berlaku per rombongan (hingga kapasitas yang ditentukan Guide), bukan per orang. Sebagai referensi awal: pengalaman singkat sekitar Rp300.000–Rp400.000; setengah hari sekitar Rp350.000–Rp550.000; full day sekitar Rp500.000–Rp700.000. Rentang ini hanya acuan jasa pemandu. Kendaraan, BBM, ferry, tiket, dan makan harus dihitung serta ditampilkan terpisah jika termasuk dalam paket.</p>
                <p className="text-[11px] text-[#8A5612]">Harga paket lama tidak diubah otomatis. Tinjau fasilitas dan biaya aktual bersama Guide sebelum melakukan penyesuaian harga.</p>
              </div>

              <div className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] overflow-hidden">
                <div className="border-b border-[#E2D9C8] px-5 py-4">
                  <h3 className="font-semibold text-[#153B46]">Referensi penyesuaian 8 paket awal</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#526063]">Angka berikut adalah usulan harga Guide-only per rombongan dari kajian awal, bukan perubahan otomatis. Cocokkan dahulu rute, durasi, kapasitas, transportasi, tiket, ferry, dan makan dengan Guide sebelum harga disetujui.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead><tr className="bg-[#F6F3EC] text-[#526063]"><th className="px-4 py-3">Paket</th><th className="px-4 py-3 text-right">Harga sekarang</th><th className="px-4 py-3 text-right">Referensi awal</th></tr></thead>
                    <tbody className="divide-y divide-[#E2D9C8]">
                      {state.packages.filter((pkg) => GUIDE_ONLY_PRICE_REFERENCES[pkg.id] !== undefined).map((pkg) => (
                        <tr key={pkg.id}><td className="px-4 py-3 font-medium text-[#153B46]">{formatPackageDisplayTitle(pkg)}<span className="block text-[10px] font-normal text-[#526063]">{pkg.location} · per rombongan</span></td><td className="px-4 py-3 text-right tabular-nums text-[#526063]">{formatRupiah(pkg.price)}</td><td className="px-4 py-3 text-right tabular-nums font-semibold text-[#2F7774]">{formatRupiah(GUIDE_ONLY_PRICE_REFERENCES[pkg.id])}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="px-5 py-3 text-[10px] text-[#8A5612]">Harga aktif tetap mengikuti data yang disimpan Guide. Referensi ini tidak mengubah database sampai disetujui dan diperbarui oleh pemilik paket/Admin.</p>
              </div>

              <form onSubmit={handleCreateCampaign} className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-4">
                <div><h3 className="font-semibold text-[#153B46]">Buat Campaign Voucher</h3><p className="text-xs text-[#526063] mt-1">Diskon 2–3%, maksimal Rp25.000, minimal transaksi Rp350.000. Satu kode tidak dapat digabung dengan loyalty reward.</p></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-[#153B46]">Nama promo<input required value={campaignName} onChange={(e) => setCampaignName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-[#153B46]">Kode promo<input required value={campaignCode} onChange={(e) => setCampaignCode(e.target.value.toUpperCase())} maxLength={24} placeholder="TOBAHEMAT" className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal uppercase" /></label>
                  <label className="text-xs font-semibold text-[#153B46]">Deskripsi<input value={campaignDescription} onChange={(e) => setCampaignDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-[#153B46]">Diskon<select value={campaignPercent} onChange={(e) => setCampaignPercent(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal"><option value={2}>2%</option><option value={2.5}>2,5%</option><option value={3}>3%</option></select></label>
                  <label className="text-xs font-semibold text-[#153B46]">Tanggal mulai<input type="date" required min={getTodayIso()} value={campaignStart} onChange={(e) => setCampaignStart(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-[#153B46]">Tanggal berakhir<input type="date" required min={campaignStart} value={campaignEnd} onChange={(e) => setCampaignEnd(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal" /></label>
                  <label className="text-xs font-semibold text-[#153B46]">Kuota pemakaian<input type="number" min={1} max={10000} value={campaignUsageLimit} onChange={(e) => setCampaignUsageLimit(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal" /><span className="mt-1 block text-[10px] font-normal text-[#526063]">Batas penggunaan seluruh pelanggan.</span></label>
                  <label className="text-xs font-semibold text-[#153B46]">Berlaku untuk paket<select value={campaignPackageId} onChange={(e) => setCampaignPackageId(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2 text-sm font-normal"><option value="">Semua paket eligible</option>{state.packages.filter((pkg) => state.guides.some((guide) => guide.id === pkg.guideId && guide.isBookable)).map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.title}</option>)}</select></label>
                </div>
                {campaignError && <p role="alert" className="text-xs text-[#8E2B24]">{campaignError}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2D9C8] pt-3"><p className="text-[11px] text-[#526063]">Ditanggung TobaGuide · Tidak mengurangi hak pembayaran Guide.</p><button type="submit" disabled={campaignSaving || !supabase} className="inline-flex items-center gap-2 rounded-xl bg-[#153B46] px-4 py-2.5 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1E4F5D] disabled:opacity-50"><Plus className="h-4 w-4" />{campaignSaving ? 'Menyimpan…' : 'Buat Promo'}</button></div>
              </form>

              <div className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] overflow-hidden">
                <div className="border-b border-[#E2D9C8] px-5 py-4"><h3 className="font-semibold text-[#153B46]">Daftar Campaign ({campaigns.length})</h3><p className="text-xs text-[#526063] mt-0.5">Kuota terpakai tercatat otomatis saat request dibuat.</p></div>
                {campaigns.length === 0 ? <p className="p-6 text-sm text-[#526063]">Belum ada campaign. Buat promo pertama untuk mulai mengujinya.</p> : <div className="divide-y divide-[#E2D9C8]">{campaigns.map((campaign) => <div key={campaign.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"><div><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[#153B46]">{campaign.name}</strong><span className="rounded-md bg-[#EDF5F4] px-2 py-1 text-[11px] font-bold tracking-wide text-[#315B48]">{campaign.code}</span><span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${campaign.is_active ? 'bg-[#E8F4ED] text-[#315B48]' : 'bg-[#F1EEE7] text-[#526063]'}`}>{campaign.is_active ? 'Aktif' : 'Nonaktif'}</span></div><p className="mt-1 text-xs text-[#526063]">{campaign.discount_percent}% · Maks. {formatRupiah(campaign.max_discount)} · Min. {formatRupiah(campaign.min_order_amount)} · Kuota {campaign.usage_count}/{campaign.usage_limit}</p><p className="mt-0.5 text-[10px] text-[#526063]">{campaign.description} · {formatDateId(campaign.starts_at.slice(0, 10))}–{formatDateId(campaign.ends_at.slice(0, 10))}</p></div><button type="button" onClick={() => void toggleCampaign(campaign)} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#D8CEB8] px-3 py-2 text-xs font-semibold text-[#153B46] hover:bg-[#F6F3EC]">{campaign.is_active ? <PauseCircle className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}{campaign.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button></div>)}</div>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PROOF LIGHTBOX MODAL */}
      {proofPreviewBooking && proofPreviewBooking.paymentProof?.fileDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#153B46]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="proof-lightbox-title"
        >
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl">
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
        </div>
      )}

      {/* PAYMENT REVISION MODAL */}
      {revTargetId && (
        <div
          className="fixed inset-0 z-50 bg-[#153B46]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rev-modal-title"
        >
          <form
            onSubmit={handleRevisionSubmit}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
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
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {revErr && <p className="mt-1 text-xs text-[#8E2B24]">{revErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl cursor-pointer"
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
        </div>
      )}

      {/* REJECT GUIDE APPLICANT MODAL */}
      {rejGuideId && (
        <div
          className="fixed inset-0 z-50 bg-[#153B46]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rej-guide-title"
        >
          <form
            onSubmit={handleRejectGuideSubmit}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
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
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
              />
              {rejGuideErr && <p className="mt-1 text-xs text-[#8E2B24]">{rejGuideErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejGuideId(null)}
                className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl cursor-pointer"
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
        </div>
      )}
    </div>
  );
}
