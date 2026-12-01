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
  'pkg-jelajah-samosir': '/images/real-tomok-culture.jpg',
  'pkg-sunset-tuktuk': '/images/real-tuktuk-sunset.jpg',
  'pkg-keliling-samosir': '/images/real-samosir-sidihoni.jpg',
  'pkg-parapat-tour': '/images/real-parapat-lake.jpg',
  'pkg-balige-heritage': '/images/real-balige-heritage.jpg',
  'pkg-ulos-kuliner': '/images/real-ulos-kuliner.jpg',
  'pkg-trekking-tele': '/images/real-tele-morning.jpg',
  'pkg-efrata-holbung': '/images/real-efrata-holbung.jpg',
  'pkg-tuktuk-cycling': '/images/real-tuktuk-sunset.jpg',
  'pkg-simanindo-tomok': '/images/real-tomok-culture.jpg',
  'pkg-batu-gantung': '/images/real-parapat-lake.jpg',
  'pkg-balige-kuliner': '/images/real-ulos-kuliner.jpg',
  'pkg-bakara-sipinsur': '/images/real-tele-morning.jpg',
  'pkg-pusuk-buhit': '/images/real-efrata-holbung.jpg',
};

const LEGACY_IMAGE_PREFIXES = [
  '/images/hero_lake_toba_',
  '/images/pkg_samosir_culture_',
  '/images/pkg_tele_sipinsur_',
  '/images/pkg_efrata_waterfall_',
  '/images/pkg_balige_heritage_',
];

export function resolvePackageImageUrl(
  pkg: Pick<TourPackage, 'id' | 'imageUrl'>
): string {
  const realImage = PACKAGE_REAL_IMAGES[pkg.id];
  const current = (pkg.imageUrl || '').trim();
  const isLegacyOrEmpty =
    !current || LEGACY_IMAGE_PREFIXES.some((prefix) => current.startsWith(prefix));
  if (realImage && isLegacyOrEmpty) {
    return realImage;
  }
  return current || realImage || '/images/real-hero-toba.jpg';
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
    imageUrl: '/images/real-samosir-sidihoni.jpg',
    landmark: 'Danau Sidihoni & Bukit Holbung',
  },
  {
    location: 'Tomok',
    subtitle: 'Warisan Leluhur & Desa Budaya',
    description:
      'Kompleks Makam Raja Sidabutar, pertunjukan Sigale-gale, dan Batu Persidangan kuno di Huta Siallagan.',
    imageUrl: '/images/real-tomok-culture.jpg',
    landmark: 'Huta Siallagan & Desa Tomok',
  },
  {
    location: 'Tuktuk',
    subtitle: 'Semenanjung Tenang & Cahaya Senja',
    description:
      'Dermaga kayu tradisional, teluk tenang tepi kaldera, dan sudut fotografi golden hour menghadap danau.',
    imageUrl: '/images/real-tuktuk-sunset.jpg',
    landmark: 'Tepian Semenanjung Tuktuk Siadong',
  },
  {
    location: 'Parapat',
    subtitle: 'Gerbang Timur & Sejarah Tepian Danau',
    description:
      'Pesanggrahan Bung Karno, Pantai Bebas Parapat, serta akses penyeberangan Pelabuhan Tiga Raja.',
    imageUrl: '/images/real-parapat-lake.jpg',
    landmark: 'Pelabuhan Tiga Raja & Teluk Parapat',
  },
  {
    location: 'Balige',
    subtitle: 'Pusat Wastra Ulos & Budaya Toba',
    description:
      'Museum TB Silalahi Center, Pasar Balerong yang ikonik, perajin tenun Ulos, dan Pantai Lumban Bulbul.',
    imageUrl: '/images/real-balige-heritage.jpg',
    landmark: 'Museum TB Silalahi Center & Ulos Balige',
  },
  {
    location: 'Tele & Sipinsur',
    subtitle: 'Dataran Tinggi & Panorama Kaldera',
    description:
      'Menara Pandang Tele, jalur hutan pinus berkabut, dan gardu pandang Geosite Sipinsur dari ketinggian.',
    imageUrl: '/images/real-tele-morning.jpg',
    landmark: 'Menara Pandang Tele & Geosite Sipinsur',
  },
];
