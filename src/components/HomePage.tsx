import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp, DEFAULT_FILTERS } from '../context/AppContext';
import { HERO_IMAGE, IMG_SAMOSIR_CULTURE, IMG_TELE_SIPINSUR } from '../data/seedData';
import { formatRupiah, getTodayIso } from '../utils/bookingLogic';
import {
  REGIONAL_DESTINATIONS,
  formatDurationLabel,
  formatPackageDisplayTitle,
  resolvePackageImageUrl,
} from '../utils/packageDisplay';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import {
  CursorSpotlightCard,
  GorgaDivider,
  HeroInteractiveBackdrop,
  ParallaxFrame,
  ScrollReveal,
} from './MotionPrimitives';

const LOCATIONS = ['Semua', 'Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur'];

export function HomePage() {
  const { state, navigate, setFilters } = useApp();
  const [location, setLocation] = useState('Semua');
  const [date, setDate] = useState('');
  const [durationFilter, setDurationFilter] = useState('Semua');
  const [participants, setParticipants] = useState(2);
  const [activeRegionLoc, setActiveRegionLoc] = useState<string>(REGIONAL_DESTINATIONS[0].location);

  const verifiedGuides = state.guides.filter((g) => g.verificationStatus === 'Terverifikasi');
  const featuredPackages = state.packages.filter((p) => p.isFeatured).slice(0, 6);
  const spotlightPkg = featuredPackages[0] ?? state.packages[0];
  const activeRegion =
    REGIONAL_DESTINATIONS.find((r) => r.location === activeRegionLoc) ?? REGIONAL_DESTINATIONS[0];
  const activeRegionPackages = state.packages.filter(
    (p) =>
      p.location === activeRegion.location &&
      verifiedGuides.some((g) => g.id === p.guideId)
  );
  const activeRegionGuideCount = verifiedGuides.filter(
    (g) =>
      g.location === activeRegion.location ||
      g.areaLabel.toLowerCase().includes(activeRegion.location.toLowerCase()) ||
      activeRegionPackages.some((p) => p.guideId === g.id)
  ).length;

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({
      ...DEFAULT_FILTERS,
      location,
      date,
      durationFilter,
      participants,
    });
    navigate('guides');
  };

  return (
    <div className="bg-[#F6F3EC]">
      {/* Editorial Split Hero Section */}
      <HeroInteractiveBackdrop
        imageElement={
          <ImageWithFallback
            src={HERO_IMAGE}
            loading="eager"
            alt="Panorama Danau Toba dan perbukitan hijau Pulau Samosir di Sumatera Utara"
            className="w-full h-full object-cover opacity-35"
          />
        }
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Proposition */}
            <div className="lg:col-span-7">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#E7DDCC] mb-3.5">
                Satu Langkah, Beribu Keajaiban Toba
              </p>
              <h1 className="font-editorial text-[clamp(2.2rem,3.9vw,3.35rem)] font-semibold text-[#FCFBF8] tracking-tight leading-[1.1]">
                Jelajahi Keindahan Danau Toba Bersama Pemandu Lokal Terpercaya.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#EDE6D6] max-w-2xl leading-relaxed">
                Temukan pemandu wisata lokal terverifikasi di Samosir, Parapat, Balige, dan Tele.
                Rute autentik, biaya transparan sejak awal, kalender jadwal jelas, dan tiket
                digital resmi dengan titik kumpul terukur.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('packages')}
                  className="px-5 py-3 bg-[#FCFBF8] hover:bg-[#EDE6D6] active:scale-[0.98] text-[#153B46] text-sm font-semibold rounded-xl transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-sm"
                >
                  <span>Jelajahi Paket Wisata</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    navigate('guides');
                  }}
                  className="px-5 py-3 bg-[#153B46]/70 hover:bg-[#153B46] active:scale-[0.98] text-[#FCFBF8] border border-[#E7DDCC]/40 text-sm font-semibold rounded-xl transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer backdrop-blur-[2px]"
                >
                  <span>Temukan Pemandu Lokal</span>
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-[#FCFBF8]/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#EDE6D6]">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-[#B99A62]" />
                  <span>{verifiedGuides.length} Pemandu Terverifikasi</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-[#FCFBF8]/30">
                  ·
                </span>
                <span>{state.packages.length} Rute Wisata Kurasi</span>
                <span aria-hidden="true" className="hidden sm:inline text-[#FCFBF8]/30">
                  ·
                </span>
                <span>6 Kawasan Kaldera Toba</span>
              </div>
            </div>

            {/* Right Framed Editorial Visual Showcase (Desktop) */}
            <div className="hidden lg:flex lg:col-span-5 flex-col gap-3">
              <div className="relative rounded-2xl overflow-hidden border border-[#FCFBF8]/20 shadow-2xl bg-[#0F2A32] aspect-[16/10]">
                <ParallaxFrame className="w-full h-full" strength={12}>
                  <ImageWithFallback
                    src={HERO_IMAGE}
                    loading="eager"
                    alt="Lanskap Kaldera Danau Toba dan Pulau Samosir"
                    className="w-full h-full object-cover"
                  />
                </ParallaxFrame>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B2229]/85 via-[#0B2229]/20 to-transparent pointer-events-none" />
                {spotlightPkg && (
                  <button
                    type="button"
                    onClick={() => navigate('package-detail', { packageId: spotlightPkg.id })}
                    className="absolute bottom-3.5 left-3.5 right-3.5 bg-[#FCFBF8]/95 hover:bg-[#FCFBF8] text-left rounded-xl p-3.5 border border-[#E2D9C8] shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2F7774]">
                        Sorotan Rute · {spotlightPkg.location}
                      </p>
                      <p className="text-sm font-semibold text-[#153B46] truncate mt-0.5">
                        {formatPackageDisplayTitle(spotlightPkg)}
                      </p>
                      <p className="text-xs text-[#526063] tabular-nums mt-0.5">
                        Mulai {formatRupiah(spotlightPkg.price)} / rombongan · Kumpul di{' '}
                        {spotlightPkg.meetingPoint}
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-[#153B46] text-[#FCFBF8] flex items-center justify-center shrink-0 group-hover:bg-[#2F7774] transition-colors">
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate('package-detail', { packageId: 'pkg-jelajah-samosir' })}
                  className="group relative rounded-xl overflow-hidden aspect-[16/9] border border-[#FCFBF8]/20 text-left cursor-pointer"
                >
                  <ImageWithFallback
                    src={IMG_SAMOSIR_CULTURE}
                    loading="eager"
                    alt="Desa Budaya Huta Siallagan di Samosir"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2229]/85 via-[#0B2229]/25 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <p className="text-[11px] font-semibold text-[#E7DDCC]">Tomok · Budaya Batak</p>
                    <p className="text-xs font-semibold text-[#FCFBF8] truncate">
                      Huta Siallagan &amp; Tomok
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('package-detail', { packageId: 'pkg-trekking-tele' })}
                  className="group relative rounded-xl overflow-hidden aspect-[16/9] border border-[#FCFBF8]/20 text-left cursor-pointer"
                >
                  <ImageWithFallback
                    src={IMG_TELE_SIPINSUR}
                    loading="eager"
                    alt="Perbukitan pinus Menara Pandang Tele dan Sipinsur"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2229]/85 via-[#0B2229]/25 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <p className="text-[11px] font-semibold text-[#E7DDCC]">
                      Tele &amp; Sipinsur · Trekking
                    </p>
                    <p className="text-xs font-semibold text-[#FCFBF8] truncate">
                      Hutan Pinus &amp; Kaldera
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </HeroInteractiveBackdrop>

      {/* Elevated Warm Ivory Explorer Search Dock */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <form
          onSubmit={handleHeroSearch}
          className="bg-[#FCFBF8] rounded-2xl p-4 sm:p-5 shadow-lg border border-[#E2D9C8]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label
                htmlFor="hero-location"
                className="block text-xs font-semibold text-[#153B46] mb-1.5"
              >
                Lokasi Tujuan
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="hero-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === 'Semua' ? 'Semua Area Toba' : loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="hero-date"
                className="block text-xs font-semibold text-[#153B46] mb-1.5"
              >
                Tanggal
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="hero-date"
                  type="date"
                  min={getTodayIso()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="hero-duration"
                className="block text-xs font-semibold text-[#153B46] mb-1.5"
              >
                Durasi
              </label>
              <select
                id="hero-duration"
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              >
                <option value="Semua">Semua Durasi</option>
                <option value="short">Setengah Hari (≤ 4 Jam)</option>
                <option value="full">Seharian Penuh (&gt; 4 Jam)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="hero-participants"
                className="block text-xs font-semibold text-[#153B46] mb-1.5"
              >
                Jumlah Peserta
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="hero-participants"
                  type="number"
                  min={1}
                  max={10}
                  value={participants}
                  onChange={(e) => setParticipants(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-5 bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] text-[#FCFBF8] text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-sm"
            >
              <Search className="w-4 h-4" />
              <span>Cari Guide</span>
            </button>
          </div>
        </form>
      </div>

      {/* Featured Packages Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1.5">
              Rute Pilihan Kurasi
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] tracking-tight">
              Paket Wisata Populer Danau Toba
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#526063] max-w-2xl">
              Perjalanan budaya Batak, fotografi senja, hingga trekking kaldera bersama pemandu
              lokal yang mengenal setiap sudut daerah.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('packages')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F7774] hover:text-[#153B46] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>Lihat Semua Paket ({state.packages.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredPackages.map((pkg) => {
              const guide = state.guides.find((g) => g.id === pkg.guideId);
              const displayTitle = formatPackageDisplayTitle(pkg);
              const imgSrc = resolvePackageImageUrl(pkg);
              return (
                <CursorSpotlightCard
                  key={pkg.id}
                  as="article"
                  className="group bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl flex flex-col hover:border-[#2F7774]/45"
                >
                  <button
                    type="button"
                    onClick={() => navigate('package-detail', { packageId: pkg.id })}
                    className="aspect-[4/3] overflow-hidden bg-[#EDE6D6] block w-full text-left cursor-pointer"
                  >
                    <ImageWithFallback
                      src={imgSrc}
                      alt={`${displayTitle} di ${pkg.location}`}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                    />
                  </button>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#526063] mb-1.5">
                      <span className="font-semibold text-[#2F7774]">{pkg.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDurationLabel(pkg.durationHours)}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-[#153B46] leading-snug">
                      <button
                        type="button"
                        onClick={() => navigate('package-detail', { packageId: pkg.id })}
                        className="text-left hover:text-[#2F7774] transition-colors cursor-pointer"
                      >
                        {displayTitle}
                      </button>
                    </h3>
                    <p className="mt-2 text-sm text-[#526063] line-clamp-2 flex-1 leading-relaxed">
                      {pkg.shortDescription}
                    </p>

                    <p className="mt-2.5 text-xs text-[#526063] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#B96D52] shrink-0" />
                      <span className="truncate">Titik kumpul: {pkg.meetingPoint}</span>
                    </p>

                    {guide && (
                      <div className="mt-4 pt-3.5 border-t border-[#E2D9C8] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GuideAvatar
                            name={guide.name}
                            verified={guide.verificationStatus === 'Terverifikasi'}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#153B46] truncate">
                              {guide.name}
                            </p>
                            <p className="text-xs text-[#526063] flex items-center gap-1 tabular-nums">
                              <Star className="w-3.5 h-3.5 text-[#B99A62] fill-[#B99A62]" />
                              <span>{guide.rating.toFixed(1)}</span>
                              <span>({guide.reviewCount} ulasan)</span>
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[11px] text-[#526063]">Mulai / rombongan</p>
                          <p className="text-base font-bold text-[#153B46] tabular-nums">
                            {formatRupiah(pkg.price)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('package-detail', { packageId: pkg.id })}
                        className="flex-1 py-2.5 px-3 text-sm font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                      >
                        Detail Paket
                      </button>
                      <button
                        type="button"
                        onClick={() => guide && navigate('guide-profile', { guideId: guide.id })}
                        className="py-2.5 px-3 text-sm font-medium text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/75 border border-[#D8CEB8] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Profil Guide
                      </button>
                    </div>
                  </div>
                </CursorSpotlightCard>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* Interactive Regional Explorer (Split Spotlight + 6 Areas) */}
      <section className="bg-[#FCFBF8] border-y border-[#E2D9C8] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B96D52] mb-1.5">
              Peta Kawasan Kaldera
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] tracking-tight">
              Kenali Wilayah Wisata di Sekitar Danau Toba
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#526063]">
              Pilih salah satu kawasan untuk melihat sorotan destinasi serta pemandu lokal yang
              bertugas di area tersebut.
            </p>
          </div>

          <ScrollReveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Interactive Numbered Region Selector */}
              <div className="lg:col-span-5 flex flex-col gap-2">
                {REGIONAL_DESTINATIONS.map((region, idx) => {
                  const isActive = region.location === activeRegion.location;
                  return (
                    <button
                      key={region.location}
                      type="button"
                      onClick={() => setActiveRegionLoc(region.location)}
                      className={`text-left rounded-xl px-4 py-3.5 border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-[#153B46] text-[#FCFBF8] border-[#153B46] shadow-sm translate-x-0.5'
                          : 'bg-[#F6F3EC]/75 hover:bg-[#F6F3EC] text-[#153B46] border-[#E2D9C8]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                            isActive ? 'text-[#B99A62]' : 'text-[#2F7774]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-editorial text-base font-semibold leading-tight truncate">
                            {region.location}
                          </h3>
                          <p
                            className={`text-xs truncate mt-0.5 ${
                              isActive ? 'text-[#EDE6D6]' : 'text-[#526063]'
                            }`}
                          >
                            {region.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isActive ? 'text-[#FCFBF8] translate-x-0.5' : 'text-[#526063]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active Region Live Spotlight Card */}
              <div
                key={activeRegion.location}
                className="lg:col-span-7 bg-[#F6F3EC] border border-[#E2D9C8] rounded-2xl overflow-hidden flex flex-col page-enter"
              >
                <ParallaxFrame className="aspect-[16/9] bg-[#EDE6D6]" strength={8}>
                  <ImageWithFallback
                    src={activeRegion.imageUrl}
                    alt={`Kawasan ${activeRegion.location} — ${activeRegion.landmark}`}
                    className="w-full h-full object-cover transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A32]/85 via-[#0F2A32]/15 to-transparent pointer-events-none" />
                  <div className="absolute bottom-4 left-5 right-5 text-[#FCFBF8] pointer-events-none">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E7DDCC]">
                      {activeRegion.subtitle}
                    </p>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
                      {activeRegion.location}
                    </h3>
                  </div>
                </ParallaxFrame>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold text-[#2F7774]">
                      Sorotan Area: {activeRegion.landmark}
                    </p>
                    <p className="mt-2 text-sm sm:text-base text-[#202A2C] leading-relaxed">
                      {activeRegion.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#526063] tabular-nums">
                      <span>
                        <strong className="text-[#153B46]">{activeRegionGuideCount}</strong> Pemandu
                        Terverifikasi
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="text-[#153B46]">{activeRegionPackages.length}</strong>{' '}
                        Paket Rute Tersedia
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E2D9C8]">
                    <button
                      type="button"
                      onClick={() => {
                        setFilters({
                          ...DEFAULT_FILTERS,
                          location: activeRegion.location,
                        });
                        navigate('guides');
                      }}
                      className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] rounded-xl inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-all"
                    >
                      <span>Lihat Pemandu di {activeRegion.location}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('packages')}
                      className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#153B46] bg-[#FCFBF8] hover:bg-[#E7DDCC]/70 border border-[#D8CEB8] rounded-xl whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Lihat Semua Paket
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Verified Local Guides Highlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1.5">
              Mitra Pemandu Resmi
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] tracking-tight">
              Pemandu Lokal Terverifikasi
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#526063]">
              Kenali putra-putri daerah Danau Toba yang siap menemani perjalanan Anda dengan aman
              dan berkesan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilters(DEFAULT_FILTERS);
              navigate('guides');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F7774] hover:text-[#153B46] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>Jelajahi Semua Guide ({verifiedGuides.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {verifiedGuides.slice(0, 6).map((guide) => {
              const guidePkgs = state.packages.filter((p) => p.guideId === guide.id);
              const lowest = guidePkgs.length
                ? Math.min(...guidePkgs.map((p) => p.price))
                : 350000;
              return (
                <CursorSpotlightCard
                  key={guide.id}
                  className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 flex flex-col justify-between hover:border-[#2F7774]/45"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <GuideAvatar name={guide.name} verified size="md" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-[#153B46] truncate">
                          {guide.name}
                        </h3>
                        <p className="text-xs text-[#526063]">{guide.areaLabel}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-[#526063] tabular-nums">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#153B46]">
                            <Star className="w-3.5 h-3.5 text-[#B99A62] fill-[#B99A62]" />
                            {guide.rating.toFixed(1)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{guide.completedTrips} perjalanan</span>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3.5 text-sm text-[#526063] line-clamp-2 leading-relaxed">
                      {guide.bio}
                    </p>
                    <p className="mt-3 text-xs text-[#526063]">
                      <span className="font-semibold text-[#153B46]">Bahasa:</span>{' '}
                      {guide.languages.join(' · ')}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#E2D9C8] flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-[#526063] block">Paket mulai</span>
                      <span className="text-sm font-bold text-[#153B46] tabular-nums">
                        {formatRupiah(lowest)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('guide-profile', { guideId: guide.id })}
                      className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                    >
                      Lihat Profil
                    </button>
                  </div>
                </CursorSpotlightCard>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* Platform Trust & Mitra CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <ScrollReveal>
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-3xl p-6 sm:p-10">
            <GorgaDivider tone="warm" className="mb-8" />

            <div className="max-w-2xl mb-8">
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46]">
                Mengapa Memesan Pemandu di TobaGuide?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#526063] leading-relaxed">
                Setiap pemesanan melewati konfirmasi ketersediaan pemandu dan verifikasi pembayaran
                berjenjang agar perjalanan Anda di Danau Toba terasa tenang dan terjamin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/70 border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40"
              >
                <BadgeCheck className="w-6 h-6 text-[#2F7774] mb-3" />
                <h3 className="text-base font-semibold text-[#153B46]">
                  Pemandu Lokal Terverifikasi
                </h3>
                <p className="mt-1.5 text-sm text-[#526063] leading-relaxed">
                  Identitas, sertifikasi pemandu, dan rekam jejak lokal diperiksa langsung oleh tim
                  Admin TobaGuide sebelum tampil di katalog.
                </p>
              </CursorSpotlightCard>
              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/70 border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40"
              >
                <Wallet className="w-6 h-6 text-[#2F7774] mb-3" />
                <h3 className="text-base font-semibold text-[#153B46]">
                  Biaya Transparan Sejak Awal
                </h3>
                <p className="mt-1.5 text-sm text-[#526063] leading-relaxed">
                  Rincian harga paket dan biaya layanan Rp 5.000 ditampilkan terbuka sebelum Anda
                  mengirim permintaan perjalanan.
                </p>
              </CursorSpotlightCard>
              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/70 border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40"
              >
                <ShieldCheck className="w-6 h-6 text-[#2F7774] mb-3" />
                <h3 className="text-base font-semibold text-[#153B46]">
                  Tiket Digital &amp; Titik Kumpul
                </h3>
                <p className="mt-1.5 text-sm text-[#526063] leading-relaxed">
                  Setelah pembayaran diverifikasi lunas, Anda menerima E-Ticket QR unik lengkap
                  dengan alamat titik kumpul resmi.
                </p>
              </CursorSpotlightCard>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E2D9C8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Compass className="w-5 h-5 text-[#B96D52] shrink-0" />
                <p className="text-sm font-medium text-[#153B46]">
                  Anda pemandu wisata lokal di sekitar Danau Toba? Bergabunglah sebagai mitra
                  TobaGuide.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('auth', { authTab: 'register-guide' })}
                className="px-4 py-2.5 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Daftar Sebagai Guide
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
