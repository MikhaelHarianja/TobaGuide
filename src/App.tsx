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
import { Navbar } from './components/Navbar';
import { PackageDetailPage } from './components/PackageDetailPage';
import { PackagesPage } from './components/PackagesPage';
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
    return <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0B3B60]"><div className="text-center"><div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-[#D8EAF6] border-t-[#0077C8]"/><p className="text-sm font-semibold">Menghubungkan TobaGuide ke database...</p></div></div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B3B60]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border flex items-start gap-2.5 text-xs font-semibold ${
            toast.type === 'error'
              ? 'bg-rose-50 text-rose-900 border-rose-200'
              : toast.type === 'info'
              ? 'bg-[#EAF4FC] text-[#0B3B60] border-[#BAE0FC]'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : toast.type === 'info' ? (
            <Info className="w-4 h-4 text-[#0077C8] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Tutup notifikasi"
            className="ml-auto p-0.5 rounded hover:bg-black/5 shrink-0 cursor-pointer"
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
