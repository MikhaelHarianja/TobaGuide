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
import { HERO_IMAGE } from '../data/seedData';
import { formatRupiah, getTodayIso } from '../utils/bookingLogic';
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';

const LOCATIONS = ['Semua', 'Samosir', 'Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur'];

export function HomePage() {
  const { state, navigate, setFilters } = useApp();
  const [location, setLocation] = useState('Semua');
  const [date, setDate] = useState('');
  const [durationFilter, setDurationFilter] = useState('Semua');
  const [participants, setParticipants] = useState(2);

  const verifiedGuides = state.guides.filter((g) => g.verificationStatus === 'Terverifikasi');
  const featuredPackages = state.packages.filter((p) => p.isFeatured).slice(0, 6);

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
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#0B3B60] overflow-hidden">
        <div className="absolute inset-0">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="Panorama Danau Toba dan Pulau Samosir pada waktu senja"
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B3B60] via-[#0B3B60]/70 to-[#0B3B60]/45" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#BAE0FC] mb-3">
              Satu Langkah, Beribu Keajaiban Toba
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight">
              Jelajahi Keindahan Toba Bersama Pemandu Lokal.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Temukan pemandu wisata lokal terverifikasi di Samosir, Parapat, Balige, dan Tele.
              Harga transparan, jadwal terkelola rapi, serta tiket digital resmi dengan titik kumpul
              yang jelas.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-10 bg-white rounded-xl p-4 sm:p-5 shadow-lg border border-[#E2E8F0]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div>
                <label
                  htmlFor="hero-location"
                  className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
                >
                  Lokasi Tujuan
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="hero-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0B3B60] focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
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
                  className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
                >
                  Tanggal
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="hero-date"
                    type="date"
                    min={getTodayIso()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0B3B60] focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hero-duration"
                  className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
                >
                  Durasi
                </label>
                <select
                  id="hero-duration"
                  value={durationFilter}
                  onChange={(e) => setDurationFilter(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0B3B60] focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                >
                  <option value="Semua">Semua Durasi</option>
                  <option value="short">Setengah Hari (≤ 4 Jam)</option>
                  <option value="full">Seharian Penuh (&gt; 4 Jam)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="hero-participants"
                  className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
                >
                  Jumlah Peserta
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="hero-participants"
                    type="number"
                    min={1}
                    max={10}
                    value={participants}
                    onChange={(e) => setParticipants(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0B3B60] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-5 bg-[#0077C8] hover:bg-[#0062A6] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Cari Guide</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Packages Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">
              Paket Wisata Populer Danau Toba
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Kurasi perjalanan budaya, fotografi, hingga trekking dataran tinggi langsung bersama
              pemandu setempat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('packages')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#0062A6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lihat Semua Paket</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPackages.map((pkg) => {
            const guide = state.guides.find((g) => g.id === pkg.guideId);
            return (
              <article
                key={pkg.id}
                className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <ImageWithFallback
                    src={pkg.imageUrl}
                    alt={pkg.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="font-medium text-[#0077C8]">{pkg.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{pkg.durationHours} jam</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#0B3B60] leading-snug">
                    {pkg.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 flex-1">
                    {pkg.shortDescription}
                  </p>

                  {guide && (
                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GuideAvatar name={guide.name} verified size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0B3B60] truncate">
                            {guide.name}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 tabular-nums">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span>{guide.rating.toFixed(1)}</span>
                            <span>({guide.reviewCount} ulasan)</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-500">Mulai dari</p>
                        <p className="text-base font-bold text-[#0B3B60] tabular-nums">
                          {formatRupiah(pkg.price)}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('package-detail', { packageId: pkg.id })}
                      className="flex-1 py-2 px-3 text-sm font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg transition-colors cursor-pointer"
                    >
                      Detail Paket
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        guide && navigate('guide-profile', { guideId: guide.id })
                      }
                      className="py-2 px-3 text-sm font-medium text-slate-600 hover:text-[#0B3B60] border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      Profil Guide
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Verified Local Guides Highlight */}
      <section className="bg-white border-y border-[#E2E8F0] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">
                Pemandu Lokal Terverifikasi
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-slate-600">
                Kenali putra-putri daerah Danau Toba yang siap memandu perjalanan Anda dengan aman
                dan berkesan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                navigate('guides');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#0062A6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Jelajahi Semua Guide ({verifiedGuides.length})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {verifiedGuides.slice(0, 3).map((guide) => {
              const guidePkgs = state.packages.filter((p) => p.guideId === guide.id);
              const lowest = guidePkgs.length
                ? Math.min(...guidePkgs.map((p) => p.price))
                : 350000;
              return (
                <div
                  key={guide.id}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <GuideAvatar name={guide.name} verified size="md" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-[#0B3B60] truncate">
                          {guide.name}
                        </h3>
                        <p className="text-xs text-slate-600">{guide.areaLabel}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0B3B60]">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            {guide.rating.toFixed(1)}
                          </span>
                          <span>·</span>
                          <span>{guide.completedTrips} perjalanan</span>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 line-clamp-2">{guide.bio}</p>
                    <p className="mt-3 text-xs text-slate-500">
                      Bahasa: {guide.languages.join(' · ')}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-500 block">Paket mulai</span>
                      <span className="text-sm font-bold text-[#0B3B60] tabular-nums">
                        {formatRupiah(lowest)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('guide-profile', { guideId: guide.id })}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors cursor-pointer"
                    >
                      Lihat Profil
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Value Proposition */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-[#EAF4FC] border border-[#BAE0FC] rounded-2xl p-6 sm:p-10">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-bold text-[#0B3B60]">
              Mengapa Memesan Pemandu di TobaGuide?
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Setiap pemesanan melewati konfirmasi ketersediaan pemandu dan verifikasi pembayaran
              berjenjang sehingga perjalanan Anda aman dan terjamin.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <BadgeCheck className="w-6 h-6 text-[#0077C8] mb-3" />
              <h3 className="text-base font-semibold text-[#0B3B60]">
                Pemandu Lokal Terverifikasi
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Identitas, sertifikasi pemandu, dan rekam jejak lokal diverifikasi langsung oleh tim
                Admin TobaGuide.
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <Wallet className="w-6 h-6 text-[#0077C8] mb-3" />
              <h3 className="text-base font-semibold text-[#0B3B60]">
                Biaya Transparan Tanpa Kejutan
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Rincian harga paket dan biaya layanan Rp 5.000 ditampilkan sejak awal sebelum Anda
                mengirim permintaan.
              </p>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <ShieldCheck className="w-6 h-6 text-[#0077C8] mb-3" />
              <h3 className="text-base font-semibold text-[#0B3B60]">
                Tiket Digital &amp; Titik Kumpul
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Setelah pembayaran diverifikasi lunas, Anda menerima E-Ticket QR unik beserta alamat
                titik kumpul resmi.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#BAE0FC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Compass className="w-5 h-5 text-[#0077C8] shrink-0" />
              <p className="text-sm font-medium text-[#0B3B60]">
                Anda pemandu wisata lokal di sekitar Danau Toba? Bergabung sebagai mitra TobaGuide.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('auth', { authTab: 'register-guide' })}
              className="px-4 py-2 text-sm font-semibold text-[#0B3B60] bg-white hover:bg-slate-50 border border-[#CBD5E1] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Daftar Sebagai Guide
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
