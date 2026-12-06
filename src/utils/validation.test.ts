import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBookingForm,
  validateEmail,
  validatePackageForm,
  validatePaymentForm,
  validateReviewForm,
  validateWhatsApp,
} from './validation';

test('validateEmail rejects invalid emails and accepts valid ones', () => {
  assert.ok(validateEmail('bukan-email'));
  assert.ok(validateEmail(''));
  assert.equal(validateEmail('sari@wisatawan.id'), undefined);
});

test('validateWhatsApp accepts Indonesian mobile numbers in local and +62 formats', () => {
  assert.equal(validateWhatsApp('0812-3456-7890'), undefined);
  assert.equal(validateWhatsApp('+62 812 3456 7890'), undefined);
  assert.equal(validateWhatsApp('6281234567890'), undefined);
  assert.ok(validateWhatsApp('07123456789'));
  assert.ok(validateWhatsApp('0215551234'));
  assert.ok(validateWhatsApp('0812345'));
  assert.ok(validateWhatsApp('0812345678901234'));
  assert.ok(validateWhatsApp('nomor tidak valid'));
});

test('validateBookingForm blocks past dates, guide unavailable dates, and excess participants', () => {
  const errPast = validateBookingForm(
    {
      travelDate: '2026-11-19',
      participants: 2,
      touristName: 'Sari Lestari',
      touristPhone: '081234567890',
    },
    4,
    ['2026-11-25'],
    '2026-11-21'
  );
  assert.ok(errPast.travelDate);

  const errUnavailable = validateBookingForm(
    {
      travelDate: '2026-11-25',
      participants: 5,
      touristName: 'Sari Lestari',
      touristPhone: '081234567890',
    },
    4,
    ['2026-11-25'],
    '2026-11-21'
  );
  assert.ok(errUnavailable.travelDate);
  assert.ok(errUnavailable.participants);

  const valid = validateBookingForm(
    {
      travelDate: '2026-11-28',
      participants: 3,
      touristName: 'Sari Lestari',
      touristPhone: '081234567890',
    },
    4,
    ['2026-11-25'],
    '2026-11-21'
  );
  assert.deepEqual(valid, {});
});

test('validatePaymentForm requires method, proof file, and sender name', () => {
  const invalid = validatePaymentForm('', '', '', '');
  assert.ok(invalid.method);
  assert.ok(invalid.proofFile);
  assert.ok(invalid.senderName);

  const valid = validatePaymentForm(
    'Transfer Bank BCA',
    'bukti.jpg',
    'data:image/png;base64,abc',
    'Sari Lestari'
  );
  assert.deepEqual(valid, {});
});

test('validatePackageForm and validateReviewForm enforce domain minimums', () => {
  const pkgInvalid = validatePackageForm({
    title: 'Abc',
    location: '',
    category: '',
    price: 10000,
    durationHours: 0,
    distanceKm: 0,
    maxParticipants: 0,
    meetingPoint: 'A',
    meetingPointDetail: 'B',
    startTime: '',
    shortDescription: 'Pendek',
  });
  assert.ok(pkgInvalid.title);
  assert.ok(pkgInvalid.price);
  assert.ok(pkgInvalid.meetingPoint);

  const revInvalid = validateReviewForm(0, 'Bagus');
  assert.ok(revInvalid.rating);
  assert.ok(revInvalid.comment);
});
