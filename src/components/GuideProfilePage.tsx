import React from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  CalendarX,
  Clock,
  Languages,
  MapPin,
  MessageCircle,
  Route,
  Star,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateId, formatRupiah } from '../utils/bookingLogic';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import { GUIDE_SAMPLE_WHATSAPP_DISPLAY } from '../lib/whatsapp';

export function GuideProfilePage() {
  const { state, selectedGuideId, navigate } = useApp();
  const guide =
    state.guides.find((g) => g.id === selectedGuideId) ??
    state.guides.find((g) => g.verificationStatus === 'Terverifikasi');

  if (!guide) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">Profil pemandu tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => navigate('guides')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg"
        >
          Kembali ke Cari Guide
        </button>
      </div>
    );
  }

  const guidePackages = state.packages.filter((p) => p.guideId === guide.id);
  const guideReviews = state.reviews.filter((r) => r.guideId === guide.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('guides')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#0062A6] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Jelajahi Guide</span>
      </button>

      {/* Profile Header Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            <GuideAvatar
              name={guide.name}
              verified={guide.verificationStatus === 'Terverifikasi'}
              size="lg"
            />
            <div>
              <p className="text-xs font-semibold text-[#0077C8] mb-1">
                Profil Publik Pemandu Lokal
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">{guide.name}</h1>
                {guide.verificationStatus === 'Terverifikasi' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0077C8] bg-[#EAF4FC] px-2.5 py-1 rounded-md border border-[#BAE0FC]">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Terverifikasi
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0077C8]" />
                  {guide.areaLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-[#0077C8]" />
                  {guide.languages.join(', ')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#0077C8]" />
                  {guide.experienceYears} tahun pengalaman
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 shrink-0">
            <div className="text-center">
              <p className="text-xs text-slate-500">Rating</p>
              <p className="text-lg font-bold text-[#0B3B60] tabular-nums flex items-center justify-center gap-1">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {guide.rating.toFixed(1)}
              </p>
            </div>
            <div className="text-center border-x border-[#E2E8F0] px-3">
              <p className="text-xs text-slate-500">Ulasan</p>
              <p className="text-lg font-bold text-[#0B3B60] tabular-nums">
                {guide.reviewCount}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500">Perjalanan</p>
              <p className="text-lg font-bold text-[#0B3B60] tabular-nums">
                {guide.completedTrips}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-[#0B3B60]">Tentang Pemandu</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{guide.bio}</p>
            <div className="pt-2 space-y-1 text-xs text-slate-600">
              <p>
                <span className="font-semibold text-[#0B3B60]">Sertifikasi Lokal:</span>{' '}
                {guide.certification}
              </p>
              <p>
                <span className="font-semibold text-[#0B3B60]">Spesialisasi:</span>{' '}
                {guide.specialties.join(' · ')}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Unavailable Dates Panel */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <CalendarX className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-[#0B3B60]">Jadwal Tidak Tersedia</h3>
              </div>
              {guide.unavailableDates.length === 0 ? (
                <p className="text-xs text-slate-600">
                  Belum ada tanggal yang diblokir dalam waktu dekat. Anda dapat memilih tanggal
                  perjalanan yang sesuai.
                </p>
              ) : (
                <>
                  <p className="text-xs text-slate-600 mb-2.5">
                    Tanggal di bawah ini sudah penuh / diblokir pemandu dan tidak dapat dipesan:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {guide.unavailableDates.map((d) => (
                      <span
                        key={d}
                        className="px-2 py-1 text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200 rounded tabular-nums"
                      >
                        {formatDateId(d)}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Demonstration-only Guide WhatsApp contact: intentionally not clickable. */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-slate-700">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-[#0B3B60]">Kontak WhatsApp Guide</h3>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-700">{GUIDE_SAMPLE_WHATSAPP_DISPLAY}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Contoh tampilan untuk demonstrasi. Nomor ini bukan kontak aktif dan tidak membuka WhatsApp.
              </p>
              <span className="mt-3 inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-400">
                <MessageCircle className="h-3.5 w-3.5" />
                Hubungi Guide (Contoh)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Guide Packages */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-[#0B3B60] mb-4">
          Paket Wisata oleh {guide.name} ({guidePackages.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {guidePackages.map((pkg) => (
            <article
              key={pkg.id}
              className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-44 aspect-[4/3] sm:aspect-auto shrink-0 bg-slate-100">
                <ImageWithFallback
                  src={pkg.imageUrl}
                  alt={pkg.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#0077C8]">
                    {pkg.location} · {pkg.category}
                  </p>
                  <h3 className="text-base font-bold text-[#0B3B60] mt-1">{pkg.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {pkg.durationHours} jam
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Route className="w-3.5 h-3.5 text-slate-400" />
                      {pkg.distanceKm} km
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Maks {pkg.maxParticipants} org
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                    Titik kumpul: {pkg.meetingPoint}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <div>
                    <span className="text-base font-bold text-[#0B3B60] tabular-nums">
                      {formatRupiah(pkg.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('package-detail', { packageId: pkg.id })}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
                  >
                    Lihat &amp; Pesan
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Tourist Reviews */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-[#0B3B60] mb-4">
          Ulasan Nyata Wisatawan ({guideReviews.length})
        </h2>
        {guideReviews.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 text-sm text-slate-600">
            Belum ada ulasan wisatawan untuk pemandu ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guideReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B3B60]">{rev.touristName}</p>
                    <p className="text-xs text-slate-500">
                      Paket: {rev.packageTitle} · {formatDateId(rev.createdAt.slice(0, 10))}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
