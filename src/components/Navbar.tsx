import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppPage } from '../types';
import { TobaGuideLogo } from './TobaGuideLogo';

export function Navbar() {
  const { currentUser, page, navigate, logout } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const navItems: { label: string; page: AppPage }[] = [
    { label: 'Beranda', page: 'home' },
    { label: 'Paket Wisata', page: 'packages' },
    { label: 'Pemandu Lokal', page: 'guides' },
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
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-200 ${
        scrolled
          ? 'bg-[#FCFBF8]/95 backdrop-blur-md border-[#D8CEB8] shadow-[0_6px_24px_-16px_rgba(21,59,70,0.22)]'
          : 'bg-[#FCFBF8]/90 backdrop-blur-sm border-[#E2D9C8]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="TobaGuide Beranda"
          className="flex items-center text-left whitespace-nowrap shrink-0 rounded-md py-1 cursor-pointer"
        >
          <TobaGuideLogo />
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
                className={`group relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#153B46] font-semibold'
                    : 'text-[#526063] hover:text-[#153B46]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full transition-transform duration-200 origin-left ${
                    active
                      ? 'bg-[#2F7774] scale-x-100'
                      : 'bg-[#B99A62] scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {!currentUser ? (
            <button
              type="button"
              onClick={() => navigate('auth', { authTab: 'login' })}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Masuk / Daftar
            </button>
          ) : (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="max-w-[150px] truncate">{currentUser.name}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#2F7774] transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl shadow-xl py-1.5 z-50 modal-panel-enter">
                  <div className="px-4 py-2.5 border-b border-[#E2D9C8]">
                    <p className="text-xs font-medium text-[#526063] capitalize">
                      Akun {currentUser.role}
                    </p>
                    <p className="text-xs font-semibold text-[#153B46] truncate mt-0.5">
                      {currentUser.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav(getDashboardPage())}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#202A2C] hover:bg-[#F6F3EC] flex items-center gap-2.5 cursor-pointer transition-colors"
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
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#A63A32] hover:bg-[#FDF4F3] flex items-center gap-2.5 cursor-pointer transition-colors"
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
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#E2D9C8] text-[#153B46] hover:bg-[#F6F3EC] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2D9C8] bg-[#FCFBF8] px-4 py-4 space-y-1.5 page-enter">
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
                className={`block w-full text-left px-3.5 py-3 rounded-xl text-sm font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#E7DDCC]/70 text-[#153B46] font-semibold'
                    : 'text-[#202A2C] hover:bg-[#F6F3EC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-3 mt-2 border-t border-[#E2D9C8]">
            {!currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('auth', { authTab: 'login' });
                }}
                className="w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#153B46] hover:bg-[#1E4F5D] rounded-xl cursor-pointer transition-colors"
              >
                Masuk / Daftar
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleNav(getDashboardPage())}
                  className="w-full py-3 px-4 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl text-left cursor-pointer transition-colors"
                >
                  Dashboard Saya ({currentUser.name})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full py-3 px-4 text-sm font-semibold text-[#A63A32] bg-[#FDF4F3] border border-[#EBC9C6] rounded-xl text-left cursor-pointer transition-colors"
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
