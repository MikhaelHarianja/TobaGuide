import React from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  MapPin,
  Route,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SERVICE_FEE, calculateBookingTotal, formatRupiah } from '../utils/bookingLogic';
import {
  formatDurationLabel,
  formatPackageDisplayTitle,
  resolvePackageImageUrl,
} from '../utils/packageDisplay';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import { GuideWhatsAppPreview } from './GuideWhatsAppPreview';
import {
  CursorSpotlightCard,
  EmptyStateCard,
  GorgaDivider,
  ParallaxFrame,
  ScrollReveal,
} from './MotionPrimitives';

export function PackageDetailPage() {
  const { state, selectedPackageId, navigate, startPackageBooking } = useApp();
  const pkg =
    state.packages.find((p) => p.id === selectedPackageId) ?? state.packages[0];

  if (!pkg) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyStateCard
          title="Paket wisata tidak ditemukan."
          description="Kembali ke katalog untuk memilih rute perjalanan Danau Toba yang tersedia."
          actionLabel="Kembali ke Katalog Paket"
          onAction={() => navigate('packages')}
        />
      </div>
    );
  }

  const guide = state.guides.find((g) => g.id === pkg.guideId);
  const pricing = calculateBookingTotal(pkg.price);
  const displayTitle = formatPackageDisplayTitle(pkg);
  const isGuideVerified = guide?.verificationStatus === 'Terverifikasi';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('packages')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F7774] hover:text-[#153B46] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Paket Wisata</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Detail */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-xs">
            <ParallaxFrame className="aspect-[16/9] bg-[#EDE6D6]" strength={10}>
              <ImageWithFallback
                src={resolvePackageImageUrl(pkg)}
                loading="eager"
                alt={`${displayTitle} di ${pkg.location}`}
                className="w-full h-full object-cover"
              />
            </ParallaxFrame>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526063] mb-2">
                <span className="text-[#2F7774] font-semibold">{pkg.location}</span>
                <span aria-hidden="true">·</span>
                <span>{pkg.category}</span>
                <span aria-hidden="true">·</span>
                <span>Mulai {pkg.startTime}</span>
              </div>

              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] leading-snug">
                {displayTitle}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#202A2C] leading-relaxed">
                {pkg.shortDescription}
              </p>

              {/* Key specs strip */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4">
                <div>
                  <p className="text-xs text-[#526063] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#2F7774]" />
                    Durasi
                  </p>
                  <p className="text-sm font-bold text-[#153B46] tabular-nums mt-0.5">
                    {formatDurationLabel(pkg.durationHours)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#526063] flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-[#2F7774]" />
                    Estimasi Jarak
                  </p>
                  <p className="text-sm font-bold text-[#153B46] tabular-nums mt-0.5">
                    {pkg.distanceKm} km
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#526063] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#2F7774]" />
                    Kapasitas
                  </p>
                  <p className="text-sm font-bold text-[#153B46] tabular-nums mt-0.5">
                    Maks {pkg.maxParticipants} orang
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#526063] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#B96D52]" />
                    Titik Kumpul
                  </p>
                  <p className="text-sm font-bold text-[#153B46] truncate mt-0.5">
                    {pkg.meetingPoint}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Itinerary Timeline */}
          <ScrollReveal>
            <section className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8">
              <h2 className="font-editorial text-xl font-semibold text-[#153B46] mb-5">
                Rencana Perjalanan (Itinerary)
              </h2>
              <ol className="relative space-y-4">
                {pkg.itinerary.map((step, i) => (
                  <li key={i} className="relative flex items-start gap-3.5 text-sm text-[#202A2C]">
                    {i < pkg.itinerary.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-3 top-7 bottom-[-16px] w-px bg-[#E2D9C8]"
                      />
                    )}
                    <span className="relative z-10 w-6 h-6 rounded-full bg-[#F6F3EC] border border-[#D8CEB8] text-[#153B46] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          </ScrollReveal>

          {/* Includes & Excludes */}
          <ScrollReveal delayMs={60}>
            <section className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-base font-bold text-[#153B46] mb-3">Fasilitas Termasuk</h2>
                <ul className="space-y-2.5">
                  {pkg.includes.map((inc, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-[#202A2C]">
                      <Check className="w-4 h-4 text-[#315B48] shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="md:border-l md:border-[#E2D9C8] md:pl-6">
                <h2 className="text-base font-bold text-[#153B46] mb-3">Tidak Termasuk</h2>
                <ul className="space-y-2.5">
                  {pkg.excludes.map((exc, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-[#526063]">
                      <X className="w-4 h-4 text-[#A63A32] shrink-0 mt-0.5" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </ScrollReveal>

          {/* Meeting Point Detail */}
          <ScrollReveal delayMs={100}>
            <section className="bg-[#EDF5F4] border border-[#BFDCD9] rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#153B46] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#2F7774]" />
                <span>Titik Kumpul Spesifik</span>
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#153B46]">{pkg.meetingPoint}</p>
              <p className="mt-1 text-sm text-[#202A2C] leading-relaxed">{pkg.meetingPointDetail}</p>
              <p className="mt-2.5 text-xs text-[#526063]">
                Jam temu standar:{' '}
                <span className="font-semibold text-[#153B46]">{pkg.startTime}</span>
              </p>
            </section>
          </ScrollReveal>
        </div>

        {/* Right Sticky Purchase Module */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <CursorSpotlightCard
            lift={false}
            className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#526063]">
              Rincian Biaya Paket
            </p>
            <p className="text-2xl font-bold text-[#153B46] tabular-nums mt-1">
              {formatRupiah(pkg.price)}
              <span className="text-xs font-normal text-[#526063]"> / rombongan</span>
            </p>

            <GorgaDivider tone="warm" className="my-4" />

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#526063]">
                <span>Harga Paket (maks {pkg.maxParticipants} peserta)</span>
                <span className="font-medium text-[#153B46] tabular-nums">
                  {formatRupiah(pricing.packageSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#526063]">
                <span>Biaya Layanan TobaGuide</span>
                <span className="font-medium text-[#153B46] tabular-nums">
                  {formatRupiah(SERVICE_FEE)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E2D9C8] flex justify-between font-bold text-[#153B46]">
                <span>Estimasi Total Bayar</span>
                <span className="text-base text-[#2F7774] tabular-nums">
                  {formatRupiah(pricing.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startPackageBooking(pkg.id)}
              className="mt-6 w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl transition-all cursor-pointer shadow-sm"
            >
              Pesan Sekarang
            </button>

            <p className="mt-3 text-xs text-[#526063] leading-relaxed">
              Pembayaran tidak langsung ditagih. Anda baru membayar setelah pemandu mengonfirmasi
              ketersediaan tanggal.
            </p>
          </CursorSpotlightCard>

          {guide && (
            <CursorSpotlightCard
              lift={false}
              className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5"
            >
              <p className="text-xs font-semibold text-[#526063] mb-3">Pemandu Paket Ini</p>
              <div className="flex items-center gap-3">
                <GuideAvatar name={guide.name} verified={isGuideVerified} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h3 className="text-sm font-bold text-[#153B46] truncate">{guide.name}</h3>
                    {isGuideVerified && (
                      <BadgeCheck className="w-4 h-4 text-[#2F7774] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#526063]">{guide.areaLabel}</p>
                  <p className="text-xs text-[#526063] flex items-center gap-1 mt-0.5 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#B99A62] fill-[#B99A62]" />
                    <span>
                      {guide.rating.toFixed(1)} ({guide.reviewCount} ulasan)
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('guide-profile', { guideId: guide.id })}
                className="mt-4 w-full py-2.5 px-3 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/75 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
              >
                Lihat Profil &amp; Jadwal Guide
              </button>
            </CursorSpotlightCard>
          )}

          {guide && <GuideWhatsAppPreview guide={guide} />}
        </aside>
      </div>
    </div>
  );
}
