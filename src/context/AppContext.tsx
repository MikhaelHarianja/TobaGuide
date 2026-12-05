import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppPage,
  AppState,
  Booking,
  BookingPromoQuote,
  GuideProfile,
  PaymentMethod,
  Review,
  SearchFilters,
  TourPackage,
  UserAccount,
} from '../types';
import { requireSupabase, supabase } from '../lib/supabase';
import {
  demoCreateBooking,
  demoLogin,
  demoRegisterGuide,
  demoRegisterTourist,
  demoSubmitReview,
  demoTransitionBooking,
  fileToDataUrl,
  loadDemoSessionUserId,
  loadDemoState,
  saveDemoSessionUserId,
  saveDemoState,
} from '../lib/demoStore';
import {
  ADDITIONAL_GUIDES,
  ADDITIONAL_PACKAGES,
  ADDITIONAL_REVIEWS,
  mergeMissingById,
} from '../data/additionalGuides';

const EMPTY_APP_STATE: AppState = { users: [], guides: [], packages: [], bookings: [], reviews: [] };

export const DEFAULT_FILTERS: SearchFilters = {
  query: '', location: 'Semua', specialty: 'Semua', language: 'Semua', maxPrice: 700000,
  date: '', durationFilter: 'Semua', participants: 1, sortBy: 'rating',
};

interface NavigateOptions {
  guideId?: string; packageId?: string; bookingId?: string;
  authTab?: 'login' | 'register' | 'register-guide'; dashboardTab?: string;
}
type ActionResult<T = unknown> = { ok: boolean; error?: string; data?: T; booking?: Booking };
type GuideEditableFields = Pick<GuideProfile, 'name' | 'phone' | 'areaLabel' | 'bio' | 'certification' | 'specialties' | 'languages'>;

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
  isLoading: boolean;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  navigate: (nextPage: AppPage, opts?: NavigateOptions) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
  refreshData: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<ActionResult>;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  registerTourist: (input: { name: string; email: string; phone: string; password: string }) => Promise<ActionResult>;
  registerGuideApplicant: (input: {
    name: string; email: string; phone: string; password: string; location: GuideProfile['location'];
    bio: string; certification: string; specialties: GuideProfile['specialties'];
    languages: GuideProfile['languages']; documentName: string;
  }) => Promise<ActionResult>;
  startPackageBooking: (packageId: string) => void;
  getBookingPromoQuote: (packageId: string, travelDate: string, promoCode?: string) => Promise<BookingPromoQuote>;
  createBooking: (input: { packageId: string; travelDate: string; participants: number; touristName: string; touristPhone: string; notes: string; promoCode?: string }) => Promise<ActionResult<Booking>>;
  acceptBooking: (bookingId: string) => Promise<ActionResult>;
  rejectBooking: (bookingId: string, reason: string) => Promise<ActionResult>;
  submitPaymentProof: (bookingId: string, method: PaymentMethod, fileName: string, file: File, senderName: string) => Promise<ActionResult>;
  verifyPaymentLunas: (bookingId: string) => Promise<ActionResult>;
  requestPaymentRevision: (bookingId: string, note: string) => Promise<ActionResult>;
  cancelBooking: (bookingId: string, reason?: string) => Promise<ActionResult>;
  completeTrip: (bookingId: string) => Promise<ActionResult>;
  submitReview: (bookingId: string, rating: number, comment: string) => Promise<ActionResult>;
  toggleGuideUnavailableDate: (guideId: string, dateStr: string) => Promise<ActionResult>;
  saveGuideProfile: (guideId: string, updates: GuideEditableFields) => Promise<ActionResult>;
  upsertPackage: (guideId: string, pkgData: Omit<TourPackage, 'id' | 'guideId'>, existingId?: string) => Promise<ActionResult>;
  deletePackage: (packageId: string) => Promise<ActionResult>;
  approveGuideApplicant: (guideId: string) => Promise<ActionResult>;
  rejectGuideApplicant: (guideId: string, reason: string) => Promise<ActionResult>;
  updateTouristProfile: (userId: string, updates: { name: string; phone: string; city: string }) => Promise<ActionResult>;
  completePasswordSetup: (password: string) => Promise<ActionResult>;
}

const AppContext = createContext<AppContextValue | null>(null);

const mapUser = (row: any, guideId?: string): UserAccount => ({
  id: row.id,
  name: row.full_name ?? '',
  email: row.email ?? '',
  role: row.role,
  phone: row.phone ?? '',
  city: row.city ?? '',
  guideId,
  createdAt: row.created_at ?? new Date().toISOString(),
});

