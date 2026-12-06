/**
 * Real Lake Toba / Batak-region photographs sourced from Wikimedia Commons.
 * Files are displayed directly from Commons; no AI-generated images are used.
 * Attribution and licence details are rendered at /photo-credits.html.
 */
export type PhotoSource = {
  filename: string;
  author: string;
  pageUrl: string;
  license: string;
  licenseUrl: string;
  subject: string;
};

const CC_BY_4 = 'https://creativecommons.org/licenses/by/4.0/';
const CC_BY_SA_4 = 'https://creativecommons.org/licenses/by-sa/4.0/';
const CC_BY_SA_3 = 'https://creativecommons.org/licenses/by-sa/3.0/';
const PUBLIC_DOMAIN = 'https://commons.wikimedia.org/wiki/Commons:Licensing#Public_domain';

export const PHOTO_SOURCES = {
  // One distinct photograph for each curated catalogue package.
  packageTomokCulture: {
    filename: 'Makam Raja Sidabutar.jpg',
    author: 'Really Rin',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Makam_Raja_Sidabutar.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Kompleks Makam Raja Sidabutar, Tomok, Samosir',
  },
  packageTuktukSunset: {
    filename: 'Sunset on lake toba.jpg',
    author: 'Nocomentapapun',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Sunset_on_lake_toba.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Suasana matahari terbenam di Danau Toba',
  },
  packageSamosirFullDay: {
    filename: 'Danau Sidihoni.jpg',
    author: 'IHLubis',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Danau_Sidihoni.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Danau Sidihoni, Kecamatan Ronggur Nihuta, Samosir',
  },
  packageParapat: {
    filename: 'Pemandangan Parapat Toba.jpg',
    author: 'Lim Natee',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Pemandangan_Parapat_Toba.jpg',
    license: 'CC BY 4.0',
    licenseUrl: CC_BY_4,
    subject: 'Pemandangan Parapat dan Danau Toba',
  },
  packageBaligeHeritage: {
    filename: 'Front view of T.B. Silalahi Building, Batak Cultural Center.jpg',
    author: 'Sam Hidayat',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Front_view_of_T.B._Silalahi_Building,_Batak_Cultural_Center.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Gedung T.B. Silalahi, Batak Cultural Center, Balige',
  },
  packageUlosWeaving: {
    filename: 'Weaving ulos cloth.jpg',
    author: 'Nocomentapapun',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Weaving_ulos_cloth.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Penenun Ulos Batak dengan alat tenun tradisional',
  },
  packageTeleSipinsur: {
    filename: 'Lake Toba View from Sipinsur.jpg',
    author: 'Woyphen',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Lake_Toba_View_from_Sipinsur.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Pemandangan Danau Toba dari Geosite Sipinsur',
  },
  packageEfrata: {
    filename: 'Air Terjun Efrata tampak dari paling bawah.jpg',
    author: 'IHLubis',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Air_Terjun_Efrata_tampak_dari_paling_bawah.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Air Terjun Efrata, Desa Sosor Dolok, Samosir',
  },
  packageTuktukCycling: {
    filename: 'Pemandangan tepi danau toba.jpg',
    author: 'Henri Pakpahan',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Pemandangan_tepi_danau_toba.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Tepi Danau Toba di Tuktuk, Samosir, pada pagi hari',
  },
  packageSimanindo: {
    filename: 'Rumah Bolon Batak Toba di Museum Huta Bolon Simanindo.jpg',
    author: 'Lim Natee',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Rumah_Bolon_Batak_Toba_di_Museum_Huta_Bolon_Simanindo.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Rumah Bolon di Museum Huta Bolon Simanindo',
  },
  packageBatuGantung: {
    filename: 'Bukit Senyum Motung.jpg',
    author: 'Sophia Guevara',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bukit_Senyum_Motung.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Area bukit dan panorama Danau Toba di Bukit Senyum Motung',
  },
  packageBaligeKuliner: {
    filename: 'Arsik Ikan Mas 1.jpg',
    author: 'Gunawan Kartapranata',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Arsik_Ikan_Mas_1.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Arsik ikan mas, hidangan khas Batak Sumatera Utara',
  },
  packageBakara: {
    filename: 'Bakkara Village, North Sumatra, Indonesia.jpg',
    author: 'EmicoS',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bakkara_Village,_North_Sumatra,_Indonesia.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Lembah dan permukiman Bakkara di tepi Danau Toba',
  },
  packagePusukBuhit: {
    filename: 'Pusuk Buhit.jpg',
    author: 'Johnnysiahaan',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Pusuk_Buhit.jpg',
    license: 'Public domain (dedikasi pencipta)',
    licenseUrl: PUBLIC_DOMAIN,
    subject: 'Gunung Pusuk Buhit di kawasan Kaldera Toba',
  },

  // Region cards use separate photographs; they do not repeat catalogue images.
  regionSamosir: {
    filename: 'Pulau samosir.jpg',
    author: 'Miranda Samosir',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Pulau_samosir.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Bentang Pulau Samosir di tengah Danau Toba',
  },
  regionTomok: {
    filename: 'Area dalam Makam Raja Sidabutar 1.jpg',
    author: 'Really Rin',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Area_dalam_Makam_Raja_Sidabutar_1.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Area di dalam kompleks Makam Raja Sidabutar, Tomok',
  },
  regionTuktuk: {
    filename: 'Lake Toba; View of Tuktuk from Lake Toba 03.JPG',
    author: 'Christian Advs Sltg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Lake_Toba;_View_of_Tuktuk_from_Lake_Toba_03.JPG',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC_BY_SA_3,
    subject: 'Tuktuk Siadong dilihat dari permukaan Danau Toba',
  },
  regionParapat: {
    filename: 'Panorama of Parapat seen from Lake Toba 01.JPG',
    author: 'Christian Advs Sltg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Panorama_of_Parapat_seen_from_Lake_Toba_01.JPG',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC_BY_SA_3,
    subject: 'Panorama Kota Parapat dilihat dari Danau Toba',
  },
  regionBalige: {
    filename: 'Welcome gate to Lumban Bulbul, Balige, Toba (01).jpg',
    author: 'Christian Advs Sltg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Welcome_gate_to_Lumban_Bulbul,_Balige,_Toba_(01).jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Gerbang kawasan wisata Lumban Bulbul, Balige',
  },
  regionTeleSipinsur: {
    filename: 'Panorama Pagi dari menara pandang Tele.jpg',
    author: 'Afrianto Silalahi',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Panorama_Pagi_dari_menara_pandang_Tele.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Panorama perbukitan berkabut di jalur Tele',
  },

  // Hero gets its own landscape image, not reused in package or region cards.
  heroLakeToba: {
    filename: 'Toba lake.jpg',
    author: 'Jan Kranendonk',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Toba_lake.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA_4,
    subject: 'Pemandangan Danau Toba dari Sumatera Utara',
  },
} as const satisfies Record<string, PhotoSource>;

export type PhotoSourceKey = keyof typeof PHOTO_SOURCES;

export function commonsFileUrl(filename: string, width = 1280): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=${width}`;
}

export const PHOTO_URLS = Object.fromEntries(
  Object.entries(PHOTO_SOURCES).map(([key, source]) => [key, commonsFileUrl(source.filename)])
) as Record<PhotoSourceKey, string>;
