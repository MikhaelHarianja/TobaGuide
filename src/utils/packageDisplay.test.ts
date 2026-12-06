import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDurationLabel,
  formatPackageDisplayTitle,
  PACKAGE_REAL_IMAGES,
  REGIONAL_DESTINATIONS,
  resolvePackageImageUrl,
} from './packageDisplay';
import { PHOTO_URLS } from '../data/photoSources';

test('formatDurationLabel formats integers and half-hours cleanly in Indonesian', () => {
  assert.equal(formatDurationLabel(4), '4 Jam');
  assert.equal(formatDurationLabel(3.5), '3,5 Jam');
});

test('formatPackageDisplayTitle formats catalog packages with specific route and duration', () => {
  const title = formatPackageDisplayTitle({
    id: 'pkg-jelajah-samosir',
    title: 'Jelajah Budaya Samosir',
    location: 'Tomok',
    durationHours: 4,
  });
  assert.equal(title, 'Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita (4 Jam)');
});

test('formatPackageDisplayTitle preserves custom guide package titles unchanged', () => {
  const custom = formatPackageDisplayTitle({
    id: 'pkg-custom-999',
    title: 'Wisata Kopi Lintong & Tepian Muara',
    location: 'Balige',
    durationHours: 5,
  });
  assert.equal(custom, 'Wisata Kopi Lintong & Tepian Muara');
});

test('resolvePackageImageUrl always uses the reviewed image for known package IDs, even if the DB holds an old or mismatched URL', () => {
  assert.equal(
    resolvePackageImageUrl({
      id: 'pkg-jelajah-samosir',
      imageUrl: '/images/pkg_samosir_culture_1795261278359.jpg',
    }),
    PACKAGE_REAL_IMAGES['pkg-jelajah-samosir']
  );
  assert.equal(
    resolvePackageImageUrl({
      id: 'pkg-ulos-kuliner',
      imageUrl: '/images/pkg_balige_heritage_1795261279784.jpg',
    }),
    PACKAGE_REAL_IMAGES['pkg-ulos-kuliner']
  );
  assert.equal(
    resolvePackageImageUrl({
      id: 'pkg-custom-999',
      imageUrl: '/images/real-parapat-lake.jpg',
    }),
    '/images/real-parapat-lake.jpg'
  );
});

test('REGIONAL_DESTINATIONS covers all 6 TobaLocation areas with real photos', () => {
  assert.equal(REGIONAL_DESTINATIONS.length, 6);
  const names = REGIONAL_DESTINATIONS.map((d) => d.location);
  assert.deepEqual(names, ['Samosir', 'Tomok', 'Tuktuk', 'Parapat', 'Balige', 'Tele & Sipinsur']);
  for (const region of REGIONAL_DESTINATIONS) {
    assert.ok(region.imageUrl.startsWith('https://commons.wikimedia.org/'));
  }
  assert.equal(new Set(REGIONAL_DESTINATIONS.map((region) => region.imageUrl)).size, REGIONAL_DESTINATIONS.length);
});

test('all curated package photographs are distinct from each other and the region/hero photographs', () => {
  const packageUrls = Object.values(PACKAGE_REAL_IMAGES);
  assert.equal(new Set(packageUrls).size, packageUrls.length);
  const regionUrls = REGIONAL_DESTINATIONS.map((region) => region.imageUrl);
  assert.equal(packageUrls.some((url) => regionUrls.includes(url)), false);
  assert.equal(regionUrls.includes(PHOTO_URLS.heroLakeToba), false);
  assert.equal(packageUrls.includes(PHOTO_URLS.heroLakeToba), false);
});