const mapGuide = (row: any): GuideProfile => ({
  id: row.id,
  userId: row.user_id ?? '',
  name: row.name,
  email: row.email ?? '',
  phone: row.phone ?? '',
  location: row.location,
  areaLabel: row.area_label ?? '',
  bio: row.bio ?? '',
  certification: row.certification ?? '',
  experienceYears: Number(row.experience_years ?? 0),
  specialties: row.specialties ?? [],
  languages: row.languages ?? [],
  rating: Number(row.rating ?? 0),
  reviewCount: Number(row.review_count ?? 0),
  completedTrips: Number(row.completed_trips ?? 0),
  verificationStatus: row.verification_status,
  isDemo: Boolean(row.is_demo),
  isBookable: Boolean(row.is_bookable ?? (row.user_id && !row.is_demo && row.verification_status === 'Terverifikasi')),
  rejectionReason: row.rejection_reason ?? undefined,
  documentName: row.document_name ?? undefined,
  unavailableDates: (row.unavailable_dates ?? []).map((v: string) => String(v).slice(0, 10)),
  joinedAt: row.joined_at ?? row.created_at ?? new Date().toISOString().slice(0, 10),
});

const mapPackage = (row: any): TourPackage => ({
  id: row.id,
  guideId: row.guide_id,
  title: row.title,
  location: row.location,
  category: row.category,
  price: Number(row.price),
  durationHours: Number(row.duration_hours),
  distanceKm: Number(row.distance_km ?? 0),
  maxParticipants: Number(row.max_participants),
  meetingPoint: row.meeting_point,
  meetingPointDetail: row.meeting_point_detail ?? '',
  startTime: row.start_time,
  shortDescription: row.short_description ?? '',
  itinerary: row.itinerary ?? [],
  includes: row.includes ?? [],
  excludes: row.excludes ?? [],
  imageUrl: typeof row.image_url === 'string' && row.image_url.startsWith('/src/assets/images/')
    ? `/images/${row.image_url.split('/').pop()}`
    : (row.image_url || '/images/pkg_samosir_culture_1795261278359.jpg'),
  isFeatured: Boolean(row.is_featured),
});

