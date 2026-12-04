import React from 'react';
import { useApp } from '../context/AppContext';
import { TobaGuideLogo } from './TobaGuideLogo';

export function Footer() {
  const { navigate } = useApp();

  return (
    <footer className="bg-[#FCFBF8] border-t border-[#E2D9C8] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="mb-3">
              <TobaGuideLogo className="h-16 w-auto" />
            </div>
            <p className="text-sm text-[#526063] max-w-md leading-relaxed">
              Platform pemesanan pemandu wisata lokal terverifikasi di kawasan Danau Toba —
              Samosir, Parapat, Balige, hingga Tele &amp; Sipinsur.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#153B46] mb-3">Eksplorasi</h3>
            <ul className="space-y-2 text-sm text-[#526063]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('guides')}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Jelajahi Pemandu Lokal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('packages')}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Katalog Paket Wisata
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('how-it-works')}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Cara Kerja Pemesanan
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#153B46] mb-3">Kemitraan &amp; Bantuan</h3>
            <ul className="space-y-2 text-sm text-[#526063]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { authTab: 'register-guide' })}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Daftar Sebagai Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('help')}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Pusat Bantuan &amp; FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { authTab: 'login' })}
                  className="hover:text-[#2F7774] cursor-pointer"
                >
                  Masuk Akun
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2D9C8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-[#697777]">
            &copy; {new Date().getFullYear()} TobaGuide. Marketplace Pemandu Wisata Lokal Danau Toba.
          </p>
          <p className="text-xs text-[#697777]">
            Layanan Pelanggan: bantuan@tobaguide.id · 0811-6000-7788
          </p>
        </div>
      </div>
    </footer>
  );
}
