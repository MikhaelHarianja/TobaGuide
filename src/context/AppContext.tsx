import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_APP_STATE, IMG_SAMOSIR_CULTURE } from '../data/seedData';
import type {
  AppPage,
  AppState,
  Booking,
  GuideProfile,
  PaymentMethod,
  Review,
  SearchFilters,
  TourPackage,
  UserAccount,
} from '../types';
import {
  acceptBooking as acceptBookingTransition,
  cancelBooking as cancelBookingTransition,
  completeTrip as completeTripTransition,
  createBooking as createBookingEntity,
  recalculateGuideRating,
  rejectBooking as rejectBookingTransition,
  requestPaymentRevision as requestRevisionTransition,
  submitPaymentProof as submitPaymentTransition,
  verifyPaymentLunas as verifyLunasTransition,
} from '../utils/bookingLogic';

const STORAGE_KEY = 'tobaguide_mvp2_state_v1';
const SESSION_KEY = 'tobaguide_mvp2_session_user_id';

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  location: 'Semua',
  specialty: 'Semua',
  language: 'Semua',
  maxPrice: 700000,
  date: '',
  durationFilter: 'Semua',
  participants: 1,
  sortBy: 'rating',
};

interface NavigateOptions {
  guideId?: string;
  packageId?: string;
  bookingId?: string;
  authTab?: 'login' | 'register' | 'register-guide';
  dashboardTab?: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: UserAccount | null;
  page: AppPage;
  selectedGuideId: string | null;
  selectedPackageId: string | null;
  selectedBookingId: string | null;
  pendingBookingPackageId: string | null;
  authTab: 'login' | 'register' | 'register-guide';
  dashboardTab: string;
  filters: SearchFilters;
  toast: { id: number; type: 'success' | 'error' | 'info'; message: string } | null;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  navigate: (nextPage: AppPage, opts?: NavigateOptions) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
  loginWithEmail: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  registerTourist: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => { ok: boolean; error?: string };
  registerGuideApplicant: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    location: GuideProfile['location'];
    bio: string;
    certification: string;
    specialties: GuideProfile['specialties'];
    languages: GuideProfile['languages'];
    documentName: string;
  }) => { ok: boolean; error?: string };
  startPackageBooking: (packageId: string) => void;
  createBooking: (input: {
    packageId: string;
    travelDate: string;
    participants: number;
    touristName: string;
    touristPhone: string;
    notes: string;
  }) => { ok: boolean; booking?: Booking; error?: string };
  acceptBooking: (bookingId: string) => { ok: boolean; error?: string };
  rejectBooking: (bookingId: string, reason: string) => { ok: boolean; error?: string };
  submitPaymentProof: (
    bookingId: string,
    method: PaymentMethod,
    fileName: string,
    fileDataUrl: string,
    senderName: string
  ) => { ok: boolean; error?: string };
  verifyPaymentLunas: (bookingId: string) => { ok: boolean; error?: string };
  requestPaymentRevision: (bookingId: string, note: string) => { ok: boolean; error?: string };
  cancelBooking: (bookingId: string, reason?: string) => { ok: boolean; error?: string };
  completeTrip: (bookingId: string) => { ok: boolean; error?: string };
  submitReview: (
    bookingId: string,
    rating: number,
    comment: string
  ) => { ok: boolean; error?: string };
  toggleGuideUnavailableDate: (guideId: string, dateStr: string) => void;
  saveGuideProfile: (
    guideId: string,
    updates: Pick<
      GuideProfile,
      'name' | 'phone' | 'areaLabel' | 'bio' | 'certification' | 'specialties' | 'languages'
    >
  ) => void;
  upsertPackage: (
    guideId: string,
    pkgData: Omit<TourPackage, 'id' | 'guideId'>,
    existingId?: string
  ) => void;
  deletePackage: (packageId: string) => void;
  approveGuideApplicant: (guideId: string) => void;
  rejectGuideApplicant: (guideId: string, reason: string) => void;
  updateTouristProfile: (userId: string, updates: { name: string; phone: string; city: string }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.guides) || !Array.isArray(parsed.bookings)) {
      return INITIAL_APP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState<AppPage>('home');
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [pendingBookingPackageId, setPendingBookingPackageId] = useState<string | null>(null);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'register-guide'>('login');
  const [dashboardTab, setDashboardTab] = useState<string>('overview');
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [toast, setToast] = useState<{
    id: number;
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const currentUser = state.users.find((u) => u.id === currentUserId) ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(SESSION_KEY, currentUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUserId]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as AppState);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  };

  const clearToast = () => setToast(null);

  const navigate = (nextPage: AppPage, opts?: NavigateOptions) => {
    if (opts?.guideId !== undefined) setSelectedGuideId(opts.guideId);
    if (opts?.packageId !== undefined) setSelectedPackageId(opts.packageId);
    if (opts?.bookingId !== undefined) setSelectedBookingId(opts.bookingId);
    if (opts?.authTab !== undefined) setAuthTab(opts.authTab);
    if (opts?.dashboardTab !== undefined) setDashboardTab(opts.dashboardTab);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const routeAfterAuth = (user: UserAccount) => {
    if (pendingBookingPackageId && user.role === 'wisatawan') {
      const targetPkgId = pendingBookingPackageId;
      setPendingBookingPackageId(null);
      setSelectedPackageId(targetPkgId);
      setSelectedBookingId(null);
      setPage('booking-flow');
      showToast(`Selamat datang, ${user.name}! Lanjutkan pengisian form pemesanan Anda.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (pendingBookingPackageId && user.role !== 'wisatawan') {
      setPendingBookingPackageId(null);
    }

    if (user.role === 'admin') {
      setDashboardTab('overview');
      setPage('dashboard-admin');
    } else if (user.role === 'guide') {
      setDashboardTab('overview');
      setPage('dashboard-guide');
    } else {
      setDashboardTab('bookings');
      setPage('dashboard-wisatawan');
    }
    showToast(`Berhasil masuk sebagai ${user.name}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loginWithEmail = (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!user) {
      return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
    }
    setCurrentUserId(user.id);
    routeAfterAuth(user);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
    setPendingBookingPackageId(null);
    setPage('home');
    showToast('Anda telah keluar dari akun.', 'info');
  };

  const registerTourist = (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'Email sudah terdaftar. Silakan masuk ke akun Anda.' };
    }
    const newUser: UserAccount = {
      id: `usr-tourist-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: 'wisatawan',
      phone: input.phone.trim(),
      city: 'Indonesia',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    setCurrentUserId(newUser.id);
    routeAfterAuth(newUser);
    return { ok: true };
  };

  const registerGuideApplicant = (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    location: GuideProfile['location'];
    bio: string;
    certification: string;
    specialties: GuideProfile['specialties'];
    languages: GuideProfile['languages'];
    documentName: string;
  }) => {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'Email sudah digunakan oleh akun lain.' };
    }
    const userId = `usr-guide-${Date.now()}`;
    const guideId = `guide-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const newUser: UserAccount = {
      id: userId,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: 'guide',
      phone: input.phone.trim(),
      city: input.location,
      guideId,
      createdAt: nowIso,
    };

    const newGuide: GuideProfile = {
      id: guideId,
      userId,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      location: input.location,
      areaLabel: input.location,
      bio: input.bio.trim(),
      certification: input.certification.trim(),
      experienceYears: 2,
      specialties: input.specialties,
      languages: input.languages,
      rating: 5.0,
      reviewCount: 0,
      completedTrips: 0,
      verificationStatus: 'Menunggu Verifikasi',
      documentName: input.documentName.trim(),
      unavailableDates: [],
      joinedAt: nowIso.slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      guides: [...prev.guides, newGuide],
    }));
    setCurrentUserId(newUser.id);
    setPendingBookingPackageId(null);
    setDashboardTab('overview');
    setPage('dashboard-guide');
    showToast('Pengajuan pemandu lokal dikirim! Status saat ini: Menunggu Verifikasi Admin.');
    return { ok: true };
  };

  const startPackageBooking = (packageId: string) => {
    setSelectedPackageId(packageId);
    setSelectedBookingId(null);
    if (!currentUser) {
      setPendingBookingPackageId(packageId);
      setAuthTab('login');
      setPage('auth');
      showToast('Silakan masuk atau daftar sebagai wisatawan untuk melanjutkan pemesanan.', 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (currentUser.role !== 'wisatawan') {
      showToast('Pemesanan paket wisata hanya tersedia untuk akun Wisatawan.', 'error');
      return;
    }
    setPage('booking-flow');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const createBooking = (input: {
    packageId: string;
    travelDate: string;
    participants: number;
    touristName: string;
    touristPhone: string;
    notes: string;
  }) => {
    if (!currentUser || currentUser.role !== 'wisatawan') {
      return { ok: false, error: 'Anda harus masuk sebagai wisatawan terlebih dahulu.' };
    }
    const pkg = state.packages.find((p) => p.id === input.packageId);
    if (!pkg) {
      return { ok: false, error: 'Paket wisata tidak ditemukan.' };
    }
    const booking = createBookingEntity({
      existingCodes: state.bookings.map((b) => b.code),
      touristId: currentUser.id,
      touristName: input.touristName,
      touristPhone: input.touristPhone,
      touristEmail: currentUser.email,
      guideId: pkg.guideId,
      pkg,
      travelDate: input.travelDate,
      participants: input.participants,
      notes: input.notes,
    });

    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
    setSelectedBookingId(booking.id);
    showToast(`Permintaan pemesanan ${booking.code} dikirim ke pemandu!`);
    return { ok: true, booking };
  };

  const updateBookingWith = (
    bookingId: string,
    fn: (b: Booking) => ReturnType<typeof acceptBookingTransition>
  ): { ok: boolean; error?: string } => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    const result = fn(target);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? result.booking : b)),
    }));
    return { ok: true };
  };

  const acceptBooking = (bookingId: string) => {
    const res = updateBookingWith(bookingId, (b) => acceptBookingTransition(b));
    if (res.ok) showToast('Pesanan diterima! Menunggu pembayaran dari wisatawan.');
    return res;
  };

  const rejectBooking = (bookingId: string, reason: string) => {
    const res = updateBookingWith(bookingId, (b) => rejectBookingTransition(b, reason));
    if (res.ok) showToast('Pesanan ditolak dengan alasan tercatat.', 'info');
    return res;
  };

  const submitPaymentProof = (
    bookingId: string,
    method: PaymentMethod,
    fileName: string,
    fileDataUrl: string,
    senderName: string
  ) => {
    const res = updateBookingWith(bookingId, (b) =>
      submitPaymentTransition(b, method, fileName, fileDataUrl, senderName)
    );
    if (res.ok) showToast('Bukti pembayaran berhasil dikirim dan menunggu verifikasi Admin.');
    return res;
  };

  const verifyPaymentLunas = (bookingId: string) => {
    const res = updateBookingWith(bookingId, (b) => verifyLunasTransition(b));
    if (res.ok) showToast('Pembayaran diverifikasi Lunas! Tiket Digital resmi diterbitkan.');
    return res;
  };

  const requestPaymentRevision = (bookingId: string, note: string) => {
    const res = updateBookingWith(bookingId, (b) => requestRevisionTransition(b, note));
    if (res.ok) showToast('Permintaan revisi bukti pembayaran dikirim ke wisatawan.', 'info');
    return res;
  };

  const cancelBooking = (bookingId: string, reason?: string) => {
    const res = updateBookingWith(bookingId, (b) => cancelBookingTransition(b, reason));
    if (res.ok) showToast('Pesanan telah dibatalkan.', 'info');
    return res;
  };

  const completeTrip = (bookingId: string) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    const res = updateBookingWith(bookingId, (b) => completeTripTransition(b));
    if (res.ok && target) {
      setState((prev) => ({
        ...prev,
        guides: prev.guides.map((g) =>
          g.id === target.guideId ? { ...g, completedTrips: g.completedTrips + 1 } : g
        ),
      }));
      showToast('Perjalanan ditandai Selesai! Wisatawan kini dapat memberikan ulasan.');
    }
    return res;
  };

  const submitReview = (bookingId: string, rating: number, comment: string) => {
    if (!currentUser) return { ok: false, error: 'Anda harus login terlebih dahulu.' };
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    if (booking.status !== 'Selesai') {
      return { ok: false, error: 'Ulasan hanya dapat diberikan setelah perjalanan selesai.' };
    }
    if (state.reviews.some((r) => r.bookingId === bookingId)) {
      return { ok: false, error: 'Anda sudah memberikan ulasan untuk pesanan ini.' };
    }

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      bookingId: booking.id,
      guideId: booking.guideId,
      packageId: booking.packageId,
      packageTitle: booking.packageTitle,
      touristId: currentUser.id,
      touristName: currentUser.name,
      rating,
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const nextReviews = [newReview, ...prev.reviews];
      const { rating: avg, reviewCount } = recalculateGuideRating(booking.guideId, nextReviews);
      return {
        ...prev,
        reviews: nextReviews,
        guides: prev.guides.map((g) =>
          g.id === booking.guideId ? { ...g, rating: avg, reviewCount } : g
        ),
      };
    });

    showToast('Terima kasih! Ulasan Anda telah dipublikasikan di profil pemandu.');
    return { ok: true };
  };

  const toggleGuideUnavailableDate = (guideId: string, dateStr: string) => {
    setState((prev) => ({
      ...prev,
      guides: prev.guides.map((g) => {
        if (g.id !== guideId) return g;
        const exists = g.unavailableDates.includes(dateStr);
        const nextDates = exists
          ? g.unavailableDates.filter((d) => d !== dateStr)
          : [...g.unavailableDates, dateStr].sort();
        return { ...g, unavailableDates: nextDates };
      }),
    }));
  };

  const saveGuideProfile = (
    guideId: string,
    updates: Pick<
      GuideProfile,
      'name' | 'phone' | 'areaLabel' | 'bio' | 'certification' | 'specialties' | 'languages'
    >
  ) => {
    setState((prev) => ({
      ...prev,
      guides: prev.guides.map((g) => (g.id === guideId ? { ...g, ...updates } : g)),
      users: prev.users.map((u) =>
        u.guideId === guideId ? { ...u, name: updates.name, phone: updates.phone } : u
      ),
    }));
    showToast('Profil pemandu berhasil diperbarui.');
  };

  const upsertPackage = (
    guideId: string,
    pkgData: Omit<TourPackage, 'id' | 'guideId'>,
    existingId?: string
  ) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        packages: prev.packages.map((p) =>
          p.id === existingId ? { ...p, ...pkgData } : p
        ),
      }));
      showToast('Paket wisata berhasil diperbarui.');
    } else {
      const newPkg: TourPackage = {
        ...pkgData,
        id: `pkg-${Date.now()}`,
        guideId,
        imageUrl: pkgData.imageUrl || IMG_SAMOSIR_CULTURE,
      };
      setState((prev) => ({
        ...prev,
        packages: [newPkg, ...prev.packages],
      }));
      showToast('Paket wisata baru berhasil ditambahkan ke katalog.');
    }
  };

  const deletePackage = (packageId: string) => {
    setState((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== packageId),
    }));
    showToast('Paket wisata telah dihapus.', 'info');
  };

  const approveGuideApplicant = (guideId: string) => {
    setState((prev) => ({
      ...prev,
      guides: prev.guides.map((g) =>
        g.id === guideId
          ? { ...g, verificationStatus: 'Terverifikasi', rejectionReason: undefined }
          : g
      ),
    }));
    showToast('Pemandu resmi diverifikasi dan kini tampil di katalog publik!');
  };

  const rejectGuideApplicant = (guideId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      guides: prev.guides.map((g) =>
        g.id === guideId
          ? { ...g, verificationStatus: 'Ditolak', rejectionReason: reason.trim() }
          : g
      ),
    }));
    showToast('Pendaftaran pemandu ditolak dengan catatan.', 'info');
  };

  const updateTouristProfile = (
    userId: string,
    updates: { name: string; phone: string; city: string }
  ) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
    }));
    showToast('Profil akun berhasil disimpan.');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        page,
        selectedGuideId,
        selectedPackageId,
        selectedBookingId,
        pendingBookingPackageId,
        authTab,
        dashboardTab,
        filters,
        toast,
        setFilters,
        navigate,
        showToast,
        clearToast,
        loginWithEmail,
        logout,
        registerTourist,
        registerGuideApplicant,
        startPackageBooking,
        createBooking,
        acceptBooking,
        rejectBooking,
        submitPaymentProof,
        verifyPaymentLunas,
        requestPaymentRevision,
        cancelBooking,
        completeTrip,
        submitReview,
        toggleGuideUnavailableDate,
        saveGuideProfile,
        upsertPackage,
        deletePackage,
        approveGuideApplicant,
        rejectGuideApplicant,
        updateTouristProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