const mapBooking = (row: any, payment?: any, signedUrl?: string): Booking => ({
  id: row.id,
  code: row.code,
  touristId: row.tourist_id,
  touristName: row.tourist_name,
  touristPhone: row.tourist_phone ?? '',
  touristEmail: row.tourist_email,
  guideId: row.guide_id,
  packageId: row.package_id,
  packageTitle: row.package_title,
  location: row.location,
  travelDate: String(row.travel_date).slice(0, 10),
  startTime: row.start_time,
  participants: Number(row.participants),
  notes: row.notes ?? '',
  packagePrice: Number(row.package_price),
  serviceFee: Number(row.service_fee),
  commissionAmount: Number(row.commission_amount ?? Math.round(Number(row.package_price) * 0.10)),
  guidePayoutAmount: Number(row.guide_payout_amount ?? (Number(row.package_price) - Math.round(Number(row.package_price) * 0.10))),
  discountAmount: Number(row.discount_amount ?? 0),
  discountType: row.discount_type ?? null,
  discountCode: row.discount_code ?? undefined,
  paidAt: row.paid_at ?? undefined,
  totalAmount: Number(row.total_amount),
  status: row.status,
  rejectionReason: row.rejection_reason ?? undefined,
  revisionNote: row.revision_note ?? undefined,
  cancellationReason: row.cancellation_reason ?? undefined,
  paymentProof: payment ? {
    method: payment.method,
    fileName: payment.file_name,
    fileDataUrl: signedUrl ?? '',
    uploadedAt: payment.uploaded_at,
    senderName: payment.sender_name ?? '',
  } : undefined,
  ticketQrToken: row.ticket_qr_token ?? undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapReview = (row: any): Review => ({
  id: row.id,
  bookingId: row.booking_id,
  guideId: row.guide_id,
  packageId: row.package_id,
  packageTitle: row.package_title,
  touristId: row.tourist_id,
  touristName: row.tourist_name,
  rating: Number(row.rating),
  comment: row.comment ?? '',
  createdAt: row.created_at,
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => (supabase ? EMPTY_APP_STATE : loadDemoState()));
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => (supabase ? null : loadDemoSessionUserId()));
  const [page, setPage] = useState<AppPage>(() => (window.location.search.includes('code=') || /type=(invite|recovery)/.test(window.location.hash) ? 'auth' : 'home'));
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [pendingBookingPackageId, setPendingBookingPackageId] = useState<string | null>(null);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'register-guide'>('login');
  const [dashboardTab, setDashboardTab] = useState('overview');
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const [toast, setToast] = useState<{ id: number; type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === currentUserId) ?? null,
    [state.users, currentUserId]
  );

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => setToast((prev) => (prev?.id === id ? null : prev)), 4500);
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  const loadRemoteState = useCallback(async (): Promise<AppState> => {
    const client = requireSupabase();
    const { data: sessionData } = await client.auth.getSession();
    const authUser = sessionData.session?.user ?? null;

    const [profileResult, publicGuideResult, privateGuideResult, packageResult, bookingResult, paymentResult, reviewResult] = await Promise.all([
      authUser ? client.from('profiles').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      client.from('public_guide_directory').select('*').order('created_at', { ascending: false }),
      authUser ? client.from('guide_profiles').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      client.from('tour_packages').select('*').order('created_at', { ascending: false }),
      authUser ? client.from('bookings').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      authUser ? client.from('payments').select('*').order('uploaded_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      client.from('reviews').select('*').order('created_at', { ascending: false }),
    ]);

    const errors = [profileResult.error, publicGuideResult.error, privateGuideResult.error, packageResult.error, bookingResult.error, paymentResult.error, reviewResult.error].filter(Boolean);
    if (errors.length) throw errors[0];

    // Public directory contains only fields needed for browsing. Private guide rows
    // are merged for the signed-in owner and Admin, according to database RLS.
    const guideMap = new Map<string, GuideProfile>();
    for (const row of publicGuideResult.data ?? []) guideMap.set(row.id, mapGuide(row));
    for (const row of privateGuideResult.data ?? []) guideMap.set(row.id, mapGuide(row));
    const remoteGuides = Array.from(guideMap.values());
    const catalogExtras = ADDITIONAL_GUIDES.map((g) => ({
      ...g,
      userId: '',
      isDemo: true,
      isBookable: false,
    }));
    const guides = mergeMissingById(remoteGuides, catalogExtras);
    const guideByUser = new Map<string, string>();
    for (const guide of guides) if (guide.userId) guideByUser.set(guide.userId, guide.id);
    const users = (profileResult.data ?? []).map((row: any) => mapUser(row, guideByUser.get(row.id)));
    const packageRows = mergeMissingById((packageResult.data ?? []).map(mapPackage), ADDITIONAL_PACKAGES);
    const reviewRows = mergeMissingById((reviewResult.data ?? []).map(mapReview), ADDITIONAL_REVIEWS);
    const paymentRows = paymentResult.data ?? [];
    const bookings = await Promise.all((bookingResult.data ?? []).map(async (row: any) => {
      const payment = paymentRows.find((p: any) => p.booking_id === row.id);
      let signedUrl = '';
      if (payment?.storage_path) {
        const { data } = await client.storage.from('booking-proofs').createSignedUrl(payment.storage_path, 3600);
        signedUrl = data?.signedUrl ?? '';
      }
      return mapBooking(row, payment, signedUrl);
    }));

    return { users, guides, packages: packageRows, bookings, reviews: reviewRows };
  }, []);

  const refreshData = useCallback(async () => {
    if (!supabase) {
      setState(loadDemoState());
      setCurrentUserId(loadDemoSessionUserId());
      return;
    }
    try {
      const nextState = await loadRemoteState();
      setState(nextState);
      const { data } = await supabase.auth.getSession();
      setCurrentUserId(data.session?.user.id ?? null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memuat data Supabase.';
      showToast(`Tidak dapat memuat data dari database: ${message}`, 'error');
    }
  }, [loadRemoteState, showToast]);

  useEffect(() => {
    if (!supabase) {
      setState(loadDemoState());
      setCurrentUserId(loadDemoSessionUserId());
      setIsLoading(false);
      return;
    }
    let active = true;
    const client = supabase;
    const initialize = async () => {
      try {
        const { data } = await client.auth.getSession();
        if (!active) return;
        setCurrentUserId(data.session?.user.id ?? null);
        const nextState = await loadRemoteState();
        if (active) setState(nextState);
      } catch (error) {
        if (active) showToast(error instanceof Error ? error.message : 'Gagal menghubungkan database.', 'error');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void initialize();
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      setCurrentUserId(session?.user.id ?? null);
      window.setTimeout(() => { if (active) void refreshData(); }, 0);
    });
    const timer = window.setInterval(() => { if (active) void refreshData(); }, 20000);
    return () => {
      active = false;
      window.clearInterval(timer);
      authListener.subscription.unsubscribe();
    };
  }, [loadRemoteState, refreshData, showToast]);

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
      const target = pendingBookingPackageId;
      setPendingBookingPackageId(null);
      setSelectedPackageId(target);
      setSelectedBookingId(null);
      setPage('booking-flow');
    } else if (user.role === 'admin') {
      setDashboardTab('overview'); setPage('dashboard-admin');
    } else if (user.role === 'guide') {
      setDashboardTab('overview'); setPage('dashboard-guide');
    } else {
      setDashboardTab('bookings'); setPage('dashboard-wisatawan');
    }
    showToast(`Berhasil masuk sebagai ${user.name}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getCurrentProfile = async (userId: string): Promise<UserAccount> => {
    const client = requireSupabase();
    const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    const { data: guide } = await client.from('guide_profiles').select('id').eq('user_id', userId).maybeSingle();
    return mapUser(data, guide?.id);
  };

  const loginWithEmail = async (email: string, password: string): Promise<ActionResult> => {
    if (!supabase) {
      const res = demoLogin(email, password);
      if (res.error || !res.user) {
        return { ok: false, error: res.error ?? 'Gagal masuk.' };
      }
      setState(loadDemoState());
      setCurrentUserId(res.user.id);
      routeAfterAuth(res.user);
      return { ok: true };
    }
    try {
      const client = requireSupabase();
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      if (!data.user) throw new Error('Akun tidak ditemukan.');
      const nextState = await loadRemoteState();
      setState(nextState);
      setCurrentUserId(data.user.id);
      const profile = nextState.users.find((item) => item.id === data.user!.id) ?? await getCurrentProfile(data.user.id);
      if (!nextState.users.some((item) => item.id === profile.id)) setState((prev) => ({ ...prev, users: [profile, ...prev.users] }));
      routeAfterAuth(profile);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Gagal masuk.' };
    }
  };

  const requestPasswordReset = async (email: string): Promise<ActionResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return { ok: false, error: 'Masukkan email akun terlebih dahulu.' };
    if (!supabase) {
      showToast('Jika email terdaftar, tautan pemulihan kata sandi akan dikirim (mode lokal demo).', 'info');
      return { ok: true };
    }
    try {
      const { error } = await requireSupabase().auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      showToast('Jika email terdaftar, tautan pemulihan kata sandi akan dikirim. Periksa kotak masuk dan folder spam.', 'info');
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Permintaan pemulihan kata sandi gagal.';
      return { ok: false, error: message };
    }
  };

  const logout = async () => {
    if (!supabase) {
      saveDemoSessionUserId(null);
      setCurrentUserId(null);
      setPendingBookingPackageId(null);
      setPage('home');
      showToast('Anda telah keluar dari akun.', 'info');
      return;
    }
    try {
      const client = requireSupabase();
      const { error } = await client.auth.signOut();
      if (error) throw error;
      setCurrentUserId(null);
      setState((prev) => ({ ...prev, users: [], bookings: [] }));
      setPendingBookingPackageId(null); setPage('home');
      showToast('Anda telah keluar dari akun.', 'info');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Gagal keluar dari akun.', 'error');
    }
  };

  const signUp = async (input: { name: string; email: string; phone: string; password: string; role: 'wisatawan' | 'guide'; metadata?: Record<string, unknown> }): Promise<ActionResult> => {
    try {
      const client = requireSupabase();
      const { data, error } = await client.auth.signUp({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: input.name.trim(), phone: input.phone.trim(), city: String(input.metadata?.location ?? 'Indonesia'), role: input.role, ...(input.metadata ?? {}) },
        },
      });
      if (error) throw error;
      if (data.session && data.user) {
        const nextState = await loadRemoteState(); setState(nextState); setCurrentUserId(data.user.id);
        const profile = nextState.users.find((item) => item.id === data.user!.id) ?? await getCurrentProfile(data.user.id);
        routeAfterAuth(profile);
      } else {
        showToast('Pendaftaran berhasil. Silakan periksa email untuk mengonfirmasi akun sebelum login.', 'info');
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Pendaftaran gagal.' };
    }
  };

  const registerTourist = async (input: { name: string; email: string; phone: string; password: string }) => {
    if (!supabase) {
      const res = demoRegisterTourist(input);
      if (res.error || !res.user) return { ok: false, error: res.error ?? 'Pendaftaran gagal.' };
      setState(res.state);
      setCurrentUserId(res.user.id);
      routeAfterAuth(res.user);
      return { ok: true };
    }
    return signUp({ ...input, role: 'wisatawan', metadata: { city: 'Indonesia' } });
  };

  const registerGuideApplicant = async (input: {
    name: string; email: string; phone: string; password: string; location: GuideProfile['location'];
    bio: string; certification: string; specialties: GuideProfile['specialties'];
    languages: GuideProfile['languages']; documentName: string;
  }) => {
    if (!supabase) {
      const res = demoRegisterGuide(input);
      if (res.error || !res.user) return { ok: false, error: res.error ?? 'Pendaftaran gagal.' };
      setState(res.state);
      setCurrentUserId(res.user.id);
      routeAfterAuth(res.user);
      return { ok: true };
    }
    return signUp({ ...input, role: 'guide', metadata: {
      location: input.location, area_label: input.location, bio: input.bio,
      certification: input.certification, specialties: input.specialties,
      languages: input.languages, document_name: input.documentName, experience_years: 0,
    } });
  };

  const startPackageBooking = (packageId: string) => {
    setSelectedPackageId(packageId); setSelectedBookingId(null);
    if (!currentUser) {
      setPendingBookingPackageId(packageId); setAuthTab('login'); setPage('auth');
      showToast('Silakan masuk atau daftar sebagai wisatawan untuk melanjutkan pemesanan.', 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    if (currentUser.role !== 'wisatawan') { showToast('Pemesanan hanya tersedia untuk akun Wisatawan.', 'error'); return; }
    const selectedPackage = state.packages.find((item) => item.id === packageId);
    const selectedGuide = selectedPackage ? state.guides.find((item) => item.id === selectedPackage.guideId) : null;
    if (!selectedGuide?.isBookable) { showToast('Paket katalog demonstrasi tidak dapat dipesan. Untuk menguji pemesanan end-to-end, gunakan paket dari Guide yang mendaftar dan telah diverifikasi.', 'info'); return; }
    setPage('booking-flow'); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runRpc = async (name: string, args: Record<string, unknown>, successMessage: string, successType: 'success' | 'info' = 'success'): Promise<ActionResult> => {
    try {
      const client = requireSupabase();
      const { error } = await client.rpc(name, args);
      if (error) throw error;
      await refreshData(); showToast(successMessage, successType); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Operasi database gagal.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const getBookingPromoQuote = useCallback(async (packageId: string, travelDate: string, promoCode?: string): Promise<BookingPromoQuote> => {
    if (!supabase) {
      const pkg = state.packages.find((item) => item.id === packageId);
      if (!pkg) throw new Error('Paket wisata tidak ditemukan.');
      const base = Math.max(0, Math.round(pkg.price));
      const commission = Math.round(base * 0.10);
      if (promoCode?.trim()) throw new Error('Kode campaign hanya dapat divalidasi ketika Supabase terhubung.');
      return {
        packagePrice: base, serviceFee: 5000, commissionAmount: commission,
        guidePayoutAmount: base - commission, discountAmount: 0, discountType: null,
        discountCode: null, discountTitle: null, discountDescription: null,
        totalAmount: base + 5000, platformContribution: commission + 5000,
        message: 'Mode demo: promo otomatis belum aktif tanpa koneksi Supabase.',
      };
    }
    const { data, error } = await requireSupabase().rpc('quote_booking_promo', {
      p_package_id: packageId,
      p_travel_date: travelDate,
      p_promo_code: promoCode?.trim() || null,
    });
    if (error) throw error;
    const row = data as Record<string, unknown>;
    return {
      packagePrice: Number(row.package_price ?? 0),
      serviceFee: Number(row.service_fee ?? 5000),
      commissionAmount: Number(row.commission_amount ?? 0),
      guidePayoutAmount: Number(row.guide_payout_amount ?? 0),
      discountAmount: Number(row.discount_amount ?? 0),
      discountType: (row.discount_type as BookingPromoQuote['discountType']) ?? null,
      discountCode: row.discount_code ? String(row.discount_code) : null,
      discountTitle: row.discount_title ? String(row.discount_title) : null,
      discountDescription: row.discount_description ? String(row.discount_description) : null,
      totalAmount: Number(row.total_amount ?? 0),
      platformContribution: Number(row.platform_contribution ?? 0),
      message: String(row.message ?? 'Harga berhasil diperiksa.'),
    };
  }, [state.packages]);

  const createBooking = async (input: { packageId: string; travelDate: string; participants: number; touristName: string; touristPhone: string; notes: string; promoCode?: string }): Promise<ActionResult<Booking>> => {
    if (!supabase) {
      if (input.promoCode?.trim()) {
        const error = 'Kode campaign hanya bisa digunakan setelah koneksi Supabase aktif.';
        showToast(error, 'error');
        return { ok: false, error };
      }
      if (!currentUser || currentUser.role !== 'wisatawan') {
        const error = 'Masuk sebagai wisatawan untuk membuat pemesanan.';
        showToast(error, 'error');
        return { ok: false, error };
      }
      const res = demoCreateBooking(currentUser, input);
      if (res.error || !res.booking) {
        const msg = res.error ?? 'Pemesanan gagal dibuat.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      setState(res.state);
      setSelectedBookingId(res.booking.id);
      showToast(`Permintaan pemesanan ${res.booking.code} dikirim ke pemandu!`);
      return { ok: true, booking: res.booking };
    }
    try {
      if (!currentUser || currentUser.role !== 'wisatawan') throw new Error('Masuk sebagai wisatawan untuk membuat pemesanan.');
      const client = requireSupabase();
      const { data, error } = await client.rpc('create_booking_with_promo', {
        p_package_id: input.packageId, p_travel_date: input.travelDate, p_participants: input.participants,
        p_notes: input.notes, p_tourist_name: input.touristName, p_tourist_phone: input.touristPhone,
        p_promo_code: input.promoCode?.trim() || null,
        p_apply_automatic_promo: true,
      });
      if (error) throw error;
      const booking = mapBooking(Array.isArray(data) ? data[0] : data);
      setSelectedBookingId(booking.id);
      await refreshData();
      showToast(`Permintaan pemesanan ${booking.code} dikirim ke pemandu!`);
      return { ok: true, booking };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Pemesanan gagal dibuat.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const runDemoBookingTransition = (
    bookingId: string,
    action: Parameters<typeof demoTransitionBooking>[1],
    successMessage: string,
    successType: 'success' | 'info' = 'success'
  ): ActionResult => {
    const res = demoTransitionBooking(bookingId, action);
    if (res.error) {
      showToast(res.error, 'error');
      return { ok: false, error: res.error };
    }
    setState(res.state);
    showToast(successMessage, successType);
    return { ok: true };
  };

  const acceptBooking = async (bookingId: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'accept' }, 'Pesanan diterima! Menunggu pembayaran dari wisatawan.');
    return runRpc('guide_respond_to_booking', { p_booking_id: bookingId, p_accept: true, p_reason: null }, 'Pesanan diterima! Menunggu pembayaran dari wisatawan.');
  };

  const rejectBooking = async (bookingId: string, reason: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'reject', reason }, 'Pesanan ditolak dan alasannya tercatat.', 'info');
    return runRpc('guide_respond_to_booking', { p_booking_id: bookingId, p_accept: false, p_reason: reason }, 'Pesanan ditolak dan alasannya tercatat.', 'info');
  };

  const submitPaymentProof = async (bookingId: string, method: PaymentMethod, fileName: string, file: File, senderName: string): Promise<ActionResult> => {
    if (!supabase) {
      try {
        if (!currentUser) throw new Error('Silakan login terlebih dahulu.');
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
        if (!allowed.includes(file.type)) throw new Error('Format bukti pembayaran harus JPG, PNG, WEBP, atau PDF.');
        if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran bukti pembayaran maksimal 5 MB.');
        const fileDataUrl = await fileToDataUrl(file);
        return runDemoBookingTransition(
          bookingId,
          { type: 'payment', method, fileName, fileDataUrl, senderName },
          'Bukti pembayaran berhasil dikirim dan menunggu verifikasi Admin.'
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Gagal mengunggah bukti pembayaran.';
        showToast(message, 'error');
        return { ok: false, error: message };
      }
    }
    let storagePath = '';
    try {
      const client = requireSupabase();
      if (!currentUser) throw new Error('Silakan login terlebih dahulu.');
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      if (!allowed.includes(file.type)) throw new Error('Format bukti pembayaran harus JPG, PNG, WEBP, atau PDF.');
      if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran bukti pembayaran maksimal 5 MB.');
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      storagePath = `${bookingId}/${currentUser.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await client.storage.from('booking-proofs').upload(storagePath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error } = await client.rpc('submit_booking_payment', {
        p_booking_id: bookingId, p_method: method, p_file_name: fileName,
        p_storage_path: storagePath, p_sender_name: senderName,
      });
      if (error) throw error;
      await refreshData(); showToast('Bukti pembayaran berhasil dikirim dan menunggu verifikasi Admin.'); return { ok: true };
    } catch (error) {
      if (storagePath && supabase) await supabase.storage.from('booking-proofs').remove([storagePath]);
      const message = error instanceof Error ? error.message : 'Gagal mengunggah bukti pembayaran.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const verifyPaymentLunas = async (bookingId: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'verify' }, 'Pembayaran diverifikasi lunas. Tiket digital telah diterbitkan.');
    return runRpc('admin_review_booking_payment', { p_booking_id: bookingId, p_approve: true, p_note: null }, 'Pembayaran diverifikasi lunas. Tiket digital telah diterbitkan.');
  };

  const requestPaymentRevision = async (bookingId: string, note: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'revision', note }, 'Permintaan revisi bukti pembayaran dikirim.', 'info');
    return runRpc('admin_review_booking_payment', { p_booking_id: bookingId, p_approve: false, p_note: note }, 'Permintaan revisi bukti pembayaran dikirim.', 'info');
  };

  const cancelBooking = async (bookingId: string, reason?: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'cancel', reason: reason ?? 'Dibatalkan oleh wisatawan' }, 'Pesanan telah dibatalkan.', 'info');
    return runRpc('cancel_booking', { p_booking_id: bookingId, p_reason: reason ?? 'Dibatalkan oleh wisatawan' }, 'Pesanan telah dibatalkan.', 'info');
  };

  const completeTrip = async (bookingId: string) => {
    if (!supabase) return runDemoBookingTransition(bookingId, { type: 'complete' }, 'Perjalanan ditandai selesai. Wisatawan kini dapat memberikan ulasan.');
    return runRpc('complete_booking_trip', { p_booking_id: bookingId }, 'Perjalanan ditandai selesai. Wisatawan kini dapat memberikan ulasan.');
  };

  const submitReview = async (bookingId: string, rating: number, comment: string) => {
    if (!supabase) {
      if (!currentUser) {
        showToast('Silakan masuk terlebih dahulu.', 'error');
        return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
      }
      const res = demoSubmitReview(currentUser, bookingId, rating, comment);
      if (res.error) {
        showToast(res.error, 'error');
        return { ok: false, error: res.error };
      }
      setState(res.state);
      showToast('Terima kasih! Ulasan Anda telah dipublikasikan.');
      return { ok: true };
    }
    return runRpc('submit_booking_review', { p_booking_id: bookingId, p_rating: rating, p_comment: comment }, 'Terima kasih! Ulasan Anda telah dipublikasikan.');
  };

  const toggleGuideUnavailableDate = async (guideId: string, dateStr: string): Promise<ActionResult> => {
    if (!supabase) {
      const current = loadDemoState();
      const guide = current.guides.find((item) => item.id === guideId);
      if (!guide) {
        showToast('Profil Guide tidak ditemukan.', 'error');
        return { ok: false, error: 'Profil Guide tidak ditemukan.' };
      }
      const nextDates = guide.unavailableDates.includes(dateStr)
        ? guide.unavailableDates.filter((date) => date !== dateStr)
        : [...guide.unavailableDates, dateStr].sort();
      const nextState: AppState = {
        ...current,
        guides: current.guides.map((g) => (g.id === guideId ? { ...g, unavailableDates: nextDates } : g)),
      };
      saveDemoState(nextState);
      setState(nextState);
      return { ok: true };
    }
    try {
      const guide = state.guides.find((item) => item.id === guideId);
      if (!guide) throw new Error('Profil Guide tidak ditemukan.');
      const nextDates = guide.unavailableDates.includes(dateStr)
        ? guide.unavailableDates.filter((date) => date !== dateStr)
        : [...guide.unavailableDates, dateStr].sort();
      const { error } = await requireSupabase().from('guide_profiles').update({ unavailable_dates: nextDates }).eq('id', guideId);
      if (error) throw error;
      await refreshData(); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memperbarui kalender.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const saveGuideProfile = async (guideId: string, updates: GuideEditableFields): Promise<ActionResult> => {
    if (!supabase) {
      const current = loadDemoState();
      const nextState: AppState = {
        ...current,
        guides: current.guides.map((g) => (g.id === guideId ? { ...g, ...updates } : g)),
        users: current.users.map((u) => (u.id === currentUserId ? { ...u, name: updates.name, phone: updates.phone } : u)),
      };
      saveDemoState(nextState);
      setState(nextState);
      showToast('Profil pemandu berhasil diperbarui.');
      return { ok: true };
    }
    try {
      const client = requireSupabase();
      const { error: guideError } = await client.from('guide_profiles').update({
        name: updates.name, phone: updates.phone, area_label: updates.areaLabel, bio: updates.bio,
        certification: updates.certification, specialties: updates.specialties, languages: updates.languages,
      }).eq('id', guideId);
      if (guideError) throw guideError;
      const { error: profileError } = await client.from('profiles').update({ full_name: updates.name, phone: updates.phone }).eq('id', currentUserId);
      if (profileError) throw profileError;
      await refreshData(); showToast('Profil pemandu berhasil diperbarui.'); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan profil Guide.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const upsertPackage = async (guideId: string, pkgData: Omit<TourPackage, 'id' | 'guideId'>, existingId?: string): Promise<ActionResult> => {
    if (!supabase) {
      const current = loadDemoState();
      const nextPackages = existingId
        ? current.packages.map((p) => (p.id === existingId ? { ...p, ...pkgData } : p))
        : [{ id: `pkg-${Date.now()}`, guideId, ...pkgData }, ...current.packages];
      const nextState: AppState = { ...current, packages: nextPackages };
      saveDemoState(nextState);
      setState(nextState);
      showToast(existingId ? 'Paket wisata berhasil diperbarui.' : 'Paket wisata berhasil ditambahkan.');
      return { ok: true };
    }
    try {
      const client = requireSupabase();
      const payload = {
        guide_id: guideId, title: pkgData.title, location: pkgData.location, category: pkgData.category,
        price: pkgData.price, duration_hours: pkgData.durationHours, distance_km: pkgData.distanceKm,
        max_participants: pkgData.maxParticipants, meeting_point: pkgData.meetingPoint,
        meeting_point_detail: pkgData.meetingPointDetail, start_time: pkgData.startTime,
        short_description: pkgData.shortDescription, itinerary: pkgData.itinerary, includes: pkgData.includes,
        excludes: pkgData.excludes, image_url: pkgData.imageUrl, is_featured: pkgData.isFeatured ?? false,
      };
      const result = existingId
        ? await client.from('tour_packages').update(payload).eq('id', existingId)
        : await client.from('tour_packages').insert(payload);
      if (result.error) throw result.error;
      await refreshData(); showToast(existingId ? 'Paket wisata berhasil diperbarui.' : 'Paket wisata berhasil ditambahkan.'); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan paket wisata.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const deletePackage = async (packageId: string): Promise<ActionResult> => {
    if (!supabase) {
      const current = loadDemoState();
      const nextState: AppState = {
        ...current,
        packages: current.packages.filter((p) => p.id !== packageId),
      };
      saveDemoState(nextState);
      setState(nextState);
      showToast('Paket wisata telah dihapus.', 'info');
      return { ok: true };
    }
    try {
      const { error } = await requireSupabase().from('tour_packages').delete().eq('id', packageId);
      if (error) throw error;
      await refreshData(); showToast('Paket wisata telah dihapus.', 'info'); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus paket.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const approveGuideApplicant = async (guideId: string) => {
    if (!supabase) {
      const current = loadDemoState();
      const nextState: AppState = {
        ...current,
        guides: current.guides.map((g) =>
          g.id === guideId
            ? { ...g, verificationStatus: 'Terverifikasi', isBookable: true, rejectionReason: undefined }
            : g
        ),
      };
      saveDemoState(nextState);
      setState(nextState);
      showToast('Pemandu berhasil diverifikasi.');
      return { ok: true };
    }
    return runRpc('admin_set_guide_verification', { p_guide_id: guideId, p_approve: true, p_reason: null }, 'Pemandu berhasil diverifikasi.');
  };

  const rejectGuideApplicant = async (guideId: string, reason: string) => {
    if (!supabase) {
      const current = loadDemoState();
      const nextState: AppState = {
        ...current,
        guides: current.guides.map((g) =>
          g.id === guideId
            ? { ...g, verificationStatus: 'Ditolak', isBookable: false, rejectionReason: reason.trim() }
            : g
        ),
      };
      saveDemoState(nextState);
      setState(nextState);
      showToast('Pendaftaran pemandu ditolak.', 'info');
      return { ok: true };
    }
    return runRpc('admin_set_guide_verification', { p_guide_id: guideId, p_approve: false, p_reason: reason }, 'Pendaftaran pemandu ditolak.', 'info');
  };

  const updateTouristProfile = async (userId: string, updates: { name: string; phone: string; city: string }): Promise<ActionResult> => {
    if (!supabase) {
      const current = loadDemoState();
      const nextState: AppState = {
        ...current,
        users: current.users.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
      };
      saveDemoState(nextState);
      setState(nextState);
      showToast('Profil akun berhasil disimpan.');
      return { ok: true };
    }
    try {
      const { error } = await requireSupabase().from('profiles').update({ full_name: updates.name, phone: updates.phone, city: updates.city }).eq('id', userId);
      if (error) throw error;
      await refreshData(); showToast('Profil akun berhasil disimpan.'); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan profil.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const completePasswordSetup = async (password: string): Promise<ActionResult> => {
    if (!supabase) {
      setAuthTab('login');
      setPage('auth');
      showToast('Kata sandi berhasil dibuat. Silakan login menggunakan kata sandi baru.');
      return { ok: true };
    }
    try {
      const client = requireSupabase();
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      await client.auth.signOut();
      setCurrentUserId(null);
      setState((prev) => ({ ...prev, users: [], bookings: [] }));
      setAuthTab('login');
      setPage('auth');
      showToast('Kata sandi berhasil dibuat. Silakan login menggunakan kata sandi baru.');
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyimpan kata sandi.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  return (
    <AppContext.Provider value={{
      state, currentUser, page, selectedGuideId, selectedPackageId, selectedBookingId,
      pendingBookingPackageId, authTab, dashboardTab, filters, toast, isLoading,
      setFilters, navigate, showToast, clearToast, refreshData, loginWithEmail, requestPasswordReset, logout,
      registerTourist, registerGuideApplicant, startPackageBooking, getBookingPromoQuote, createBooking,
      acceptBooking, rejectBooking, submitPaymentProof, verifyPaymentLunas,
      requestPaymentRevision, cancelBooking, completeTrip, submitReview,
      toggleGuideUnavailableDate, saveGuideProfile, upsertPackage, deletePackage,
      approveGuideApplicant, rejectGuideApplicant, updateTouristProfile, completePasswordSetup,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
