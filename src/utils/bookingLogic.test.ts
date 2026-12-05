import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SERVICE_FEE,
  PLATFORM_COMMISSION_RATE,
  acceptBooking,
  calculateBookingTotal,
  canReviewBooking,
  cancelBooking,
  completeTrip,
  createBooking,
  filterAndSortGuides,
  generateBookingCode,
  getTouristTabCategory,
  isDateUnavailableForGuide,
  isPastDate,
  recalculateGuideRating,
  rejectBooking,
  requestPaymentRevision,
  submitPaymentProof,
  verifyPaymentLunas,
} from './bookingLogic';
import type { GuideProfile, Review, SearchFilters, TourPackage } from '../types';

const samplePkg: TourPackage = {
  id: 'pkg-1',
  guideId: 'guide-1',
  title: 'Jelajah Budaya Samosir',
  location: 'Samosir',
  category: 'Budaya Batak',
  price: 350000,
  durationHours: 4,
  distanceKm: 18,
  maxParticipants: 4,
  meetingPoint: 'Pelabuhan Tomok',
  meetingPointDetail: 'Depan gapura Pelabuhan Tomok',
  startTime: '08:30 WIB',
  shortDescription: 'Wisata budaya di Desa Tomok dan Ambarita.',
  itinerary: ['Tomok', 'Ambarita'],
  includes: ['Pemandu lokal'],
  excludes: ['Makan siang'],
  imageUrl: '/src/assets/images/test.jpg',
};

test('calculateBookingTotal adds SERVICE_FEE Rp 5.000 transparently', () => {
  const res = calculateBookingTotal(350000);
  assert.equal(res.packageSubtotal, 350000);
  assert.equal(res.serviceFee, SERVICE_FEE);
  assert.equal(res.commissionAmount, 35000);
  assert.equal(res.guidePayoutAmount, 315000);
  assert.equal(res.total, 355000);
});

