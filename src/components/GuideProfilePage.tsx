import React from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  CalendarX,
  Clock,
  Languages,
  MapPin,
  Route,
  Star,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateId, formatRupiah } from '../utils/bookingLogic';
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
  ScrollReveal,
} from './MotionPrimitives';

export function GuideProfilePage() {
  const { state, selectedGuideId, navigate } = useApp();
  const guide =
    state.guides.find((g) => g.id === selectedGuideId) ??
    state.guides.find((g) => g.verificationStatus === 'Terverifikasi');

  if (!guide) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyStateCard
          title="Profil pemandu tidak ditemukan."
          description="Kembali ke direktori pemandu lokal Danau Toba untuk memilih mitra lain."
          actionLabel="Kembali ke Cari Guide"
          onAction={() => navigate('guides')}
        />
      </div>
    );
  }

  const isVerified = guide.verificationStatus === 'Terverifikasi';
  const guidePackages = state.packages.filter((p) => p.guideId === guide.id);
  const guideReviews = state.reviews.filter((r) => r.guideId === guide.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('guides')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F7774] hover:text-[#153B46] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Jelajahi Guide</span>
      </button>

      {/* Profile Header Card */}
      <CursorSpotlightCard
        as="section"
        lift={false}
        className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            <GuideAvatar name={guide.name} verified={isVerified} size="lg" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1">
                Profil Publik Pemandu Lokal
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46]">
                  {guide.name}
                </h1>
                {isVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D5451] bg-[#E5F1EF] px-2.5 py-1 rounded-md border border-[#BFDCD9]">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Terverifikasi
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#526063]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#B96D52]" />
                  {guide.areaLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-[#2F7774]" />
                  {guide.languages.join(', ')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#2F7774]" />
                  {guide.experienceYears} tahun pengalaman
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4 shrink-0">
            <div className="text-center">
              <p className="text-xs text-[#526063]">Rating</p>
              <p className="text-lg font-bold text-[#153B46] tabular-nums flex items-center justify-center gap-1 mt-0.5">
                <Star className="w-4 h-4 text-[#B99A62] fill-[#B99A62]" />
                {guide.rating.toFixed(1)}
              </p>
            </div>
            <div className="text-center border-x border-[#E2D9C8] px-3">
              <p className="text-xs text-[#526063]">Ulasan</p>
              <p className="text-lg font-bold text-[#153B46] tabular-nums mt-0.5">
                {guide.reviewCount}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-[#526063]">Perjalanan</p>
              <p className="text-lg font-bold text-[#153B46] tabular-nums mt-0.5">
                {guide.completedTrips}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#E2D9C8] grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-[#153B46]">Tentang Pemandu</h2>
            <p className="text-sm text-[#202A2C] leading-relaxed">{guide.bio}</p>
            <div className="pt-2 space-y-1.5 text-xs text-[#526063]">
              <p>
                <span className="font-semibold text-[#153B46]">Sertifikasi Lokal:</span>{' '}
                {guide.certification}
              </p>
              <p>
                <span className="font-semibold text-[#153B46]">Spesialisasi:</span>{' '}
                {guide.specialties.join(' · ')}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Private guide availability is not exposed on public profiles. */}
            <div className="bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <CalendarX className="w-4 h-4 text-[#2F7774]" />
                <h3 className="text-sm font-bold text-[#153B46]">Informasi Ketersediaan</h3>
              </div>
              <p className="text-xs text-[#526063] leading-relaxed">
                Jadwal pribadi pemandu tidak ditampilkan untuk umum. Ketersediaan tanggal akan
                diperiksa saat Anda mengirim permintaan pemesanan.
              </p>
            </div>

            <GuideWhatsAppPreview />
          </div>
        </div>
      </CursorSpotlightCard>

      {/* Guide Packages */}
      <ScrollReveal>
        <section className="mt-10">
          <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#153B46] mb-4">
            Paket Wisata oleh {guide.name} ({guidePackages.length})
          </h2>
          {guidePackages.length === 0 ? (
            <EmptyStateCard
              title="Belum ada paket wisata aktif."
              description="Pemandu ini belum mempublikasikan paket perjalanan ke katalog."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {guidePackages.map((pkg) => {
                const displayTitle = formatPackageDisplayTitle(pkg);
                return (
                  <CursorSpotlightCard
                    key={pkg.id}
                    as="article"
                    className="group bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl flex flex-col sm:flex-row hover:border-[#2F7774]/45"
                  >
                    <div className="sm:w-44 aspect-[4/3] sm:aspect-auto shrink-0 bg-[#EDE6D6] overflow-hidden">
                      <ImageWithFallback
                        src={resolvePackageImageUrl(pkg)}
                        alt={`${displayTitle} di ${pkg.location}`}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#2F7774]">
                          {pkg.location} · {pkg.category}
                        </p>
                        <h3 className="text-base font-bold text-[#153B46] mt-1 leading-snug">
                          {displayTitle}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#526063] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#2F7774]" />
                            {formatDurationLabel(pkg.durationHours)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Route className="w-3.5 h-3.5 text-[#2F7774]" />
                            {pkg.distanceKm} km
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#2F7774]" />
                            Maks {pkg.maxParticipants} org
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-[#526063] line-clamp-2">
                          Titik kumpul: {pkg.meetingPoint}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E2D9C8] flex items-center justify-between gap-2">
                        <div>
                          <span className="text-base font-bold text-[#153B46] tabular-nums">
                            {formatRupiah(pkg.price)}
                          </span>
                          <span className="ml-1 text-[10px] text-[#526063]">/ rombongan</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('package-detail', { packageId: pkg.id })}
                          className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] active:scale-[0.98] rounded-xl cursor-pointer transition-all"
                        >
                          Lihat &amp; Pesan
                        </button>
                      </div>
                    </div>
                  </CursorSpotlightCard>
                );
              })}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* Tourist Reviews */}
      <ScrollReveal delayMs={80}>
        <section className="mt-10">
          <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#153B46] mb-4">
            Ulasan Wisatawan ({guideReviews.length})
          </h2>
          {guideReviews.length === 0 ? (
            <EmptyStateCard
              title="Belum ada ulasan wisatawan."
              description="Ulasan akan muncul setelah wisatawan menyelesaikan perjalanan bersama pemandu ini."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guideReviews.map((rev) => {
                const matchedPkg = state.packages.find((p) => p.id === rev.packageId);
                const pkgDisplayTitle = matchedPkg
                  ? formatPackageDisplayTitle(matchedPkg)
                  : rev.packageTitle;
                return (
                  <CursorSpotlightCard
                    key={rev.id}
                    lift={false}
                    className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#153B46]">{rev.touristName}</p>
                        <p className="text-xs text-[#526063]">
                          Paket: {pkgDisplayTitle} · {formatDateId(rev.createdAt.slice(0, 10))}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              idx < rev.rating
                                ? 'fill-[#B99A62] text-[#B99A62]'
                                : 'text-[#E2D9C8]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#202A2C] leading-relaxed">{rev.comment}</p>
                  </CursorSpotlightCard>
                );
              })}
            </div>
          )}
        </section>
      </ScrollReveal>
    </div>
  );
}
