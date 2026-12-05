import React, { useState } from 'react';
import {
  BadgeCheck,
  CalendarX,
  Clock,
  MapPin,
  RotateCcw,
  Route,
  Search,
  SlidersHorizontal,
  Star,
  Users,
} from 'lucide-react';
import { DEFAULT_FILTERS, useApp } from '../context/AppContext';
import { filterAndSortGuides, formatDateId, formatRupiah, getTodayIso } from '../utils/bookingLogic';
import {
  formatDurationLabel,
  formatPackageDisplayTitle,
  resolvePackageImageUrl,
} from '../utils/packageDisplay';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import {
  CursorSpotlightCard,
  EmptyStateCard,
  ScrollReveal,
} from './MotionPrimitives';

const LOCATIONS = ['Semua', 'Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur'];
const SPECIALTIES = [
  'Semua',
  'Budaya Batak',
  'Kuliner Lokal',
  'Wisata Alam',
  'Trekking',
  'Fotografi',
];
const LANGUAGES = ['Semua', 'Indonesia', 'Inggris', 'Batak'];

export function ExploreGuidesPage() {
  const { state, filters, setFilters, navigate } = useApp();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const results = filterAndSortGuides(state.guides, state.packages, filters);
  const todayIso = getTodayIso();

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1.5">
            Direktori Pemandu Lokal
          </p>
          <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#153B46] tracking-tight">
            Cari Pemandu Wisata Lokal
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#526063] max-w-2xl">
            Filter berdasarkan area Danau Toba, spesialisasi perjalanan, bahasa yang dikuasai, dan
            ketersediaan tanggal.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileFilterOpen((o) => !o)}
          aria-expanded={mobileFilterOpen}
          className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#153B46] bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl cursor-pointer self-start"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#2F7774]" />
          <span>{mobileFilterOpen ? 'Tutup Filter' : 'Filter Pencarian'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`${
            mobileFilterOpen ? 'block' : 'hidden'
          } lg:block lg:col-span-4 xl:col-span-3 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 space-y-5 lg:sticky lg:top-24`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E2D9C8]">
            <h2 className="text-base font-bold text-[#153B46]">Filter Pencarian</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F7774] hover:text-[#153B46] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="filter-query"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Kata Kunci
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#526063] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="filter-query"
                type="text"
                placeholder="Nama guide atau destinasi..."
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-location"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Lokasi
            </label>
            <select
              id="filter-location"
              value={filters.location}
              onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'Semua' ? 'Semua Lokasi' : loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-specialty"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Spesialisasi
            </label>
            <select
              id="filter-specialty"
              value={filters.specialty}
              onChange={(e) => setFilters((f) => ({ ...f, specialty: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            >
              {SPECIALTIES.map((spec) => (
                <option key={spec} value={spec}>
                  {spec === 'Semua' ? 'Semua Spesialisasi' : spec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-language"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Bahasa Dikuasai
            </label>
            <select
              id="filter-language"
              value={filters.language}
              onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang === 'Semua' ? 'Semua Bahasa' : lang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-date"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Cek Ketersediaan Tanggal
            </label>
            <input
              id="filter-date"
              type="date"
              min={todayIso}
              value={filters.date}
              onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="filter-price" className="text-xs font-semibold text-[#153B46]">
                Maksimal Harga Paket
              </label>
              <span className="text-xs font-semibold text-[#2F7774] tabular-nums">
                {formatRupiah(filters.maxPrice)}
              </span>
            </div>
            <input
              id="filter-price"
              type="range"
              min={300000}
              max={800000}
              step={25000}
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }))}
              className="w-full accent-[#2F7774]"
            />
            <div className="flex justify-between text-[11px] text-[#526063] tabular-nums mt-1">
              <span>Rp 300rb</span>
              <span>Rp 800rb</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-sort"
              className="block text-xs font-semibold text-[#153B46] mb-1.5"
            >
              Urutkan Hasil
            </label>
            <select
              id="filter-sort"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as typeof filters.sortBy,
                }))
              }
              className="w-full px-3 py-2 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            >
              <option value="rating">Rating Tertinggi</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </select>
          </div>
        </aside>

        {/* Guide Results */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl px-5 py-3.5">
            <p className="text-sm text-[#526063]">
              Menampilkan{' '}
              <span className="font-bold text-[#153B46] tabular-nums">{results.length}</span>{' '}
              pemandu lokal terverifikasi
              {filters.location !== 'Semua' && ` di ${filters.location}`}
              {filters.date && ` tersedia pada ${filters.date}`}
            </p>
          </div>

          {results.length === 0 ? (
            <EmptyStateCard
              title="Tidak ada pemandu yang sesuai dengan kombinasi filter Anda."
              description="Coba naikkan batas harga maksimal, ubah lokasi, atau kosongkan tanggal pencarian."
              actionLabel="Reset Semua Filter"
              onAction={resetFilters}
            />
          ) : (
            <ScrollReveal>
              <div className="space-y-4">
                {results.map(({ guide, packages, lowestPrice }) => {
                  const featuredPkg = packages[0];
                  const isVerified = guide.verificationStatus === 'Terverifikasi';
                  const nextBlockedDate = [...guide.unavailableDates]
                    .filter((d) => d >= todayIso)
                    .sort()[0];
                  return (
                    <CursorSpotlightCard
                      key={guide.id}
                      as="article"
                      className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 sm:p-6 hover:border-[#2F7774]/45"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                        <div className="flex items-start gap-4 flex-1 min-w-0">
                          <GuideAvatar name={guide.name} verified={isVerified} size="lg" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-lg font-bold text-[#153B46]">{guide.name}</h2>
                              {isVerified && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F7774]">
                                  <BadgeCheck className="w-4 h-4" />
                                  <span>Terverifikasi</span>
                                </span>
                              )}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526063]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#B96D52]" />
                                {guide.areaLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-[#153B46] tabular-nums">
                                <Star className="w-3.5 h-3.5 text-[#B99A62] fill-[#B99A62]" />
                                {guide.rating.toFixed(1)} ({guide.reviewCount} ulasan)
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Bahasa: {guide.languages.join(', ')}</span>
                            </div>

                            <p className="mt-2.5 text-sm text-[#202A2C] line-clamp-2 leading-relaxed">
                              {guide.bio}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526063]">
                              <span>
                                <span className="font-semibold text-[#153B46]">Spesialisasi:</span>{' '}
                                {guide.specialties.join(' · ')}
                              </span>
                              {nextBlockedDate && (
                                <span className="inline-flex items-center gap-1 text-[#8E2B24]">
                                  <CalendarX className="w-3.5 h-3.5 shrink-0" />
                                  <span>Penuh terdekat: {formatDateId(nextBlockedDate)}</span>
                                </span>
                              )}
                            </div>

                            {/* Featured Package Snapshot with Real Thumbnail */}
                            {featuredPkg && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate('package-detail', { packageId: featuredPkg.id })
                                }
                                className="mt-4 w-full text-left bg-[#F6F3EC] hover:bg-[#EDE6D6]/80 border border-[#E2D9C8] rounded-xl p-3 flex items-center gap-3.5 transition-colors cursor-pointer group"
                              >
                                <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EDE6D6] shrink-0">
                                  <ImageWithFallback
                                    src={resolvePackageImageUrl(featuredPkg)}
                                    alt={formatPackageDisplayTitle(featuredPkg)}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#153B46] truncate">
                                      Paket Unggulan: {formatPackageDisplayTitle(featuredPkg)}
                                    </span>
                                    <span className="text-xs font-bold text-[#2F7774] tabular-nums shrink-0">
                                      {formatRupiah(featuredPkg.price)} / grup
                                    </span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526063] tabular-nums">
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5 text-[#2F7774]" />
                                      {formatDurationLabel(featuredPkg.durationHours)}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Route className="w-3.5 h-3.5 text-[#2F7774]" />
                                      {featuredPkg.distanceKm} km
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Users className="w-3.5 h-3.5 text-[#2F7774]" />
                                      Maks {featuredPkg.maxParticipants} peserta
                                    </span>
                                  </div>
                                </div>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 md:w-48 shrink-0 border-t md:border-t-0 md:border-l border-[#E2D9C8] pt-4 md:pt-0 md:pl-6">
                          <div className="md:text-right">
                            <span className="text-xs text-[#526063] block">Harga mulai / rombongan</span>
                            <span className="text-xl font-bold text-[#153B46] tabular-nums">
                              {formatRupiah(lowestPrice)}
                            </span>
                            <span className="text-[11px] text-[#526063] block">
                              + Biaya layanan Rp 5.000
                            </span>
                          </div>
                          <div className="flex flex-col gap-2 w-auto md:w-full">
                            <button
                              type="button"
                              onClick={() => navigate('guide-profile', { guideId: guide.id })}
                              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Lihat Profil
                            </button>
                            {featuredPkg && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate('package-detail', { packageId: featuredPkg.id })
                                }
                                className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                              >
                                Pilih Paket
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CursorSpotlightCard>
                  );
                })}
              </div>
            </ScrollReveal>
          )}
        </div>
      </div>
    </div>
  );
}
