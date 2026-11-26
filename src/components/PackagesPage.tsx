import React, { useState } from 'react';
import { Clock, MapPin, Route, Search, Star, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRupiah } from '../utils/bookingLogic';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';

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
      const hay = `${pkg.title} ${pkg.location} ${pkg.category} ${pkg.meetingPoint} ${pkg.shortDescription}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">
          Katalog Paket Wisata Danau Toba
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Pilih rute perjalanan yang sudah disiapkan pemandu lokal terverifikasi beserta estimasi
          durasi, jarak, dan titik kumpul.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 mb-8 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Cari paket wisata"
            placeholder="Cari nama paket atau titik kumpul..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
          />
        </div>
        <select
          aria-label="Filter lokasi paket"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
        >
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc === 'Semua' ? 'Semua Lokasi' : loc}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter kategori paket"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'Semua' ? 'Semua Kategori' : cat}
            </option>
          ))}
        </select>
      </div>

      {packages.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-[#0B3B60]">
            Tidak ada paket wisata yang cocok dengan filter tersebut.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLocation('Semua');
              setCategory('Semua');
            }}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
          >
            Tampilkan Semua Paket
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg) => {
            const guide = state.guides.find((g) => g.id === pkg.guideId);
            return (
              <article
                key={pkg.id}
                className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <ImageWithFallback
                    src={pkg.imageUrl}
                    alt={pkg.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-[#0077C8]">{pkg.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.category}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0B3B60]">{pkg.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">
                    {pkg.shortDescription}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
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
                      Maks {pkg.maxParticipants} peserta
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0077C8] shrink-0" />
                    <span className="truncate">Titik kumpul: {pkg.meetingPoint}</span>
                  </p>

                  {guide && (
                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GuideAvatar name={guide.name} verified size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0B3B60] truncate">
                            {guide.name}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 tabular-nums">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                            {guide.rating.toFixed(1)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-bold text-[#0B3B60] tabular-nums">
                          {formatRupiah(pkg.price)}
                        </span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate('package-detail', { packageId: pkg.id })}
                    className="mt-4 w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors cursor-pointer"
                  >
                    Lihat Detail Paket
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
