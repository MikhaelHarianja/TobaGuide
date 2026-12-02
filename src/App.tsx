import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage } from './components/AuthPage';
import { BookingFlowPage } from './components/BookingFlowPage';
import { ExploreGuidesPage } from './components/ExploreGuidesPage';
import { Footer } from './components/Footer';
import { GuideDashboard } from './components/GuideDashboard';
import { GuideProfilePage } from './components/GuideProfilePage';
import { HomePage } from './components/HomePage';
import { HelpPage, HowItWorksPage } from './components/InfoPages';
import { GorgaDivider, PageTransitionShell } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { PackageDetailPage } from './components/PackageDetailPage';
import { PackagesPage } from './components/PackagesPage';
import { TobaGuideLogo } from './components/TobaGuideLogo';
import { TouristDashboard } from './components/TouristDashboard';

function AppShell() {
  const { page, toast, clearToast, isLoading } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <HomePage />;
      case 'guides':
        return <ExploreGuidesPage />;
      case 'guide-profile':
        return <GuideProfilePage />;
      case 'packages':
        return <PackagesPage />;
      case 'package-detail':
        return <PackageDetailPage />;
      case 'booking-flow':
        return <BookingFlowPage />;
      case 'auth':
        return <AuthPage />;
      case 'dashboard-wisatawan':
        return <TouristDashboard />;
      case 'dashboard-guide':
        return <GuideDashboard />;
      case 'dashboard-admin':
        return <AdminDashboard />;
      case 'how-it-works':
        return <HowItWorksPage />;
      case 'help':
        return <HelpPage />;
      default:
        return <HomePage />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-[#202A2C]">
        <div className="h-16 bg-[#FCFBF8] border-b border-[#E2D9C8] px-4 sm:px-8 flex items-center justify-between">
          <TobaGuideLogo />
          <div className="hidden sm:flex items-center gap-4" aria-hidden="true">
            <div className="h-3 w-16 rounded-full bg-[#E7DDCC] animate-pulse" />
            <div className="h-3 w-20 rounded-full bg-[#E7DDCC] animate-pulse" />
            <div className="h-9 w-28 rounded-lg bg-[#E7DDCC] animate-pulse" />
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-8 text-center space-y-5 shadow-sm modal-panel-enter">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-[#E7DDCC] border-t-[#2F7774]" />
            <div>
              <p className="font-editorial text-xl font-semibold text-[#153B46]">TobaGuide</p>
              <p className="text-sm text-[#526063] mt-1 leading-relaxed">
                Menyiapkan katalog pemandu lokal dan paket wisata Danau Toba...
              </p>
            </div>
            <GorgaDivider tone="warm" />
            <div className="space-y-2.5 pt-1" aria-hidden="true">
              <div className="h-2.5 bg-[#E7DDCC]/80 rounded-full w-3/4 mx-auto animate-pulse" />
              <div className="h-2.5 bg-[#E7DDCC]/55 rounded-full w-1/2 mx-auto animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-[#202A2C]">
      <Navbar />
      <main className="flex-1">
        <PageTransitionShell transitionKey={page}>{renderPage()}</PageTransitionShell>
      </main>
      <Footer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 sm:max-w-sm px-4 py-3.5 rounded-2xl shadow-xl border flex items-start gap-2.5 text-xs font-semibold toast-enter ${
            toast.type === 'error'
              ? 'bg-[#FDF4F3] text-[#7D241E] border-[#EBC9C6]'
              : toast.type === 'info'
              ? 'bg-[#EDF5F4] text-[#153B46] border-[#C6DFDC]'
              : 'bg-[#EEF5F0] text-[#1D4735] border-[#C5DEC9]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#A63A32] shrink-0 mt-0.5" />
          ) : toast.type === 'info' ? (
            <Info className="w-4 h-4 text-[#2F7774] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#315B48] shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Tutup notifikasi"
            className="ml-auto p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
