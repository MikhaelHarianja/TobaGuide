import type {
  Booking,
  BookingStatus,
  GuideProfile,
  PaymentMethod,
  Review,
  SearchFilters,
  TourPackage,
} from '../types';
import { calculateMarketplaceSettlement } from './pricing';

export const SERVICE_FEE = 5000;

export type TransitionResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string };

export function getTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPastDate(dateStr: string, todayStr: string = getTodayIso()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
  return dateStr < todayStr;
}

export function isDateUnavailableForGuide(
  dateStr: string,
  unavailableDates: string[]
): boolean {
  return unavailableDates.includes(dateStr);
}

export function calculateBookingTotal(packagePrice: number): {
  packageSubtotal: number;
  serviceFee: number;
  total: number;
} {
  const cleanPrice = Math.max(0, Math.round(packagePrice));
  return {
    packageSubtotal: cleanPrice,
    serviceFee: SERVICE_FEE,
    total: cleanPrice + SERVICE_FEE,
  };
}

export function generateBookingCode(
  existingCodes: string[],
  now: Date = new Date()
): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const prefix = `#TG-${yy}${mm}${dd}`;

  for (let i = 0; i < 50; i++) {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const candidate = `${prefix}-${suffix}`;
    if (!existingCodes.includes(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${Date.now().toString().slice(-3)}`;
}

export interface CreateBookingInput {
  existingCodes: string[];
  touristId: string;
  touristName: string;
  touristPhone: string;
  touristEmail: string;
  guideId: string;
  pkg: TourPackage;
  travelDate: string;
  participants: number;
  notes: string;
  now?: Date;
}

export function createBooking(input: CreateBookingInput): Booking {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const settlement = calculateMarketplaceSettlement(input.pkg.price, 0);
  const { packagePrice: packageSubtotal, serviceFee, totalAmount: total } = settlement;

  return {
    id: `bkg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: generateBookingCode(input.existingCodes, now),
    touristId: input.touristId,
    touristName: input.touristName.trim(),
    touristPhone: input.touristPhone.trim(),
    touristEmail: input.touristEmail.trim(),
    guideId: input.guideId,
    packageId: input.pkg.id,
    packageTitle: input.pkg.title,
    location: input.pkg.location,
    travelDate: input.travelDate,
    startTime: input.pkg.startTime,
    participants: input.participants,
    notes: input.notes.trim(),
    packagePrice: packageSubtotal,
    serviceFee,
    totalAmount: total,
    discountAmount: 0,
    discountCode: undefined,
    discountType: null,
    commissionRate: settlement.commissionRate,
    platformCommissionAmount: settlement.platformCommissionAmount,
    guidePayoutAmount: settlement.guidePayoutAmount,
    platformNetAmount: settlement.platformNetAmount,
    pricingVersion: 2,
    status: 'Menunggu Konfirmasi Guide',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function acceptBooking(booking: Booking, nowIso: string = new Date().toISOString()): TransitionResult {
  if (booking.status !== 'Menunggu Konfirmasi Guide') {
    return {
      ok: false,
      error: `Pesanan dengan status "${booking.status}" tidak dapat diterima.`,
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Diterima · Siap Dibayar',
      rejectionReason: undefined,
      updatedAt: nowIso,
    },
  };
}

export function rejectBooking(
  booking: Booking,
  reason: string,
  nowIso: string = new Date().toISOString()
): TransitionResult {
  if (booking.status !== 'Menunggu Konfirmasi Guide') {
    return {
      ok: false,
      error: `Pesanan dengan status "${booking.status}" tidak dapat ditolak.`,
    };
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    return {
      ok: false,
      error: 'Alasan penolakan wajib diisi minimal 5 karakter.',
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Ditolak · Tidak Ditagih',
      rejectionReason: cleanReason,
      updatedAt: nowIso,
    },
  };
}

export function submitPaymentProof(
  booking: Booking,
  method: PaymentMethod,
  fileName: string,
  fileDataUrl: string,
  senderName?: string,
  nowIso: string = new Date().toISOString()
): TransitionResult {
  if (
    booking.status !== 'Diterima · Siap Dibayar' &&
    booking.status !== 'Perlu Revisi'
  ) {
    return {
      ok: false,
      error: `Bukti pembayaran tidak dapat diunggah pada status "${booking.status}".`,
    };
  }
  if (!fileName || !fileDataUrl) {
    return {
      ok: false,
      error: 'File bukti transfer wajib dipilih sebelum dikirim.',
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Menunggu Verifikasi Admin',
      revisionNote: undefined,
      paymentProof: {
        method,
        fileName,
        fileDataUrl,
        senderName: senderName?.trim() || booking.touristName,
        uploadedAt: nowIso,
      },
      updatedAt: nowIso,
    },
  };
}

export function verifyPaymentLunas(
  booking: Booking,
  nowIso: string = new Date().toISOString()
): TransitionResult {
  if (booking.status !== 'Menunggu Verifikasi Admin') {
    return {
      ok: false,
      error: `Hanya pesanan berstatus "Menunggu Verifikasi Admin" yang dapat dilunaskan.`,
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Tiket Aktif · Lunas',
      revisionNote: undefined,
      ticketQrToken: `TG-QR-${booking.code.replace('#', '')}-${booking.id.slice(-4).toUpperCase()}`,
      updatedAt: nowIso,
    },
  };
}

export function requestPaymentRevision(
  booking: Booking,
  note: string,
  nowIso: string = new Date().toISOString()
): TransitionResult {
  if (booking.status !== 'Menunggu Verifikasi Admin') {
    return {
      ok: false,
      error: `Hanya pesanan berstatus "Menunggu Verifikasi Admin" yang dapat diminta revisi.`,
    };
  }
  const cleanNote = note.trim();
  if (cleanNote.length < 5) {
    return {
      ok: false,
      error: 'Catatan revisi pembayaran wajib diisi minimal 5 karakter.',
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Perlu Revisi',
      revisionNote: cleanNote,
      updatedAt: nowIso,
    },
  };
}

export function cancelBooking(
  booking: Booking,
  reason: string = 'Dibatalkan oleh wisatawan',
  nowIso: string = new Date().toISOString()
): TransitionResult {
  const cancellable: BookingStatus[] = [
    'Menunggu Konfirmasi Guide',
    'Diterima · Siap Dibayar',
    'Menunggu Verifikasi Admin',
    'Perlu Revisi',
  ];
  if (!cancellable.includes(booking.status)) {
    return {
      ok: false,
      error: `Pesanan dengan status "${booking.status}" tidak dapat dibatalkan.`,
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Dibatalkan',
      cancellationReason: reason.trim() || 'Dibatalkan oleh wisatawan',
      updatedAt: nowIso,
    },
  };
}

export function completeTrip(
  booking: Booking,
  nowIso: string = new Date().toISOString()
): TransitionResult {
  if (booking.status !== 'Tiket Aktif · Lunas') {
    return {
      ok: false,
      error: `Hanya perjalanan dengan status "Tiket Aktif · Lunas" yang dapat ditandai selesai.`,
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: 'Selesai',
      updatedAt: nowIso,
    },
  };
}

export function canReviewBooking(booking: Booking, reviews: Review[]): boolean {
  if (booking.status !== 'Selesai') return false;
  return !reviews.some((r) => r.bookingId === booking.id);
}

export function recalculateGuideRating(
  guideId: string,
  reviews: Review[],
  fallbackRating: number = 4.8
): { rating: number; reviewCount: number } {
  const guideReviews = reviews.filter((r) => r.guideId === guideId);
  if (guideReviews.length === 0) {
    return { rating: fallbackRating, reviewCount: 0 };
  }
  const sum = guideReviews.reduce((acc, r) => acc + r.rating, 0);
  return {
    rating: Math.round((sum / guideReviews.length) * 10) / 10,
    reviewCount: guideReviews.length,
  };
}

export type TouristTabKey =
  | 'Semua'
  | 'Menunggu'
  | 'Siap Bayar / Proses'
  | 'Tiket Aktif'
  | 'Selesai'
  | 'Dibatalkan / Ditolak';

export function getTouristTabCategory(status: BookingStatus): Exclude<TouristTabKey, 'Semua'> {
  switch (status) {
    case 'Menunggu Konfirmasi Guide':
      return 'Menunggu';
    case 'Diterima · Siap Dibayar':
    case 'Menunggu Verifikasi Admin':
    case 'Perlu Revisi':
      return 'Siap Bayar / Proses';
    case 'Tiket Aktif · Lunas':
      return 'Tiket Aktif';
    case 'Selesai':
      return 'Selesai';
    case 'Ditolak · Tidak Ditagih':
    case 'Dibatalkan':
      return 'Dibatalkan / Ditolak';
  }
}

export interface GuideWithPackages {
  guide: GuideProfile;
  packages: TourPackage[];
  lowestPrice: number;
}

export function filterAndSortGuides(
  guides: GuideProfile[],
  packages: TourPackage[],
  filters: SearchFilters
): GuideWithPackages[] {
  const verifiedGuides = guides.filter((g) => g.verificationStatus === 'Terverifikasi');
  const query = filters.query.trim().toLowerCase();

  const items: GuideWithPackages[] = [];

  for (const guide of verifiedGuides) {
    const guidePkgs = packages.filter((p) => p.guideId === guide.id);
    if (guidePkgs.length === 0) continue;

    // Location filter (matches guide location or areaLabel or package location)
    if (filters.location && filters.location !== 'Semua') {
      const locLower = filters.location.toLowerCase();
      const matchesGuideLoc =
        guide.location.toLowerCase() === locLower ||
        guide.areaLabel.toLowerCase().includes(locLower);
      const matchesPkgLoc = guidePkgs.some((p) => p.location.toLowerCase() === locLower);
      if (!matchesGuideLoc && !matchesPkgLoc) continue;
    }

    // Specialization filter
    if (filters.specialty && filters.specialty !== 'Semua') {
      const hasSpec =
        guide.specialties.includes(filters.specialty as GuideProfile['specialties'][number]) ||
        guidePkgs.some((p) => p.category === filters.specialty);
      if (!hasSpec) continue;
    }

    // Language filter
    if (filters.language && filters.language !== 'Semua') {
      if (!guide.languages.includes(filters.language as GuideProfile['languages'][number])) {
        continue;
      }
    }

    // Date availability filter
    if (filters.date && isDateUnavailableForGuide(filters.date, guide.unavailableDates)) {
      continue;
    }

    // Matching packages for capacity, duration, and price
    const matchingPkgs = guidePkgs.filter((p) => {
      if (filters.participants > 0 && p.maxParticipants < filters.participants) return false;
      if (filters.maxPrice > 0 && p.price > filters.maxPrice) return false;
      if (filters.durationFilter === 'short' && p.durationHours > 4) return false;
      if (filters.durationFilter === 'full' && p.durationHours <= 4) return false;
      return true;
    });

    if (matchingPkgs.length === 0) continue;

    // Search query across guide name, bio, area, package titles
    if (query) {
      const hay = [
        guide.name,
        guide.areaLabel,
        guide.location,
        guide.bio,
        ...guide.specialties,
        ...guidePkgs.map((p) => `${p.title} ${p.meetingPoint}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) continue;
    }

    const lowestPrice = Math.min(...matchingPkgs.map((p) => p.price));
    items.push({ guide, packages: matchingPkgs, lowestPrice });
  }

  items.sort((a, b) => {
    if (filters.sortBy === 'price_asc') return a.lowestPrice - b.lowestPrice;
    if (filters.sortBy === 'price_desc') return b.lowestPrice - a.lowestPrice;
    if (b.guide.rating !== a.guide.rating) return b.guide.rating - a.guide.rating;
    return b.guide.reviewCount - a.guide.reviewCount;
  });

  return items;
}

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function formatDateId(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${d} ${months[m - 1]} ${y}`;
}
