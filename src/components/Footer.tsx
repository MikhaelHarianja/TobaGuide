import React from 'react';
import { DEFAULT_FILTERS, useApp } from '../context/AppContext';
import type { TobaLocation } from '../types';
import { GorgaDivider } from './MotionPrimitives';
import { TobaGuideLogo } from './TobaGuideLogo';

const FOOTER_AREAS: TobaLocation[] = [
  'Samosir',
  'Tomok',
  'Tuktuk',
  'Parapat',
  'Balige',
  'Tele & Sipinsur',
];

export function Footer() {
  const { navigate, setFilters } = useApp();

  const goToArea = (location: TobaLocation) => {
    setFilters({ ...DEFAULT_FILTERS, location });
    navigate('guides');
  };

  return (
    <footer className="bg-[#153B46] text-[#F6F3EC] mt-20 border-t border-[#2F7774]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <TobaGuideLogo tone="light" />
            <p className="text-sm text-[#E7DDCC]/85 max-w-md leading-relaxed">
              Satu Langkah, Beribu Keajaiban Toba — Marketplace pemandu wisata lokal terverifikasi
              untuk menjelajahi Samosir, Parapat, Balige, hingga dataran tinggi Tele &amp; Sipinsur.
            </p>
            <p className="text-xs text-[#B99A62]">
              Layanan Pelanggan: bantuan@tobaguide.id · +62 811-6000-7788 (07.00–21.00 WIB)
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-[#F6F3EC] mb-3.5">Eksplorasi</h3>
            <ul className="space-y-2.5 text-sm text-[#E7DDCC]/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('packages')}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Katalog Paket Wisata
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    navigate('guides');
                  }}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Temukan Pemandu Lokal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('how-it-works')}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Cara Kerja Pemesanan
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-[#F6F3EC] mb-3.5">Kawasan Toba</h3>
            <ul className="space-y-2 text-sm text-[#E7DDCC]/80">
              {FOOTER_AREAS.map((area) => (
                <li key={area}>
                  <button
                    type="button"
                    onClick={() => goToArea(area)}
                    className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer text-left"
                  >
                    {area}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[#F6F3EC] mb-3.5">Kemitraan &amp; Bantuan</h3>
            <ul className="space-y-2.5 text-sm text-[#E7DDCC]/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { authTab: 'register-guide' })}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Daftar Sebagai Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('help')}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Pusat Bantuan &amp; FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { authTab: 'login' })}
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all cursor-pointer"
                >
                  Masuk Akun
                </button>
              </li>
              <li>
                <a
                  href="/photo-credits.html"
                  className="hover:text-[#FCFBF8] hover:translate-x-0.5 transition-all inline-block"
                >
                  Kredit Foto &amp; Lisensi
                </a>
              </li>
            </ul>
          </div>
        </div>

        <GorgaDivider tone="dark" className="my-8" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#E7DDCC]/70">
          <p>
            &copy; {new Date().getFullYear()} TobaGuide. Marketplace Pemandu Wisata Lokal Danau Toba.
          </p>
          <p>Sumatera Utara, Indonesia</p>
        </div>
      </div>
    </footer>
  );
}
