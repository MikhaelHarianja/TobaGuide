import React from 'react';
import {
  BadgeCheck,
  Clock,
  MapPin,
  RotateCcw,
  Route,
  Search,
  Star,
  Users,
} from 'lucide-react';
import { DEFAULT_FILTERS, useApp } from '../context/AppContext';
import { filterAndSortGuides, formatRupiah, getTodayIso } from '../utils/bookingLogic';
import { GuideAvatar } from './GuideAvatar';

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
  const results = filterAndSortGuides(state.guides, state.packages, filters);

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">
          Cari Pemandu Wisata Lokal
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Filter berdasarkan area Danau Toba, spesialisasi perjalanan, bahasa, dan rentang harga.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B3B60]">Filter Pencarian</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0077C8] hover:text-[#0062A6] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div>
            <label htmlFor="filter-query" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
              Kata Kunci
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="filter-query"
                type="text"
                placeholder="Nama guide atau destinasi..."
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-location" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
              Lokasi
            </label>
            <select
              id="filter-location"
              value={filters.location}
              onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'Semua' ? 'Semua Lokasi' : loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-specialty" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
              Spesialisasi
            </label>
            <select
              id="filter-specialty"
              value={filters.specialty}
              onChange={(e) => setFilters((f) => ({ ...f, specialty: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
            >
              {SPECIALTIES.map((spec) => (
                <option key={spec} value={spec}>
                  {spec === 'Semua' ? 'Semua Spesialisasi' : spec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-language" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
              Bahasa Dikuasai
            </label>
            <select
              id="filter-language"
              value={filters.language}
              onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang === 'Semua' ? 'Semua Bahasa' : lang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
              Cek Ketersediaan Tanggal
            </label>
            <input
              id="filter-date"
              type="date"
              min={getTodayIso()}
              value={filters.date}
              onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="filter-price" className="text-xs font-semibold text-[#0B3B60]">
                Maksimal Harga Paket
              </label>
              <span className="text-xs font-semibold text-[#0077C8] tabular-nums">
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
              onChange={(e) =>
                setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }))
              }
              className="w-full accent-[#0077C8]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums mt-1">
              <span>Rp 300rb</span>
              <span>Rp 800rb</span>
            </div>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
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
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
            >
              <option value="rating">Rating Tertinggi</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </select>
          </div>
        </aside>

        {/* Guide Results */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-xl px-5 py-3.5">
            <p className="text-sm text-slate-600">
              Menampilkan{' '}
              <span className="font-bold text-[#0B3B60] tabular-nums">{results.length}</span>{' '}
              pemandu lokal terverifikasi
              {filters.location !== 'Semua' && ` di ${filters.location}`}
              {filters.date && ` tersedia pada ${filters.date}`}
            </p>
          </div>

          {results.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
              <p className="text-base font-semibold text-[#0B3B60]">
                Tidak ada pemandu yang sesuai dengan kombinasi filter Anda.
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Coba naikkan batas harga maksimal, ubah lokasi, atau kosongkan tanggal pencarian.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {results.map(({ guide, packages, lowestPrice }) => {
                const featuredPkg = packages[0];
                return (
                  <article
                    key={guide.id}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <GuideAvatar name={guide.name} verified size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-[#0B3B60]">{guide.name}</h2>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0077C8]">
                              <BadgeCheck className="w-4 h-4" />
                              <span>Terverifikasi</span>
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#0077C8]" />
                              {guide.areaLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0B3B60] tabular-nums">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              {guide.rating.toFixed(1)} ({guide.reviewCount} ulasan)
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Bahasa: {guide.languages.join(', ')}</span>
                          </div>

                          <p className="mt-2.5 text-sm text-slate-600 line-clamp-2">
                            {guide.bio}
                          </p>

                          <p className="mt-2.5 text-xs text-slate-500">
                            Spesialisasi: {guide.specialties.join(' · ')}
                          </p>

                          {/* Featured Package Snapshot */}
                          {featuredPkg && (
                            <div className="mt-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#0B3B60]">
                                  Paket Unggulan: {featuredPkg.title}
                                </span>
                                <span className="text-xs font-bold text-[#0077C8] tabular-nums">
                                  {formatRupiah(featuredPkg.price)}
                                </span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  {featuredPkg.durationHours} jam
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Route className="w-3.5 h-3.5 text-slate-400" />
                                  {featuredPkg.distanceKm} km
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  Maks {featuredPkg.maxParticipants} peserta
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 md:w-48 shrink-0 border-t md:border-t-0 md:border-l border-[#E2E8F0] pt-4 md:pt-0 md:pl-6">
                        <div className="md:text-right">
                          <span className="text-xs text-slate-500 block">Harga mulai</span>
                          <span className="text-xl font-bold text-[#0B3B60] tabular-nums">
                            {formatRupiah(lowestPrice)}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            + Biaya layanan Rp 5.000
                          </span>
                        </div>
                        <div className="flex flex-col gap-2 w-auto md:w-full">
                          <button
                            type="button"
                            onClick={() => navigate('guide-profile', { guideId: guide.id })}
                            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Lihat Profil
                          </button>
                          {featuredPkg && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate('package-detail', { packageId: featuredPkg.id })
                              }
                              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Pilih Paket
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
