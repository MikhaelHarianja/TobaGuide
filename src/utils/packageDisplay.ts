import type { TourPackage } from '../types';

const SPECIFIC_PACKAGE_TITLES: Record<string, string> = {
  'pkg-jelajah-samosir': 'Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita (4 Jam)',
  'pkg-sunset-tuktuk': 'Sunset Photography Tepi Danau — Semenanjung Tuktuk (3 Jam)',
  'pkg-keliling-samosir': 'Keliling Pulau Samosir Full Day — Sidihoni, Lumban Suhi & Tano Ponggol (7 Jam)',
  'pkg-parapat-tour': 'Pesona Kota & Tepian Danau — Parapat & Pesanggrahan Bung Karno (4 Jam)',
  'pkg-balige-heritage': 'Balige Heritage & Tepian Pasir Putih — Museum TB Silalahi & Lumban Bulbul (4 Jam)',
  'pkg-ulos-kuliner': 'Wisata Wastra Ulos & Kuliner Pasar Balerong — Balige (3,5 Jam)',
  'pkg-trekking-tele': 'Trekking Hutan Pinus & Kaldera — Menara Pandang Tele ke Sipinsur (5 Jam)',
  'pkg-efrata-holbung': 'Eksplorasi Air Terjun Efrata & Sabana Bukit Holbung — Samosir (5 Jam)',
};

export const PACKAGE_REAL_IMAGES: Record<string, string> = {
  'pkg-jelajah-samosir': '/images/pkg_samosir_culture_1795261278359.jpg',
  'pkg-sunset-tuktuk': '/images/hero_lake_toba_1795261278571.jpg',
  'pkg-keliling-samosir': '/images/pkg_tele_sipinsur_1795261278682.jpg',
  'pkg-parapat-tour': '/images/hero_lake_toba_1795261278571.jpg',
  'pkg-balige-heritage': '/images/pkg_balige_heritage_1795261279784.jpg',
  'pkg-ulos-kuliner': '/images/pkg_balige_heritage_1795261279784.jpg',
  'pkg-trekking-tele': '/images/pkg_tele_sipinsur_1795261278682.jpg',
  'pkg-efrata-holbung': '/images/pkg_efrata_waterfall_1795261279867.jpg',
  'pkg-tuktuk-cycling': '/images/hero_lake_toba_1795261278571.jpg',
  'pkg-simanindo-tomok': '/images/pkg_samosir_culture_1795261278359.jpg',
  'pkg-batu-gantung': '/images/hero_lake_toba_1795261278571.jpg',
  'pkg-balige-kuliner': '/images/pkg_balige_heritage_1795261279784.jpg',
  'pkg-bakara-sipinsur': '/images/pkg_tele_sipinsur_1795261278682.jpg',
  'pkg-pusuk-buhit': '/images/pkg_tele_sipinsur_1795261278682.jpg',
};

const HERO_FALLBACK = '/images/hero_lake_toba_1795261278571.jpg';
const AVAILABLE_LOCAL_IMAGES = new Set([
  'hero_lake_toba_1795261278571.jpg',
  'pkg_samosir_culture_1795261278359.jpg',
  'pkg_tele_sipinsur_1795261278682.jpg',
  'pkg_efrata_waterfall_1795261279867.jpg',
  'pkg_balige_heritage_1795261279784.jpg',
]);

const LEGACY_IMAGE_URLS: Record<string, string> = {
  '/images/real-hero-toba.jpg': HERO_FALLBACK,
  '/images/real-tomok-culture.jpg': '/images/pkg_samosir_culture_1795261278359.jpg',
  '/images/real-tuktuk-sunset.jpg': HERO_FALLBACK,
  '/images/real-samosir-sidihoni.jpg': '/images/pkg_tele_sipinsur_1795261278682.jpg',
  '/images/real-parapat-lake.jpg': HERO_FALLBACK,
  '/images/real-balige-heritage.jpg': '/images/pkg_balige_heritage_1795261279784.jpg',
  '/images/real-ulos-kuliner.jpg': '/images/pkg_balige_heritage_1795261279784.jpg',
  '/images/real-tele-morning.jpg': '/images/pkg_tele_sipinsur_1795261278682.jpg',
  '/images/real-efrata-holbung.jpg': '/images/pkg_efrata_waterfall_1795261279867.jpg',
};

const LEGACY_IMAGE_PREFIXES = [
  '/images/hero_lake_toba_',
  '/images/pkg_samosir_culture_',
  '/images/pkg_tele_sipinsur_',
  '/images/pkg_efrata_waterfall_',
  '/images/pkg_balige_heritage_',
  '/src/assets/images/',
];