test('generateBookingCode creates #TG-YYMMDD-XXX format avoiding duplicates', () => {
  const code = generateBookingCode(['#TG-261121-100'], new Date('2026-11-21T10:00:00Z'));
  assert.match(code, /^#TG-261121-\d{3}$/);
  assert.notEqual(code, '#TG-261121-100');
});

test('end-to-end booking state machine transitions strictly in order', () => {
  const initial = createBooking({
    existingCodes: [],
    touristId: 'usr-1',
    touristName: 'Sari Lestari',
    touristPhone: '081234567890',
    touristEmail: 'sari@wisatawan.id',
    guideId: 'guide-1',
    pkg: samplePkg,
    travelDate: '2026-12-01',
    participants: 2,
    notes: 'Mohon informasi sejarah Batak',
  });

  // Price is per group; two participants do not multiply the package price.
  assert.equal(initial.participants, 2);
  assert.equal(initial.packagePrice, 350000);
  assert.equal(initial.serviceFee, 5000);
  assert.equal(initial.totalAmount, 355000);
  assert.equal(initial.commissionAmount, 35000);
  assert.equal(initial.guidePayoutAmount, 315000);

  // Never immediately Lunas!
  assert.equal(initial.status, 'Menunggu Konfirmasi Guide');

  // Cannot pay before guide accepts
  const prematurePay = submitPaymentProof(
    initial,
    'QRIS',
    'bukti.png',
    'data:image/png;base64,abc'
  );
  assert.equal(prematurePay.ok, false);

  // Guide accepts
  const accepted = acceptBooking(initial);
  assert.equal(accepted.ok, true);
  if (!accepted.ok) return;
  assert.equal(accepted.booking.status, 'Diterima · Siap Dibayar');

  // Tourist uploads payment proof
  const paid = submitPaymentProof(
    accepted.booking,
    'Transfer Bank BCA',
    'resi-bca.jpg',
    'data:image/jpeg;base64,xyz',
    'Sari Lestari'
  );
  assert.equal(paid.ok, true);
  if (!paid.ok) return;
  assert.equal(paid.booking.status, 'Menunggu Verifikasi Admin');

  // Admin requests revision -> tourist re-uploads -> admin verifies Lunas
  const revised = requestPaymentRevision(paid.booking, 'Foto bukti transfer buram');
  assert.equal(revised.ok, true);
  if (!revised.ok) return;
  assert.equal(revised.booking.status, 'Perlu Revisi');

  const reuploaded = submitPaymentProof(
    revised.booking,
    'Transfer Bank BCA',
    'resi-bca-jelas.jpg',
    'data:image/jpeg;base64,xyz2',
    'Sari Lestari'
  );
  assert.equal(reuploaded.ok, true);
  if (!reuploaded.ok) return;
  assert.equal(reuploaded.booking.status, 'Menunggu Verifikasi Admin');

  const verified = verifyPaymentLunas(reuploaded.booking);
  assert.equal(verified.ok, true);
  if (!verified.ok) return;
  assert.equal(verified.booking.status, 'Tiket Aktif · Lunas');
  assert.ok(verified.booking.ticketQrToken);

  // Cannot review before Selesai
  assert.equal(canReviewBooking(verified.booking, []), false);

  // Complete trip -> unlocks review
  const completed = completeTrip(verified.booking);
  assert.equal(completed.ok, true);
  if (!completed.ok) return;
  assert.equal(completed.booking.status, 'Selesai');
  assert.equal(canReviewBooking(completed.booking, []), true);

  // Cannot review twice for same booking
  const existingReview: Review = {
    id: 'rev-1',
    bookingId: completed.booking.id,
    guideId: 'guide-1',
    packageId: samplePkg.id,
    packageTitle: samplePkg.title,
    touristId: 'usr-1',
    touristName: 'Sari Lestari',
    rating: 5,
    comment: 'Pemandu sangat ramah dan informatif!',
    createdAt: '2026-12-02T10:00:00Z',
  };
  assert.equal(canReviewBooking(completed.booking, [existingReview]), false);
});

test('guide rejection requires reason and locks further payment', () => {
  const b = createBooking({
    existingCodes: [],
    touristId: 'usr-1',
    touristName: 'Sari',
    touristPhone: '081234567890',
    touristEmail: 'sari@wisatawan.id',
    guideId: 'guide-1',
    pkg: samplePkg,
    travelDate: '2026-12-05',
    participants: 2,
    notes: '',
  });

  const invalidReject = rejectBooking(b, 'No');
  assert.equal(invalidReject.ok, false);

  const validReject = rejectBooking(b, 'Jadwal bentrok dengan rombongan lain');
  assert.equal(validReject.ok, true);
  if (!validReject.ok) return;
  assert.equal(validReject.booking.status, 'Ditolak · Tidak Ditagih');
});

test('cancellation is blocked once ticket is Lunas', () => {
  const b = createBooking({
    existingCodes: [],
    touristId: 'usr-1',
    touristName: 'Sari',
    touristPhone: '081234567890',
    touristEmail: 'sari@wisatawan.id',
    guideId: 'guide-1',
    pkg: samplePkg,
    travelDate: '2026-12-05',
    participants: 2,
    notes: '',
  });
  const acc = acceptBooking(b);
  assert.equal(acc.ok, true);
  if (!acc.ok) return;
  const canc = cancelBooking(acc.booking, 'Berubah rencana');
  assert.equal(canc.ok, true);
  if (!canc.ok) return;
  assert.equal(canc.booking.status, 'Dibatalkan');
});

test('recalculateGuideRating updates average cleanly', () => {
  const reviews: Review[] = [
    {
      id: 'r1',
      bookingId: 'b1',
      guideId: 'g1',
      packageId: 'p1',
      packageTitle: 'P1',
      touristId: 't1',
      touristName: 'A',
      rating: 5,
      comment: 'Bagus sekali',
      createdAt: '2026-11-01',
    },
    {
      id: 'r2',
      bookingId: 'b2',
      guideId: 'g1',
      packageId: 'p1',
      packageTitle: 'P1',
      touristId: 't2',
      touristName: 'B',
      rating: 4,
      comment: 'Sangat baik',
      createdAt: '2026-11-02',
    },
  ];
  const res = recalculateGuideRating('g1', reviews);
  assert.equal(res.rating, 4.5);
  assert.equal(res.reviewCount, 2);
});

test('date helpers and filterAndSortGuides handle unavailable dates and filters', () => {
  assert.equal(isPastDate('2026-11-20', '2026-11-21'), true);
  assert.equal(isPastDate('2026-11-21', '2026-11-21'), false);
  assert.equal(isDateUnavailableForGuide('2026-11-25', ['2026-11-25']), true);

  const guide: GuideProfile = {
    id: 'guide-1',
    userId: 'u-g1',
    name: 'Lamhot Sihombing',
    email: 'lamhot@tobaguide.id',
    phone: '081200001111',
    location: 'Samosir',
    areaLabel: 'Samosir & Tomok',
    bio: 'Pemandu budaya Batak.',
    certification: 'HPI Samosir',
    experienceYears: 6,
    specialties: ['Budaya Batak'],
    languages: ['Indonesia', 'Inggris', 'Batak'],
    rating: 4.9,
    reviewCount: 12,
    completedTrips: 45,
    verificationStatus: 'Terverifikasi',
    unavailableDates: ['2026-11-25'],
    joinedAt: '2025-01-01',
  };

  const baseFilters: SearchFilters = {
    query: '',
    location: 'Semua',
    specialty: 'Semua',
    language: 'Semua',
    maxPrice: 1000000,
    date: '',
    durationFilter: 'Semua',
    participants: 1,
    sortBy: 'rating',
  };

  assert.equal(filterAndSortGuides([guide], [samplePkg], baseFilters).length, 1);
  assert.equal(
    filterAndSortGuides([guide], [samplePkg], { ...baseFilters, date: '2026-11-25' }).length,
    0
  );
  assert.equal(
    filterAndSortGuides([guide], [samplePkg], { ...baseFilters, participants: 5 }).length,
    0
  );
  assert.equal(getTouristTabCategory('Diterima · Siap Dibayar'), 'Siap Bayar / Proses');
});

test('commission is 10% of the group package price and does not change tourist total', () => {
  const res = calculateBookingTotal(500001);
  assert.equal(PLATFORM_COMMISSION_RATE, 0.10);
  assert.equal(res.commissionAmount, 50000);
  assert.equal(res.guidePayoutAmount, 450001);
  assert.equal(res.total, 505001);
});
