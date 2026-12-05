import React, { useState } from 'react';
import { Clock, MapPin, RotateCcw, Route, Search, Star, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/bookingLogic';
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
const CATEGORIES = [
  'Semua',
  'Budaya Batak',
  'Kuliner Lokal',
  'Wisata Alam',
  'Trekking',
  'Fotografi',
];

export function PackagesPage() {
  const { state, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('Semua');
  const [category, setCategory] = useState('Semua');

  const verifiedGuideIds = new Set(
    state.guides
      .filter((g) => g.verificationStatus === 'Terverifikasi')
      .map((g) => g.id)
  );

  const packages = state.packages.filter((pkg) => {
    if (!verifiedGuideIds.has(pkg.guideId)) return false;
    if (location !== 'Semua' && pkg.location !== location) return false;
    if (category !== 'Semua' && pkg.category !== category) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const displayTitle = formatPackageDisplayTitle(pkg);
      const hay = `${displayTitle} ${pkg.title} ${pkg.location} ${pkg.category} ${pkg.meetingPoint} ${pkg.shortDescription}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasActiveFilter = query.trim() !== '' || location !== 'Semua' || category !== 'Semua';

  const resetFilters = () => {
    setQuery('');
    setLocation('Semua');
    setCategory('Semua');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1.5">
          Katalog Perjalanan
        </p>
        <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#153B46] tracking-tight">
          Katalog Paket Wisata Danau Toba
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#526063] max-w-2xl">
          Pilih rute perjalanan yang disiapkan langsung oleh pemandu lokal terverifikasi lengkap
          dengan durasi, estimasi jarak, dan titik kumpul spesifik.
        </p>
      </div>

      <div className="mb-7 rounded-2xl border border-[#BFDCD9] bg-[#EDF5F4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#315B48]">Penawaran untuk wisatawan</p>
          <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#153B46] mt-1">Mulai petualangan pertamamu dengan lebih hemat.</h2>
          <p className="text-xs sm:text-sm text-[#526063] mt-1 max-w-2xl">Akun wisatawan baru berkesempatan mendapat potongan 5% hingga Rp25.000 untuk paket minimal Rp300.000. Pilih tanggal 14 hari lebih awal untuk melihat promo Early Bird 3%. Satu promo terbaik diterapkan otomatis saat pemesanan.</p>
        </div>
        <span className="shrink-0 rounded-xl bg-[#FCFBF8] border border-[#BFDCD9] px-4 py-2 text-sm font-bold text-[#245F5C]">Hemat hingga Rp25.000</span>
      </div>

      {/* Segmented Category Quick-Tabs + Search Dock */}
      <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-4 sm:p-5 mb-8 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[#E2D9C8]">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#153B46] text-[#FCFBF8] shadow-xs'
                    : 'bg-[#F6F3EC] text-[#526063] hover:text-[#153B46] hover:bg-[#E7DDCC]/70'
                }`}
              >
                {cat === 'Semua' ? 'Semua Kategori' : cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-[#526063] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Cari paket wisata"
              placeholder="Cari rute, desa wisata, atau titik kumpul..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
            />
          </div>
          <select
            aria-label="Filter lokasi paket"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
          >
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc === 'Semua' ? 'Semua Lokasi Danau Toba' : loc}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#526063]">
          <span>
            Menampilkan <strong className="text-[#153B46] tabular-nums">{packages.length}</strong>{' '}
            paket wisata tersedia
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#2F7774] hover:text-[#153B46] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {packages.length === 0 ? (
        <EmptyStateCard
          title="Tidak ada paket wisata yang cocok dengan filter tersebut."
          description="Coba ubah lokasi, kategori, atau kosongkan kata kunci pencarian Anda."
          actionLabel="Tampilkan Semua Paket"
          onAction={resetFilters}
        />
      ) : (
        <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg) => {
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
                    className="aspect-[4/3] bg-[#EDE6D6] overflow-hidden block w-full text-left cursor-pointer"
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
                    </div>
                    <h2 className="text-base sm:text-lg font-semibold text-[#153B46] leading-snug">
                      <button
                        type="button"
                        onClick={() => navigate('package-detail', { packageId: pkg.id })}
                        className="text-left hover:text-[#2F7774] transition-colors cursor-pointer"
                      >
                        {displayTitle}
                      </button>
                    </h2>
                    <p className="mt-2 text-sm text-[#526063] line-clamp-2 flex-1 leading-relaxed">
                      {pkg.shortDescription}
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#526063] tabular-nums">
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
                        Maks {pkg.maxParticipants} peserta
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#526063] flex items-center gap-1.5">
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
                              <Star className="w-3 h-3 text-[#B99A62] fill-[#B99A62]" />
                              {guide.rating.toFixed(1)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-bold text-[#153B46] tabular-nums">
                            {formatRupiah(pkg.price)}
                          </span>
                          <span className="ml-1 text-[10px] text-[#526063]">/ rombongan</span>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate('package-detail', { packageId: pkg.id })}
                      className="mt-4 w-full py-2.5 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] active:scale-[0.99] rounded-xl transition-all cursor-pointer"
                    >
                      Lihat Detail Paket
                    </button>
                  </div>
                </CursorSpotlightCard>
              );
            })}
          </div>
        </ScrollReveal>
      )}
    </div>
  );
}
