import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  HelpCircle,
  MapPin,
  MessageCircle,
  MessageSquare,
  Star,
  Ticket,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  canReviewBooking,
  formatDateId,
  formatRupiah,
  getTouristTabCategory,
  type TouristTabKey,
} from '../utils/bookingLogic';
import { validateReviewForm, validateWhatsApp } from '../utils/validation';
import { StatusBadge } from './StatusBadge';
import { buildAdminWhatsAppLink } from '../lib/whatsapp';

const STATUS_TABS: TouristTabKey[] = [
  'Semua',
  'Menunggu',
  'Siap Bayar / Proses',
  'Tiket Aktif',
  'Selesai',
  'Dibatalkan / Ditolak',
];

export function TouristDashboard() {
  const {
    state,
    currentUser,
    navigate,
    cancelBooking,
    submitReview,
    updateTouristProfile,
  } = useApp();

  const [section, setSection] = useState<'bookings' | 'reviews' | 'profile' | 'help'>('bookings');
  const [statusTab, setStatusTab] = useState<TouristTabKey>('Semua');

  // Review Modal State
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewErrors, setReviewErrors] = useState<{ rating?: string; comment?: string }>({});

  // Cancel Modal
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Profile Edit State
  const [profName, setProfName] = useState(currentUser?.name ?? '');
  const [profPhone, setProfPhone] = useState(currentUser?.phone ?? '');
  const [profCity, setProfCity] = useState(currentUser?.city ?? '');
  const [profErr, setProfErr] = useState<{ name?: string; phone?: string }>({});

  useEffect(() => {
    if (!currentUser) return;
    setProfName(currentUser.name);
    setProfPhone(currentUser.phone);
    setProfCity(currentUser.city ?? '');
  }, [currentUser?.id]);

  if (!currentUser || currentUser.role !== 'wisatawan') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">
          Silakan masuk sebagai Wisatawan untuk melihat dashboard ini.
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

  const myBookings = state.bookings.filter((b) => b.touristId === currentUser.id);
  const myReviews = state.reviews.filter((r) => r.touristId === currentUser.id);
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
    if (!reviewTargetId) return;
    const errs = validateReviewForm(reviewRating, reviewComment);
    setReviewErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const res = await submitReview(reviewTargetId, reviewRating, reviewComment);
    if (res.ok) {
      setReviewTargetId(null);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; phone?: string } = {};
    if (!profName.trim() || profName.trim().length < 3) {
      errs.name = 'Nama lengkap minimal 3 karakter.';
    }
    const phoneErr = validateWhatsApp(profPhone);
    if (phoneErr) errs.phone = phoneErr;
    setProfErr(errs);
    if (Object.keys(errs).length > 0) return;
    await updateTouristProfile(currentUser.id, {
      name: profName.trim(),
      phone: profPhone.trim(),
      city: profCity.trim() || 'Indonesia',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header + Loyalty Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0077C8]">Dashboard Wisatawan</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60] mt-1">
              Halo, {currentUser.name}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Pantau status konfirmasi pemandu, selesaikan pembayaran, unduh tiket digital, dan
              kelola ulasan perjalanan Danau Toba Anda.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('guides')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
            >
              Cari Pemandu Baru
            </button>
            <button
              type="button"
              onClick={() => navigate('packages')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
            >
              Lihat Paket Wisata
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#EAF4FC] border border-[#BAE0FC] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#0077C8]">
                <Award className="w-4 h-4" />
                <span>TOBAGUIDE MEMBER</span>
              </div>
              <h2 className="text-lg font-bold text-[#0B3B60] mt-1">Progres Loyalitas Perjalanan</h2>
            </div>
            <span className="text-sm font-bold text-[#0077C8] tabular-nums">
              {loyaltyProgress} / {loyaltyTarget} Selesai
            </span>
          </div>

          <div className="mt-4">
            <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-[#BAE0FC]">
              <div
                className="h-full bg-[#0077C8] transition-all duration-300"
                style={{ width: `${loyaltyPct}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-700 leading-relaxed">
              {completedCount >= loyaltyTarget
                ? 'Selamat! Anda berhak atas Voucher Diskon TobaGuide Rp 50.000 untuk perjalanan berikutnya (kode: HORAS50).'
                : `Selesaikan ${loyaltyTarget - loyaltyProgress} perjalanan lagi untuk membuka Voucher Diskon Rp 50.000 pada tur berikutnya.`}
            </p>
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3 mb-6">
        {[
          { key: 'bookings', label: `Pesanan Saya (${myBookings.length})`, icon: Ticket },
          { key: 'reviews', label: `Ulasan Saya (${myReviews.length})`, icon: MessageSquare },
          { key: 'profile', label: 'Profil Akun', icon: User },
          { key: 'help', label: 'Pusat Bantuan', icon: HelpCircle },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key as typeof section)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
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

      {/* BOOKINGS SECTION */}
      {section === 'bookings' && (
        <div className="space-y-5">
          {/* Status Filter Tabs with accurate counts */}
          <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#E2E8F0] rounded-xl">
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
                      ? 'bg-[#0077C8] text-white'
                      : 'text-slate-600 hover:text-[#0B3B60] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
              <p className="text-base font-semibold text-[#0B3B60]">
                Belum ada pesanan pada kategori "{statusTab}".
              </p>
              <button
                type="button"
                onClick={() => navigate('packages')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
              >
                Jelajahi Paket Wisata
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => {
                const guide = state.guides.find((g) => g.id === b.guideId);
                const pkg = state.packages.find((p) => p.id === b.packageId);
                const reviewEligible = canReviewBooking(b, state.reviews);
                const alreadyReviewed = state.reviews.some((r) => r.bookingId === b.id);
                const cancellable =
                  b.status === 'Menunggu Konfirmasi Guide' ||
                  b.status === 'Diterima · Siap Dibayar' ||
                  b.status === 'Menunggu Verifikasi Admin' ||
                  b.status === 'Perlu Revisi';

                return (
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
                      <p className="text-base font-bold text-[#0077C8] tabular-nums">
                        {formatRupiah(b.totalAmount)}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2E8F0]">
                      <div>
                        <h3 className="text-base font-bold text-[#0B3B60]">{b.packageTitle}</h3>
                        <p className="text-xs text-slate-600 mt-1">
                          Pemandu: <span className="font-semibold text-[#0B3B60]">{guide?.name}</span>
                        </p>
                      </div>
                      <div className="text-xs text-slate-600 space-y-1">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#0077C8]" />
                          <span>
                            {formatDateId(b.travelDate)} · {b.startTime}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0077C8]" />
                          <span>Titik kumpul: {pkg?.meetingPoint || b.location}</span>
                        </p>
                      </div>
                      <div className="text-xs text-slate-600 space-y-1 tabular-nums">
                        <p>Peserta: {b.participants} orang</p>
                        <p>
                          Rincian: {formatRupiah(b.packagePrice)} + Biaya layanan{' '}
                          {formatRupiah(b.serviceFee)}
                        </p>
                      </div>
                    </div>

                    {b.revisionNote && b.status === 'Perlu Revisi' && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                        <span className="font-bold">Catatan Admin:</span> {b.revisionNote}
                      </div>
                    )}

                    {b.rejectionReason && b.status === 'Ditolak · Tidak Ditagih' && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                        <span className="font-bold">Alasan Penolakan Guide:</span>{' '}
                        {b.rejectionReason}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
                      <div className="flex flex-wrap items-center gap-2">
                        {b.status === 'Diterima · Siap Dibayar' && (
                          <button
                            type="button"
                            onClick={() => navigate('booking-flow', { bookingId: b.id })}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
                          >
                            Bayar Sekarang
                          </button>
                        )}
                        {b.status === 'Perlu Revisi' && (
                          <button
                            type="button"
                            onClick={() => navigate('booking-flow', { bookingId: b.id })}
                            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                          >
                            Unggah Ulang Bukti Bayar
                          </button>
                        )}
                        {(b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai') && (
                          <button
                            type="button"
                            onClick={() => navigate('booking-flow', { bookingId: b.id })}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
                          >
                            Lihat Tiket Digital &amp; Titik Kumpul
                          </button>
                        )}
                        {(b.status === 'Menunggu Konfirmasi Guide' ||
                          b.status === 'Menunggu Verifikasi Admin') && (
                          <button
                            type="button"
                            onClick={() => navigate('booking-flow', { bookingId: b.id })}
                            className="px-4 py-2 text-xs font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
                          >
                            Lihat Detail Pesanan
                          </button>
                        )}
                        {b.status === 'Menunggu Verifikasi Admin' && (
                          <a
                            href={buildAdminWhatsAppLink({
                              code: b.code,
                              touristName: b.touristName,
                              packageTitle: b.packageTitle,
                              totalAmount: b.totalAmount,
                              paymentMethod: b.paymentProof?.method,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Hubungi Admin
                          </a>
                        )}

                        {reviewEligible && (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(b.id)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                          >
                            Beri Ulasan
                          </button>
                        )}
                        {alreadyReviewed && (
                          <span className="text-xs font-semibold text-emerald-700">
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
                          className="px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer"
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  </article>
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
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-600">
              Anda belum mengirim ulasan. Ulasan dapat ditulis setelah perjalanan berstatus{' '}
              <span className="font-semibold text-[#0B3B60]">Selesai</span>.
            </div>
          ) : (
            myReviews.map((rev) => {
              const guide = state.guides.find((g) => g.id === rev.guideId);
              return (
                <div
                  key={rev.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B3B60]">{rev.packageTitle}</h3>
                      <p className="text-xs text-slate-500">
                        Pemandu: {guide?.name} · {formatDateId(rev.createdAt.slice(0, 10))}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700">{rev.comment}</p>
                </div>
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
          className="max-w-xl bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#0B3B60]">Pengaturan Profil Wisatawan</h2>
          <div>
            <label htmlFor="tp-name" className="block text-xs font-semibold text-[#0B3B60] mb-1">
              Nama Lengkap
            </label>
            <input
              id="tp-name"
              type="text"
              value={profName}
              onChange={(e) => setProfName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            />
            {profErr.name && <p className="mt-1 text-xs text-rose-600">{profErr.name}</p>}
          </div>
          <div>
            <label htmlFor="tp-phone" className="block text-xs font-semibold text-[#0B3B60] mb-1">
              Nomor WhatsApp
            </label>
            <input
              id="tp-phone"
              type="tel"
              value={profPhone}
              onChange={(e) => setProfPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            />
            {profErr.phone && <p className="mt-1 text-xs text-rose-600">{profErr.phone}</p>}
          </div>
          <div>
            <label htmlFor="tp-city" className="block text-xs font-semibold text-[#0B3B60] mb-1">
              Kota Asal
            </label>
            <input
              id="tp-city"
              type="text"
              value={profCity}
              onChange={(e) => setProfCity(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
          >
            Simpan Perubahan Profil
          </button>
        </form>
      )}

      {/* HELP SECTION */}
      {section === 'help' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0B3B60]">Pusat Bantuan Wisatawan</h2>
          <p className="text-sm text-slate-600">
            Butuh bantuan terkait jadwal kapal penyeberangan Danau Toba, revisi bukti transfer, atau
            koordinasi titik kumpul?
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <p className="font-bold text-[#0B3B60]">Layanan Pelanggan TobaGuide</p>
              <p className="text-slate-600 mt-1">WhatsApp: 0811-6000-7788 (07.00 – 21.00 WIB)</p>
              <p className="text-slate-600">Email: bantuan@tobaguide.id</p>
            </div>
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <p className="font-bold text-[#0B3B60]">Kebijakan Pembatalan</p>
              <p className="text-slate-600 mt-1">
                Pesanan dapat dibatalkan kapan saja sebelum status menjadi Tiket Aktif · Lunas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewTargetId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <form
            onSubmit={handleReviewSubmit}
            noValidate
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 id="review-modal-title" className="text-lg font-bold text-[#0B3B60]">
              Beri Ulasan Perjalanan
            </h3>
            <div>
              <span className="block text-xs font-semibold text-[#0B3B60] mb-2">
                Rating Pengalaman (1–5 Bintang)
              </span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} bintang`}
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewRating
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {reviewErrors.rating && (
                <p className="mt-1 text-xs text-rose-600">{reviewErrors.rating}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="rev-comment"
                className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
              >
                Komentar Ulasan
              </label>
              <textarea
                id="rev-comment"
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Ceritakan pengalaman Anda bersama pemandu lokal..."
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
              {reviewErrors.comment && (
                <p className="mt-1 text-xs text-rose-600">{reviewErrors.comment}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
              >
                Publikasikan Ulasan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CANCEL MODAL */}
      {cancelTargetId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tourist-cancel-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 id="tourist-cancel-title" className="text-lg font-bold text-[#0B3B60]">
              Konfirmasi Pembatalan Pesanan
            </h3>
            <p className="text-sm text-slate-600">
              Apakah Anda yakin ingin membatalkan pesanan ini?
            </p>
            <textarea
              rows={3}
              placeholder="Alasan pembatalan (opsional)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelBooking(cancelTargetId, cancelReason || 'Dibatalkan oleh wisatawan');
                  setCancelTargetId(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
