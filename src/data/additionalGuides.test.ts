import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADDITIONAL_GUIDE_USERS,
  ADDITIONAL_GUIDES,
  ADDITIONAL_PACKAGES,
  ADDITIONAL_REVIEWS,
  mergeMissingById,
} from './additionalGuides';
import { filterAndSortGuides, recalculateGuideRating } from '../utils/bookingLogic';
import type { SearchFilters } from '../types';

test('additional guides cover all 6 Lake Toba locations with unique IDs and emails', () => {
  assert.equal(ADDITIONAL_GUIDES.length, 6);
  const ids = new Set(ADDITIONAL_GUIDES.map((g) => g.id));
  const emails = new Set(ADDITIONAL_GUIDES.map((g) => g.email.toLowerCase()));
  assert.equal(ids.size, ADDITIONAL_GUIDES.length);
  assert.equal(emails.size, ADDITIONAL_GUIDES.length);

  const locations = new Set(ADDITIONAL_GUIDES.map((g) => g.location));
  assert.deepEqual(
    locations,
    new Set(['Tuktuk', 'Tomok', 'Parapat', 'Balige', 'Tele & Sipinsur', 'Samosir'])
  );

  for (const guide of ADDITIONAL_GUIDES) {
    assert.equal(guide.verificationStatus, 'Terverifikasi');
    assert.ok(
      ADDITIONAL_GUIDE_USERS.some((u) => u.id === guide.userId && u.guideId === guide.id),
      `Demo user account should match ${guide.id}`
    );
  }
});

test('additional packages link to additional guides with real Lake Toba photos and default-visible pricing', () => {
  assert.equal(ADDITIONAL_PACKAGES.length, 6);
  for (const pkg of ADDITIONAL_PACKAGES) {
    assert.ok(
      ADDITIONAL_GUIDES.some((g) => g.id === pkg.guideId),
      `Package ${pkg.id} must link to an additional guide`
    );
    assert.ok(
      pkg.imageUrl.startsWith('https://commons.wikimedia.org/'),
      `Package ${pkg.id} must use a real Lake Toba photo`
    );
    assert.ok(pkg.price <= 700000, `Package ${pkg.id} should be visible under default maxPrice`);
    assert.ok(pkg.itinerary.length >= 4);
    assert.ok(pkg.includes.length >= 3);
  }
});

test('additional guide ratings and reviewCounts match seeded reviews accurately', () => {
  for (const guide of ADDITIONAL_GUIDES) {
    const { rating, reviewCount } = recalculateGuideRating(guide.id, ADDITIONAL_REVIEWS);
    assert.equal(guide.reviewCount, reviewCount, `Review count mismatch for ${guide.id}`);
    assert.equal(guide.rating, rating, `Rating mismatch for ${guide.id}`);
  }
});

test('mergeMissingById preserves existing records and appends only missing IDs', () => {
  const existing = [
    { id: 'guide-lamhot', name: 'Lamhot Edited' },
    { id: 'guide-hendrik', name: 'Hendrik Custom' },
  ];
  const additions = [
    { id: 'guide-hendrik', name: 'Hendrik Default' },
    { id: 'guide-sinta', name: 'Sinta Nainggolan' },
  ];
  const merged = mergeMissingById(existing, additions);
  assert.equal(merged.length, 3);
  assert.equal(merged[1].name, 'Hendrik Custom');
  assert.equal(merged[2].id, 'guide-sinta');
});

test('filterAndSortGuides surfaces all 6 additional guides and supports location filtering', () => {
  const baseFilters: SearchFilters = {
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
  const all = filterAndSortGuides(ADDITIONAL_GUIDES, ADDITIONAL_PACKAGES, baseFilters);
  assert.equal(all.length, 6);

  const tuktuk = filterAndSortGuides(ADDITIONAL_GUIDES, ADDITIONAL_PACKAGES, {
    ...baseFilters,
    location: 'Tuktuk',
  });
  assert.equal(tuktuk.length, 1);
  assert.equal(tuktuk[0].guide.id, 'guide-hendrik');
});
