import type { TourPackage } from '../types';
import { PHOTO_URLS } from '../data/photoSources';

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

/** One distinct, real Wikimedia Commons photograph per curated package ID. */
export const PACKAGE_REAL_IMAGES: Record<string, string> = {
  'pkg-jelajah-samosir': PHOTO_URLS.packageTomokCulture,
  'pkg-sunset-tuktuk': PHOTO_URLS.packageTuktukSunset,
  'pkg-keliling-samosir': PHOTO_URLS.packageSamosirFullDay,
  'pkg-parapat-tour': PHOTO_URLS.packageParapat,
  'pkg-balige-heritage': PHOTO_URLS.packageBaligeHeritage,
  'pkg-ulos-kuliner': PHOTO_URLS.packageUlosWeaving,
  'pkg-trekking-tele': PHOTO_URLS.packageTeleSipinsur,
  'pkg-efrata-holbung': PHOTO_URLS.packageEfrata,
  'pkg-tuktuk-cycling': PHOTO_URLS.packageTuktukCycling,
  'pkg-simanindo-tomok': PHOTO_URLS.packageSimanindo,
  'pkg-batu-gantung': PHOTO_URLS.packageBatuGantung,
  'pkg-balige-kuliner': PHOTO_URLS.packageBaligeKuliner,
  'pkg-bakara-sipinsur': PHOTO_URLS.packageBakara,
  'pkg-pusuk-buhit': PHOTO_URLS.packagePusukBuhit,
};

export function resolvePackageImageUrl(
  pkg: Pick<TourPackage, 'id' | 'imageUrl'>
): string {
  // Known catalogue IDs must use the reviewed photo even if Supabase still stores
  // an old /images/real-*.jpg URL. Custom Guide-created package IDs retain their own URL.
  const reviewedImage = PACKAGE_REAL_IMAGES[pkg.id];
  if (reviewedImage) return reviewedImage;
  const current = (pkg.imageUrl || '').trim();
  return current || PHOTO_URLS.heroLakeToba;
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
    imageUrl: PHOTO_URLS.regionSamosir,
    landmark: 'Danau Sidihoni & Bukit Holbung',
  },
  {
    location: 'Tomok',
    subtitle: 'Warisan Leluhur & Desa Budaya',
    description:
      'Kompleks Makam Raja Sidabutar, pertunjukan Sigale-gale, dan Batu Persidangan kuno di Huta Siallagan.',
    imageUrl: PHOTO_URLS.regionTomok,
    landmark: 'Huta Siallagan & Desa Tomok',
  },
  {
    location: 'Tuktuk',
    subtitle: 'Semenanjung Tenang & Cahaya Senja',
    description:
      'Dermaga kayu tradisional, teluk tenang tepi kaldera, dan sudut fotografi golden hour menghadap danau.',
    imageUrl: PHOTO_URLS.regionTuktuk,
    landmark: 'Tepian Semenanjung Tuktuk Siadong',
  },
  {
    location: 'Parapat',
    subtitle: 'Gerbang Timur & Sejarah Tepian Danau',
    description:
      'Pesanggrahan Bung Karno, Pantai Bebas Parapat, serta akses penyeberangan Pelabuhan Tiga Raja.',
    imageUrl: PHOTO_URLS.regionParapat,
    landmark: 'Pelabuhan Tiga Raja & Teluk Parapat',
  },
  {
    location: 'Balige',
    subtitle: 'Pusat Wastra Ulos & Budaya Toba',
    description:
      'Museum TB Silalahi Center, Pasar Balerong yang ikonik, perajin tenun Ulos, dan Pantai Lumban Bulbul.',
    imageUrl: PHOTO_URLS.regionBalige,
    landmark: 'Museum TB Silalahi Center & Ulos Balige',
  },
  {
    location: 'Tele & Sipinsur',
    subtitle: 'Dataran Tinggi & Panorama Kaldera',
    description:
      'Menara Pandang Tele, jalur hutan pinus berkabut, dan gardu pandang Geosite Sipinsur dari ketinggian.',
    imageUrl: PHOTO_URLS.regionTeleSipinsur,
    landmark: 'Menara Pandang Tele & Geosite Sipinsur',
  },
];
