export type UserRole = 'wisatawan' | 'guide' | 'admin';

export type GuideVerificationStatus =
  | 'Terverifikasi'
  | 'Menunggu Verifikasi'
  | 'Ditolak';

export type BookingStatus =
  | 'Menunggu Konfirmasi Guide'
  | 'Diterima · Siap Dibayar'
  | 'Ditolak · Tidak Ditagih'
  | 'Menunggu Verifikasi Admin'
  | 'Perlu Revisi'
  | 'Tiket Aktif · Lunas'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentMethod =
  | 'Transfer Bank BCA'
  | 'Transfer Bank Mandiri'
  | 'QRIS'
  | 'E-Wallet Dana'
  | 'E-Wallet GoPay'
  | 'E-Wallet OVO';

export type TobaLocation =
  | 'Samosir'
  | 'Tuktuk'
  | 'Tomok'
  | 'Parapat'
  | 'Balige'
  | 'Tele & Sipinsur';

export type GuideSpecialty =
  | 'Budaya Batak'
  | 'Kuliner Lokal'
  | 'Wisata Alam'
  | 'Trekking'
  | 'Fotografi';

export type GuideLanguage = 'Indonesia' | 'Inggris' | 'Batak';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  phone: string;
  city?: string;
  guideId?: string;
  createdAt: string;
}

export interface GuideProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  location: TobaLocation;
  areaLabel: string;
  bio: string;
  certification: string;
  experienceYears: number;
  specialties: GuideSpecialty[];
  languages: GuideLanguage[];
  rating: number;
  reviewCount: number;
  completedTrips: number;
  verificationStatus: GuideVerificationStatus;
  isDemo?: boolean;
  /** True only when this guide belongs to a real, verified Supabase account. */
  isBookable?: boolean;
  rejectionReason?: string;
  documentName?: string;
  unavailableDates: string[]; // YYYY-MM-DD
  joinedAt: string;
}

export interface TourPackage {
  id: string;
  guideId: string;
  title: string;
  location: TobaLocation;
  category: GuideSpecialty;
  price: number;
  durationHours: number;
  distanceKm: number;
  maxParticipants: number;
  meetingPoint: string;
  meetingPointDetail: string;
  startTime: string;
  shortDescription: string;
  itinerary: string[];
  includes: string[];
  excludes: string[];
  imageUrl: string;
  isFeatured?: boolean;
}

export interface PaymentProof {
  method: PaymentMethod;
  fileName: string;
  fileDataUrl: string;
  uploadedAt: string;
  senderName?: string;
}

export type BookingDiscountType = 'welcome' | 'early_bird' | 'campaign' | null;

export interface BookingPromoQuote {
  packagePrice: number;
  serviceFee: number;
  commissionAmount: number;
  guidePayoutAmount: number;
  discountAmount: number;
  discountType: BookingDiscountType;
  discountCode: string | null;
  discountTitle: string | null;
  discountDescription: string | null;
  totalAmount: number;
  platformContribution: number;
  message: string;
}

export interface Booking {
  id: string;
  code: string; // #TG-XXXXXX-XXX
  touristId: string;
  touristName: string;
  touristPhone: string;
  touristEmail: string;
  guideId: string;
  packageId: string;
  packageTitle: string;
  location: TobaLocation;
  travelDate: string; // YYYY-MM-DD
  startTime: string;
  participants: number;
  notes: string;
  packagePrice: number;
  serviceFee: number;
  /** Platform commission deducted from the package price (10% default). */
  commissionAmount?: number;
  /** Guide share after platform commission. */
  guidePayoutAmount?: number;
  discountAmount?: number;
  discountType?: BookingDiscountType;
  discountCode?: string;
  paidAt?: string;
  totalAmount: number;
  status: BookingStatus;
  rejectionReason?: string;
  revisionNote?: string;
  cancellationReason?: string;
  paymentProof?: PaymentProof;
  ticketQrToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  guideId: string;
  packageId: string;
  packageTitle: string;
  touristId: string;
  touristName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SearchFilters {
  query: string;
  location: string;
  specialty: string;
  language: string;
  maxPrice: number;
  date: string;
  durationFilter: string;
  participants: number;
  sortBy: 'rating' | 'price_asc' | 'price_desc';
}

export type AppPage =
  | 'home'
  | 'guides'
  | 'guide-profile'
  | 'packages'
  | 'package-detail'
  | 'booking-flow'
  | 'auth'
  | 'dashboard-wisatawan'
  | 'dashboard-guide'
  | 'dashboard-admin'
  | 'how-it-works'
  | 'help';

export interface AppState {
  users: UserAccount[];
  guides: GuideProfile[];
  packages: TourPackage[];
  bookings: Booking[];
  reviews: Review[];
}
