import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppPage } from '../types';
import { TobaGuideLogo } from './TobaGuideLogo';

export function Navbar() {
  const { currentUser, page, navigate, logout } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: { label: string; page: AppPage }[] = [
    { label: 'Beranda', page: 'home' },
    { label: 'Jelajahi Guide', page: 'guides' },
    { label: 'Paket Wisata', page: 'packages' },
    { label: 'Cara Kerja', page: 'how-it-works' },
    { label: 'Bantuan', page: 'help' },
  ];

  const getDashboardPage = (): AppPage => {
    if (!currentUser) return 'auth';
    if (currentUser.role === 'admin') return 'dashboard-admin';
    if (currentUser.role === 'guide') return 'dashboard-guide';
    return 'dashboard-wisatawan';
  };

  const handleNav = (nextPage: AppPage) => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
    navigate(nextPage);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FCFBF8]/95 backdrop-blur border-b border-[#E2D9C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="TobaGuide Beranda"
          className="flex items-center text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F7774] rounded-md py-1 cursor-pointer"
        >
          <TobaGuideLogo className="h-13 w-auto" />
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Navigasi Utama">
          {navItems.map((item) => {
            const active =
              page === item.page ||
              (item.page === 'guides' && page === 'guide-profile') ||
              (item.page === 'packages' && page === 'package-detail');
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#2F7774]'
                    : 'text-[#153B46]/80 hover:text-[#153B46]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2F7774] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {!currentUser ? (
            <button
              type="button"
              onClick={() => navigate('auth', { authTab: 'login' })}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#2F7774] hover:bg-[#245F5C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk / Daftar
            </button>
          ) : (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#EDE6D6] border border-[#D8CEB8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="max-w-[150px] truncate">{currentUser.name}</span>
                <ChevronDown className="w-4 h-4 text-[#2F7774]" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#FCFBF8] border border-[#E2D9C8] rounded-xl shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-[#E2D9C8]">
                    <p className="text-xs font-medium text-[#697777] capitalize">
                      Akun {currentUser.role}
                    </p>
                    <p className="text-xs text-[#153B46] truncate">{currentUser.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav(getDashboardPage())}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#153B46] hover:bg-[#FCFBF8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#2F7774]" />
                    <span>Dashboard Saya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E2D9C8] text-[#153B46] hover:bg-[#FCFBF8]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2D9C8] bg-[#FCFBF8] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                page === item.page
                  ? 'bg-[#F6F3EC] text-[#2F7774]'
                  : 'text-[#153B46] hover:bg-[#FCFBF8]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#E2D9C8]">
            {!currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('auth', { authTab: 'login' });
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#2F7774] rounded-lg"
              >
                Masuk / Daftar
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleNav(getDashboardPage())}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] rounded-lg text-left"
                >
                  Dashboard Saya ({currentUser.name})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-rose-700 bg-rose-50 rounded-lg text-left"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
