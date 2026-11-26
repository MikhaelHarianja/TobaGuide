import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
import { requireSupabase, supabase } from '../lib/supabase';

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
  createBooking: (input: { packageId: string; travelDate: string; participants: number; touristName: string; touristPhone: string; notes: string }) => Promise<ActionResult<Booking>>;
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
  const [state, setState] = useState<AppState>(EMPTY_APP_STATE);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [page, setPage] = useState<AppPage>(() => (window.location.search.includes('code=') || /type=(invite|recovery)/.test(window.location.hash) ? 'auth' : 'home'));
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [pendingBookingPackageId, setPendingBookingPackageId] = useState<string | null>(null);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'register-guide'>('login');
  const [dashboardTab, setDashboardTab] = useState('overview');
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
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
    const guides = Array.from(guideMap.values());
    const guideByUser = new Map<string, string>();
    for (const guide of guides) if (guide.userId) guideByUser.set(guide.userId, guide.id);
    const users = (profileResult.data ?? []).map((row: any) => mapUser(row, guideByUser.get(row.id)));
    const packageRows = (packageResult.data ?? []).map(mapPackage);
    const reviewRows = (reviewResult.data ?? []).map(mapReview);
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
    if (!supabase) return;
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
      setIsLoading(false);
      showToast('Konfigurasi Supabase belum diisi. Lengkapi file .env.local sebelum menjalankan aplikasi.', 'error');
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
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) throw new Error('Masukkan email akun terlebih dahulu.');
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

  const registerTourist = (input: { name: string; email: string; phone: string; password: string }) =>
    signUp({ ...input, role: 'wisatawan', metadata: { city: 'Indonesia' } });

  const registerGuideApplicant = (input: {
    name: string; email: string; phone: string; password: string; location: GuideProfile['location'];
    bio: string; certification: string; specialties: GuideProfile['specialties'];
    languages: GuideProfile['languages']; documentName: string;
  }) => signUp({ ...input, role: 'guide', metadata: {
    location: input.location, area_label: input.location, bio: input.bio,
    certification: input.certification, specialties: input.specialties,
    languages: input.languages, document_name: input.documentName, experience_years: 0,
  } });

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

  const createBooking = async (input: { packageId: string; travelDate: string; participants: number; touristName: string; touristPhone: string; notes: string }): Promise<ActionResult<Booking>> => {
    try {
      if (!currentUser || currentUser.role !== 'wisatawan') throw new Error('Masuk sebagai wisatawan untuk membuat pemesanan.');
      const client = requireSupabase();
      const { data, error } = await client.rpc('create_booking', {
        p_package_id: input.packageId, p_travel_date: input.travelDate, p_participants: input.participants,
        p_notes: input.notes, p_tourist_name: input.touristName, p_tourist_phone: input.touristPhone,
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

  const acceptBooking = (bookingId: string) => runRpc('guide_respond_to_booking', { p_booking_id: bookingId, p_accept: true, p_reason: null }, 'Pesanan diterima! Menunggu pembayaran dari wisatawan.');
  const rejectBooking = (bookingId: string, reason: string) => runRpc('guide_respond_to_booking', { p_booking_id: bookingId, p_accept: false, p_reason: reason }, 'Pesanan ditolak dan alasannya tercatat.', 'info');

  const submitPaymentProof = async (bookingId: string, method: PaymentMethod, fileName: string, file: File, senderName: string): Promise<ActionResult> => {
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

  const verifyPaymentLunas = (bookingId: string) => runRpc('admin_review_booking_payment', { p_booking_id: bookingId, p_approve: true, p_note: null }, 'Pembayaran diverifikasi lunas. Tiket digital telah diterbitkan.');
  const requestPaymentRevision = (bookingId: string, note: string) => runRpc('admin_review_booking_payment', { p_booking_id: bookingId, p_approve: false, p_note: note }, 'Permintaan revisi bukti pembayaran dikirim.', 'info');
  const cancelBooking = (bookingId: string, reason?: string) => runRpc('cancel_booking', { p_booking_id: bookingId, p_reason: reason ?? 'Dibatalkan oleh wisatawan' }, 'Pesanan telah dibatalkan.', 'info');
  const completeTrip = (bookingId: string) => runRpc('complete_booking_trip', { p_booking_id: bookingId }, 'Perjalanan ditandai selesai. Wisatawan kini dapat memberikan ulasan.');
  const submitReview = (bookingId: string, rating: number, comment: string) => runRpc('submit_booking_review', { p_booking_id: bookingId, p_rating: rating, p_comment: comment }, 'Terima kasih! Ulasan Anda telah dipublikasikan.');

  const toggleGuideUnavailableDate = async (guideId: string, dateStr: string): Promise<ActionResult> => {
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
    try {
      const { error } = await requireSupabase().from('tour_packages').delete().eq('id', packageId);
      if (error) throw error;
      await refreshData(); showToast('Paket wisata telah dihapus.', 'info'); return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus paket.';
      showToast(message, 'error'); return { ok: false, error: message };
    }
  };

  const approveGuideApplicant = (guideId: string) => runRpc('admin_set_guide_verification', { p_guide_id: guideId, p_approve: true, p_reason: null }, 'Pemandu berhasil diverifikasi.');
  const rejectGuideApplicant = (guideId: string, reason: string) => runRpc('admin_set_guide_verification', { p_guide_id: guideId, p_approve: false, p_reason: reason }, 'Pendaftaran pemandu ditolak.', 'info');

  const updateTouristProfile = async (userId: string, updates: { name: string; phone: string; city: string }): Promise<ActionResult> => {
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
      registerTourist, registerGuideApplicant, startPackageBooking, createBooking,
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
