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
import { GuideAvatar } from './GuideAvatar';
import { ImageWithFallback } from './ImageWithFallback';
import { GuideWhatsAppPreview } from './GuideWhatsAppPreview';

export function PackageDetailPage() {
  const { state, selectedPackageId, navigate, startPackageBooking } = useApp();
  const pkg =
    state.packages.find((p) => p.id === selectedPackageId) ?? state.packages[0];

  if (!pkg) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">Paket wisata tidak ditemukan.</p>
      </div>
    );
  }

  const guide = state.guides.find((g) => g.id === pkg.guideId);
  const pricing = calculateBookingTotal(pkg.price);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('packages')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#0062A6] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Paket Wisata</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Detail */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="aspect-[16/9] bg-slate-100">
              <ImageWithFallback
                src={pkg.imageUrl}
                alt={pkg.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                <span className="text-[#0077C8] font-semibold">{pkg.location}</span>
                <span aria-hidden="true">·</span>
                <span>{pkg.category}</span>
                <span aria-hidden="true">·</span>
                <span>Mulai {pkg.startTime}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">{pkg.title}</h1>
              <p className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                {pkg.shortDescription}
              </p>

              {/* Key specs strip */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0077C8]" />
                    Durasi
                  </p>
                  <p className="text-sm font-bold text-[#0B3B60] tabular-nums mt-0.5">
                    {pkg.durationHours} Jam
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-[#0077C8]" />
                    Estimasi Jarak
                  </p>
                  <p className="text-sm font-bold text-[#0B3B60] tabular-nums mt-0.5">
                    {pkg.distanceKm} km
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#0077C8]" />
                    Kapasitas
                  </p>
                  <p className="text-sm font-bold text-[#0B3B60] tabular-nums mt-0.5">
                    Maks {pkg.maxParticipants} orang
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0077C8]" />
                    Titik Kumpul
                  </p>
                  <p className="text-sm font-bold text-[#0B3B60] truncate mt-0.5">
                    {pkg.meetingPoint}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Itinerary */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#0B3B60] mb-4">Rencana Perjalanan (Itinerary)</h2>
            <ol className="space-y-3">
              {pkg.itinerary.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="w-6 h-6 rounded-full bg-[#EAF4FC] text-[#0077C8] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Includes & Excludes */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-base font-bold text-[#0B3B60] mb-3">Fasilitas Termasuk</h2>
              <ul className="space-y-2">
                {pkg.includes.map((inc, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B3B60] mb-3">Tidak Termasuk</h2>
              <ul className="space-y-2">
                {pkg.excludes.map((exc, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                    <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{exc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Meeting Point Detail */}
          <section className="bg-[#EAF4FC] border border-[#BAE0FC] rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#0B3B60] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0077C8]" />
              <span>Titik Kumpul Spesifik</span>
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#0B3B60]">{pkg.meetingPoint}</p>
            <p className="mt-1 text-sm text-slate-700">{pkg.meetingPointDetail}</p>
            <p className="mt-2 text-xs text-slate-600">
              Jam temu standar: <span className="font-semibold text-[#0B3B60]">{pkg.startTime}</span>
            </p>
          </section>
        </div>

        {/* Right Sticky Purchase Module */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Rincian Biaya Paket</p>
            <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-1">
              {formatRupiah(pkg.price)}
              <span className="text-xs font-normal text-slate-500"> / rombongan</span>
            </p>

            <div className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Harga Paket (maks {pkg.maxParticipants} peserta)</span>
                <span className="font-medium text-[#0B3B60] tabular-nums">
                  {formatRupiah(pricing.packageSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Biaya Layanan TobaGuide</span>
                <span className="font-medium text-[#0B3B60] tabular-nums">
                  {formatRupiah(SERVICE_FEE)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E2E8F0] flex justify-between font-bold text-[#0B3B60]">
                <span>Estimasi Total Bayar</span>
                <span className="text-base text-[#0077C8] tabular-nums">
                  {formatRupiah(pricing.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startPackageBooking(pkg.id)}
              className="mt-6 w-full py-3 px-4 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors cursor-pointer"
            >
              Pesan Sekarang
            </button>

            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              Pembayaran tidak langsung ditagih. Anda baru membayar setelah pemandu mengonfirmasi
              ketersediaan tanggal.
            </p>
          </div>

          {guide && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
              <p className="text-xs font-semibold text-slate-500 mb-3">Pemandu Paket Ini</p>
              <div className="flex items-center gap-3">
                <GuideAvatar name={guide.name} verified size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h3 className="text-sm font-bold text-[#0B3B60] truncate">{guide.name}</h3>
                    <BadgeCheck className="w-4 h-4 text-[#0077C8] shrink-0" />
                  </div>
                  <p className="text-xs text-slate-600">{guide.areaLabel}</p>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>
                      {guide.rating.toFixed(1)} ({guide.reviewCount} ulasan)
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('guide-profile', { guideId: guide.id })}
                className="mt-4 w-full py-2 px-3 text-xs font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
              >
                Lihat Profil &amp; Jadwal Guide
              </button>
            </div>
          )}

          <GuideWhatsAppPreview />
        </aside>
      </div>
    </div>
  );
}