export function resolvePackageImageUrl(
  pkg: Pick<TourPackage, 'id' | 'imageUrl'>
): string {
  const packageImage = PACKAGE_REAL_IMAGES[pkg.id];
  const current = (pkg.imageUrl || '').trim();

  if (!current) return packageImage || HERO_FALLBACK;
  if (LEGACY_IMAGE_URLS[current]) return packageImage || LEGACY_IMAGE_URLS[current];

  if (/^https?:\/\//i.test(current) || current.startsWith('data:image/')) {
    return current;
  }

  const normalized = current.startsWith('/src/assets/images/')
    ? `/images/${current.split('/').pop()}`
    : current;
  const fileName = normalized.startsWith('/images/')
    ? normalized.split('/').pop() ?? ''
    : '';

  if (AVAILABLE_LOCAL_IMAGES.has(fileName)) {
    const isKnownLegacy = LEGACY_IMAGE_PREFIXES.some((prefix) => current.startsWith(prefix));
    return packageImage && isKnownLegacy ? packageImage : normalized;
  }

  // A stale/unknown local path must never produce a broken Vercel image URL.
  return packageImage || HERO_FALLBACK;
}

export function formatDurationLabel(durationHours: number): string {
  const formatted = Number.isInteger(durationHours)
    ? String(durationHours)
    : String(durationHours).replace('.', ',');
  return `${formatted} Jam`;
}

/**
 * Formats package titles for presentation without mutating backend records or IDs.
 * Known catalog packages receive descriptive experience-location-duration titles strictly
 * grounded in their actual itinerary, while custom guide-created packages keep their exact title.
 */
export function formatPackageDisplayTitle(
  pkg: Pick<TourPackage, 'id' | 'title' | 'location' | 'durationHours'>
): string {
  const mapped = SPECIFIC_PACKAGE_TITLES[pkg.id];
  if (mapped) return mapped;
  const trimmed = pkg.title.trim();
  if (!trimmed) return `${pkg.location} (${formatDurationLabel(pkg.durationHours)})`;
  return trimmed;
}

export const REGIONAL_DESTINATIONS: {
  location: TourPackage['location'];
  subtitle: string;
  description: string;
  imageUrl: string;
  landmark: string;
}[] = [
  {
    location: 'Samosir',
    subtitle: 'Jantung Pulau & Lembah Harian',
    description:
      'Danau Sidihoni di atas danau, desa tenun Lumban Suhi-suhi, Air Terjun Efrata, hingga sabana Bukit Holbung.',
    imageUrl: '/images/hero_lake_toba_1795261278571.jpg',
    landmark: 'Danau Sidihoni & Bukit Holbung',
  },
  {
    location: 'Tomok',
    subtitle: 'Warisan Leluhur & Desa Budaya',
    description:
      'Kompleks Makam Raja Sidabutar, pertunjukan Sigale-gale, dan Batu Persidangan kuno di Huta Siallagan.',
    imageUrl: '/images/pkg_samosir_culture_1795261278359.jpg',
    landmark: 'Huta Siallagan & Desa Tomok',
  },
  {
    location: 'Tuktuk',
    subtitle: 'Semenanjung Tenang & Cahaya Senja',
    description:
      'Dermaga kayu tradisional, teluk tenang tepi kaldera, dan sudut fotografi golden hour menghadap danau.',
    imageUrl: '/images/hero_lake_toba_1795261278571.jpg',
    landmark: 'Tepian Semenanjung Tuktuk Siadong',
  },
  {
    location: 'Parapat',
    subtitle: 'Gerbang Timur & Sejarah Tepian Danau',
    description:
      'Pesanggrahan Bung Karno, Pantai Bebas Parapat, serta akses penyeberangan Pelabuhan Tiga Raja.',
    imageUrl: '/images/hero_lake_toba_1795261278571.jpg',
    landmark: 'Pelabuhan Tiga Raja & Teluk Parapat',
  },
  {
    location: 'Balige',
    subtitle: 'Pusat Wastra Ulos & Budaya Toba',
    description:
      'Museum TB Silalahi Center, Pasar Balerong yang ikonik, perajin tenun Ulos, dan Pantai Lumban Bulbul.',
    imageUrl: '/images/pkg_balige_heritage_1795261279784.jpg',
    landmark: 'Museum TB Silalahi Center & Ulos Balige',
  },
  {
    location: 'Tele & Sipinsur',
    subtitle: 'Dataran Tinggi & Panorama Kaldera',
    description:
      'Menara Pandang Tele, jalur hutan pinus berkabut, dan gardu pandang Geosite Sipinsur dari ketinggian.',
    imageUrl: '/images/pkg_tele_sipinsur_1795261278682.jpg',
    landmark: 'Menara Pandang Tele & Geosite Sipinsur',
  },
];
