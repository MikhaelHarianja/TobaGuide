import type {
  AppState,
  Booking,
  GuideProfile,
  PaymentMethod,
  Review,
  TourPackage,
  UserAccount,
} from '../types';
import {
  acceptBooking as applyAcceptBooking,
  cancelBooking as applyCancelBooking,
  completeTrip as applyCompleteTrip,
  createBooking as applyCreateBooking,
  recalculateGuideRating,
  rejectBooking as applyRejectBooking,
  requestPaymentRevision as applyRequestPaymentRevision,
  submitPaymentProof as applySubmitPaymentProof,
  verifyPaymentLunas as applyVerifyPaymentLunas,
} from '../utils/bookingLogic';
import {
  ADDITIONAL_GUIDE_USERS,
  ADDITIONAL_GUIDES,
  ADDITIONAL_PACKAGES,
  ADDITIONAL_REVIEWS,
  mergeMissingById,
} from '../data/additionalGuides';

const STORAGE_KEY = 'tobaguide_demo_state_v1';
const SESSION_KEY = 'tobaguide_demo_session_v1';

const DEMO_PASSWORD = 'demo1234';

const INITIAL_USERS: UserAccount[] = [
  {
    id: 'user-admin',
    name: 'Admin TobaGuide',
    email: 'admin@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'admin',
    phone: '081260666804',
    city: 'Balige',
    createdAt: '2025-04-01T08:00:00.000Z',
  },
  {
    id: 'user-sari',
    name: 'Sari Lestari',
    email: 'sari@wisatawan.id',
    password: DEMO_PASSWORD,
    role: 'wisatawan',
    phone: '081234567890',
    city: 'Medan',
    createdAt: '2025-10-12T08:00:00.000Z',
  },
  {
    id: 'user-budi',
    name: 'Budi Santoso',
    email: 'budi@wisatawan.id',
    password: DEMO_PASSWORD,
    role: 'wisatawan',
    phone: '081345678901',
    city: 'Jakarta',
    createdAt: '2025-11-01T08:00:00.000Z',
  },
  {
    id: 'user-lamhot',
    name: 'Lamhot Sihombing',
    email: 'lamhot@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '081264501122',
    city: 'Samosir',
    guideId: 'guide-lamhot',
    createdAt: '2025-04-12T08:00:00.000Z',
  },
  {
    id: 'user-ramos',
    name: 'Ramos Simbolon',
    email: 'ramos@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '081370224488',
    city: 'Samosir',
    guideId: 'guide-ramos',
    createdAt: '2025-05-03T08:00:00.000Z',
  },
  {
    id: 'user-marlina',
    name: 'Marlina Simanjuntak',
    email: 'marlina@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '082166778899',
    city: 'Parapat',
    guideId: 'guide-marlina',
    createdAt: '2025-06-18T08:00:00.000Z',
  },
  {
    id: 'user-grace',
    name: 'Grace Pasaribu',
    email: 'grace@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '085277889900',
    city: 'Balige',
    guideId: 'guide-grace',
    createdAt: '2025-07-02T08:00:00.000Z',
  },
  {
    id: 'user-bonar',
    name: 'Bonar Siregar',
    email: 'bonar@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '081288990011',
    city: 'Tele & Sipinsur',
    guideId: 'guide-bonar',
    createdAt: '2025-08-14T08:00:00.000Z',
  },
  {
    id: 'user-natalia',
    name: 'Natalia Manurung',
    email: 'natalia@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '081399001122',
    city: 'Samosir',
    guideId: 'guide-natalia',
    createdAt: '2025-09-20T08:00:00.000Z',
  },
  {
    id: 'user-togar',
    name: 'Togar Hutabarat',
    email: 'togar@tobaguide.id',
    password: DEMO_PASSWORD,
    role: 'guide',
    phone: '082245678901',
    city: 'Tuktuk',
    guideId: 'guide-togar',
    createdAt: '2026-11-18T08:00:00.000Z',
  },
  ...ADDITIONAL_GUIDE_USERS,
];

const INITIAL_GUIDES: GuideProfile[] = [
  {
    id: 'guide-lamhot',
    userId: 'user-lamhot',
    isDemo: true,
    isBookable: true,
    name: 'Lamhot Sihombing',
    email: 'lamhot@tobaguide.id',
    phone: '081264501122',
    location: 'Samosir',
    areaLabel: 'Samosir & Tomok',
    bio: 'Putra asli Tomok dengan 7 tahun pengalaman memandu wisatawan domestik dan mancanegara menyusuri situs sejarah Raja Sidabutar, Batu Persidangan Ambarita, dan sudut fotografi senja di Semenanjung Tuktuk.',
    certification: 'Sertifikat Pemandu Wisata HPI Sumut #HPI-1208',
    experienceYears: 7,
    specialties: ['Budaya Batak', 'Fotografi'],
    languages: ['Indonesia', 'Inggris', 'Batak'],
    rating: 4.9,
    reviewCount: 2,
    completedTrips: 68,
    verificationStatus: 'Terverifikasi',
    documentName: 'sertifikat_hpi_lamhot.pdf',
    unavailableDates: ['2026-12-10', '2026-12-18'],
    joinedAt: '2025-04-12',
  },
  {
    id: 'guide-ramos',
    userId: 'user-ramos',
    isDemo: true,
    isBookable: true,
    name: 'Ramos Simbolon',
    email: 'ramos@tobaguide.id',
    phone: '081370224488',
    location: 'Samosir',
    areaLabel: 'Samosir',
    bio: 'Spesialis tur keliling Pulau Samosir seharian penuh. Menguasai rute darat dan dermaga lokal, rekomendasi kuliner autentik Toba, serta spot panorama tersembunyi di sekitar Danau Sidihoni.',
    certification: 'Lisensi Pemandu Geopark Kaldera Toba #GKT-0419',
    experienceYears: 6,
    specialties: ['Wisata Alam', 'Budaya Batak', 'Kuliner Lokal'],
    languages: ['Indonesia', 'Inggris', 'Batak'],
    rating: 4.9,
    reviewCount: 1,
    completedTrips: 54,
    verificationStatus: 'Terverifikasi',
    documentName: 'lisensi_geopark_ramos.pdf',
    unavailableDates: ['2026-12-14'],
    joinedAt: '2025-05-03',
  },
  {
    id: 'guide-marlina',
    userId: 'user-marlina',
    isDemo: true,
    isBookable: true,
    name: 'Marlina Simanjuntak',
    email: 'marlina@tobaguide.id',
    phone: '082166778899',
    location: 'Parapat',
    areaLabel: 'Parapat',
    bio: 'Pemandu ramah berbasis di Parapat yang fokus pada tur keluarga, sejarah pengasingan Bung Karno di Pesanggrahan Parapat, serta perjalanan kapal wisata menuju Batu Gantung.',
    certification: 'Sertifikat Kompetensi BNSP Tour Guide #BNSP-8832',
    experienceYears: 5,
    specialties: ['Wisata Alam', 'Budaya Batak'],
    languages: ['Indonesia', 'Inggris'],
    rating: 4.8,
    reviewCount: 1,
    completedTrips: 41,
    verificationStatus: 'Terverifikasi',
    documentName: 'bnsp_marlina.pdf',
    unavailableDates: ['2026-12-12'],
    joinedAt: '2025-06-18',
  },
  {
    id: 'guide-grace',
    userId: 'user-grace',
    isDemo: true,
    isBookable: true,
    name: 'Grace Pasaribu',
    email: 'grace@tobaguide.id',
    phone: '085277889900',
    location: 'Balige',
    areaLabel: 'Balige',
    bio: 'Pecinta wastra Batak dan kuliner Toba. Mengajak wisatawan bertemu penenun Ulos tradisional di Balige, mengeksplorasi arsitektur Pasar Balerong, dan mengabadikan momen terbaik di Museum TB Silalahi Center.',
    certification: 'Pemandu Budaya & Heritage Toba Selatan #TB-0911',
    experienceYears: 5,
    specialties: ['Budaya Batak', 'Kuliner Lokal', 'Fotografi'],
    languages: ['Indonesia', 'Inggris', 'Batak'],
    rating: 4.9,
    reviewCount: 1,
    completedTrips: 49,
    verificationStatus: 'Terverifikasi',
    documentName: 'sertifikat_budaya_grace.pdf',
    unavailableDates: ['2026-12-16'],
    joinedAt: '2025-07-02',
  },
  {
    id: 'guide-bonar',
    userId: 'user-bonar',
    isDemo: true,
    isBookable: true,
    name: 'Bonar Siregar',
    email: 'bonar@tobaguide.id',
    phone: '081288990011',
    location: 'Tele & Sipinsur',
    areaLabel: 'Tele & Sipinsur',
    bio: 'Pemandu petualangan alam dan trekking dataran tinggi Tele hingga Geosite Sipinsur. Terlatih dalam keselamatan jalur pegunungan dan membaca cuaca kaldera untuk pendakian santai maupun sunrise trek.',
    certification: 'Sertifikat Pemandu Gunung & Alam Terbuka APGI #APGI-334',
    experienceYears: 8,
    specialties: ['Trekking', 'Wisata Alam'],
    languages: ['Indonesia', 'Batak'],
    rating: 4.8,
    reviewCount: 1,
    completedTrips: 63,
    verificationStatus: 'Terverifikasi',
    documentName: 'apgi_bonar.pdf',
    unavailableDates: ['2026-12-20'],
    joinedAt: '2025-08-14',
  },
  {
    id: 'guide-natalia',
    userId: 'user-natalia',
    isDemo: true,
    isBookable: true,
    name: 'Natalia Manurung',
    email: 'natalia@tobaguide.id',
    phone: '081399001122',
    location: 'Samosir',
    areaLabel: 'Samosir · Harian Boho',
    bio: 'Pemandu wisata alam di sisi barat Samosir. Mengantar Anda menikmati kesegaran Air Terjun Efrata dan menyusuri sabana hijau Bukit Holbung untuk pemandangan kaldera 360 derajat.',
    certification: 'Sertifikat Eko-Wisata Geopark Toba #EKO-512',
    experienceYears: 4,
    specialties: ['Wisata Alam', 'Trekking', 'Fotografi'],
    languages: ['Indonesia', 'Inggris'],
    rating: 4.7,
    reviewCount: 1,
    completedTrips: 34,
    verificationStatus: 'Terverifikasi',
    documentName: 'ekowisata_natalia.pdf',
    unavailableDates: ['2026-12-22'],
    joinedAt: '2025-09-20',
  },
  {
    id: 'guide-togar',
    userId: 'user-togar',
    isDemo: true,
    isBookable: false,
    name: 'Togar Hutabarat',
    email: 'togar@tobaguide.id',
    phone: '082245678901',
    location: 'Tuktuk',
    areaLabel: 'Tuktuk & Ambarita',
    bio: 'Penggiat sepeda santai dan wisata kuliner kopi lokal di Semenanjung Tuktuk. Menguasai cerita rakyat Samosir dan jalur bersepeda tepi danau.',
    certification: 'Anggota Komunitas Sadar Wisata (Pokdarwis) Tuktuk',
    experienceYears: 3,
    specialties: ['Kuliner Lokal', 'Wisata Alam'],
    languages: ['Indonesia', 'Batak'],
    rating: 4.8,
    reviewCount: 0,
    completedTrips: 0,
    verificationStatus: 'Menunggu Verifikasi',
    documentName: 'ktp_dan_sk_pokdarwis_togar.pdf',
    unavailableDates: [],
    joinedAt: '2026-11-18',
  },
  ...ADDITIONAL_GUIDES,
];

const INITIAL_PACKAGES: TourPackage[] = [
  {
    id: 'pkg-jelajah-samosir',
    guideId: 'guide-lamhot',
    title: 'Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita (4 Jam)',
    location: 'Tomok',
    category: 'Budaya Batak',
    price: 350000,
    durationHours: 4,
    distanceKm: 18,
    maxParticipants: 4,
    meetingPoint: 'Pelabuhan Tomok',
    meetingPointDetail: 'Gerbang utama Pelabuhan Penyeberangan Tomok, dekat patung Sigale-gale.',
    startTime: '08:30 WIB',
    shortDescription:
      'Telusuri warisan leluhur Batak Toba di Desa Tomok, Makam Raja Sidabutar, hingga Batu Persidangan Huta Siallagan dengan narasi sejarah mendalam.',
    itinerary: [
      '08:30 — Penyambutan di Pelabuhan Tomok & pengenalan budaya Batak',
      '09:00 — Eksplorasi Makam Raja Sidabutar dan Rumah Bolon berukir Gorga',
      '10:15 — Pertunjukan tarian tradisional Sigale-gale',
      '11:15 — Kunjungan ke Batu Persidangan Kuno Huta Siallagan Ambarita',
      '12:30 — Tur selesai kembali di titik awal / rekomendasi makan siang tepi danau',
    ],
    includes: [
      'Jasa pemandu lokal bersertifikat (4 jam)',
      'Pendampingan narasi sejarah & budaya Batak',
      'Dokumentasi foto menggunakan kamera peserta',
      'Air mineral 600ml per peserta',
    ],
    excludes: [
      'Tiket masuk objek wisata (estimasi Rp 15.000/orang)',
      'Transportasi pribadi / sewa motor',
      'Makan siang dan pengeluaran pribadi',
    ],
    imageUrl: '/images/pkg_samosir_culture_1795261278359.jpg',
    isFeatured: true,
  },
  {
    id: 'pkg-sunset-tuktuk',
    guideId: 'guide-lamhot',
    title: 'Sunset Photography Tepi Danau — Semenanjung Tuktuk (3 Jam)',
    location: 'Tuktuk',
    category: 'Fotografi',
    price: 300000,
    durationHours: 3,
    distanceKm: 10,
    maxParticipants: 3,
    meetingPoint: 'Dermaga Tuktuk',
    meetingPointDetail: 'Area tunggu Dermaga Umum Tuktuk Siadong depan kafe tepi danau.',
    startTime: '15:30 WIB',
    shortDescription:
      'Berburu cahaya senja keemasan Danau Toba di sudut-sudut terbaik Semenanjung Tuktuk dengan arahan komposisi foto dari pemandu lokal.',
    itinerary: [
      '15:30 — Kumpul di Dermaga Tuktuk & briefing rute spot foto',
      '16:00 — Jalan santai menyusuri teluk tenang & dermaga kayu tradisional',
      '17:15 — Spot golden hour di tanjung barat Tuktuk menghadap kaldera',
      '18:30 — Sesi selesai dengan rekomendasi kedai kopi lokal',
    ],
    includes: [
      'Pemandu fotografer lokal (3 jam)',
      'Panduan pose & sudut terbaik golden hour',
      'Kopi atau teh hangat di akhir sesi',
    ],
    excludes: ['Kamera pribadi / perlengkapan tripod', 'Transportasi menuju Dermaga Tuktuk'],
    imageUrl: '/images/hero_lake_toba_1795261278571.jpg',
    isFeatured: false,
  },
  {
    id: 'pkg-keliling-samosir',
    guideId: 'guide-ramos',
    title: 'Keliling Pulau Samosir Full Day — Sidihoni, Lumban Suhi & Tano Ponggol (7 Jam)',
    location: 'Samosir',
    category: 'Wisata Alam',
    price: 550000,
    durationHours: 7,
    distanceKm: 45,
    maxParticipants: 5,
    meetingPoint: 'Pangururan Waterfront',
    meetingPointDetail: 'Area plaza utama Waterfront Pangururan dekat Jembatan Tano Ponggol.',
    startTime: '08:00 WIB',
    shortDescription:
      'Rute lengkap seharian menjelajahi jantung Pulau Samosir: Jembatan Tano Ponggol, Danau Sidihoni, sumber air panas, hingga desa tenun tradisional.',
    itinerary: [
      '08:00 — Bertemu di Pangururan Waterfront',
      '09:00 — Menyusuri Danau Sidihoni (danau di atas danau)',
      '11:00 — Kunjungan desa tenun Ulos Lumban Suhi-suhi',
      '12:30 — Istirahat makan siang kuliner khas Danau Toba',
      '14:00 — Relaksasi pemandangan kaldera & Jembatan Tano Ponggol',
      '15:00 — Tur selesai di Pangururan',
    ],
    includes: [
      'Pemandu lokal penuh waktu (7 jam)',
      'Perencanaan rute efisien & pendampingan penuh',
      'Air mineral & snack tradisional Batak',
    ],
    excludes: ['Sewa kendaraan (mobil/motor)', 'Makan siang & tiket masuk wisata'],
    imageUrl: '/images/pkg_tele_sipinsur_1795261278682.jpg',
    isFeatured: true,
  },
  {
    id: 'pkg-parapat-tour',
    guideId: 'guide-marlina',
    title: 'Pesona Kota & Tepian Danau — Parapat & Pesanggrahan Bung Karno (4 Jam)',
    location: 'Parapat',
    category: 'Wisata Alam',
    price: 400000,
    durationHours: 4,
    distanceKm: 15,
    maxParticipants: 4,
    meetingPoint: 'Pelabuhan Tiga Raja Parapat',
    meetingPointDetail: 'Loket informasi wisata gerbang Pelabuhan Tiga Raja Parapat.',
    startTime: '09:00 WIB',
    shortDescription:
      'Menikmati pesona kota wisata Parapat dari sejarah Pesanggrahan Bung Karno hingga panorama tepi danau yang sejuk dan ramah keluarga.',
    itinerary: [
      '09:00 — Titik kumpul di Pelabuhan Tiga Raja Parapat',
      '09:30 — Kunjungan ke Rumah Pengasingan Bung Karno dengan panorama danau',
      '11:00 — Pantai Bebas Parapat & landmark I Love Lake Toba',
      '12:15 — Tur kuliner ringan & oleh-oleh khas Parapat',
      '13:00 — Tur selesai',
    ],
    includes: [
      'Pemandu lokal berlisensi BNSP (4 jam)',
      'Penjelasan sejarah kota Parapat',
      'Air mineral botol',
    ],
    excludes: ['Tiket kapal wisata jika ingin menyeberang', 'Makan siang & belanja oleh-oleh'],
    imageUrl: '/images/hero_lake_toba_1795261278571.jpg',
    isFeatured: true,
  },
  {
    id: 'pkg-balige-heritage',
    guideId: 'guide-grace',
    title: 'Balige Heritage & Tepian Pasir Putih — Museum TB Silalahi & Lumban Bulbul (4 Jam)',
    location: 'Balige',
    category: 'Budaya Batak',
    price: 375000,
    durationHours: 4,
    distanceKm: 12,
    maxParticipants: 4,
    meetingPoint: 'Museum TB Silalahi Center',
    meetingPointDetail: 'Area lobi parkir utama Museum Batak TB Silalahi Center Balige.',
    startTime: '09:00 WIB',
    shortDescription:
      'Mengenal peradaban Batak Toba di Museum TB Silalahi Center, berfoto di tepi Pantai Lumban Bulbul, dan menikmati suasana Balige yang autentik.',
    itinerary: [
      '09:00 — Bertemu di Museum TB Silalahi Center',
      '09:30 — Tur kurasi koleksi sejarah & artefak Batak',
      '11:00 — Menuju Pantai Pasir Putih Lumban Bulbul Balige',
      '12:30 — Sesi foto lanskap danau & perahu tradisional',
      '13:00 — Tur selesai',
    ],
    includes: [
      'Pemandu lokal Balige (4 jam)',
      'Narasi koleksi museum & tradisi masyarakat Toba',
      'Bantuan dokumentasi foto perjalanan',
    ],
    excludes: ['Tiket masuk Museum TB Silalahi Center', 'Transportasi lokal antar titik'],
    imageUrl: '/images/pkg_balige_heritage_1795261279784.jpg',
    isFeatured: true,
  },
  {
    id: 'pkg-ulos-kuliner',
    guideId: 'guide-grace',
    title: 'Wisata Wastra Ulos & Kuliner Pasar Balerong — Balige (3,5 Jam)',
    location: 'Balige',
    category: 'Kuliner Lokal',
    price: 320000,
    durationHours: 3.5,
    distanceKm: 8,
    maxParticipants: 4,
    meetingPoint: 'Pasar Balerong Balige',
    meetingPointDetail: 'Pintu masuk utara Pasar Tradisional Balerong Balige (bangunan atap Batak).',
    startTime: '08:30 WIB',
    shortDescription:
      'Berjalan menyusuri Pasar Balerong Balige yang ikonik, mencicipi jajanan tradisional Ombus-ombus & Sasagun, serta belajar filosofi motif kain Ulos.',
    itinerary: [
      '08:30 — Kumpul di Pasar Balerong Balige',
      '09:00 — Mencicipi kuliner pagi khas Batak (Ombus-ombus, Lappet, Kopi Siborongborong)',
      '10:15 — Bertemu penenun Ulos lokal & demonstrasi alat tenun Gedogan',
      '11:45 — Rekomendasi santap siang tepi danau & selesai',
    ],
    includes: [
      'Pemandu ahli kuliner & wastra lokal (3,5 jam)',
      'Voucher cicip jajanan tradisional pasar',
      'Penerjemah interaksi dengan pengrajin lokal',
    ],
    excludes: ['Pembelian kain Ulos atau suvenir pribadi', 'Makan siang utama'],
    imageUrl: '/images/pkg_balige_heritage_1795261279784.jpg',
    isFeatured: false,
  },
  {
    id: 'pkg-trekking-tele',
    guideId: 'guide-bonar',
    title: 'Trekking Hutan Pinus & Kaldera — Menara Pandang Tele ke Sipinsur (5 Jam)',
    location: 'Tele & Sipinsur',
    category: 'Trekking',
    price: 450000,
    durationHours: 5,
    distanceKm: 20,
    maxParticipants: 6,
    meetingPoint: 'Menara Pandang Tele',
    meetingPointDetail: 'Area pelataran parkir gerbang utama Menara Pandang Tele.',
    startTime: '07:00 WIB',
    shortDescription:
      'Pendakian ringan menyusuri hutan pinus sejuk dari kawasan Tele menuju Geosite Sipinsur dengan panorama megah Pulau Samosir dari ketinggian.',
    itinerary: [
      '07:00 — Briefing keselamatan & pemanasan di Menara Pandang Tele',
      '07:45 — Trekking ringan jalur perbukitan pinus berkabut',
      '09:30 — Menikmati lanskap Kaldera Toba dari gardu pandang Sipinsur',
      '11:00 — Rehat kopi hangat & snack pendakian',
      '12:00 — Kembali ke titik akhir & selesai',
    ],
    includes: [
      'Pemandu trekking bersertifikat APGI (5 jam)',
      'Perlengkapan P3K standar & tracking pole pinjaman',
      'Air mineral dan kopi/teh hangat di Sipinsur',
    ],
    excludes: ['Sepatu trekking pribadi & jaket', 'Tiket masuk kawasan Sipinsur & Tele'],
    imageUrl: '/images/pkg_tele_sipinsur_1795261278682.jpg',
    isFeatured: true,
  },
  {
    id: 'pkg-efrata-holbung',
    guideId: 'guide-natalia',
    title: 'Eksplorasi Air Terjun Efrata & Sabana Bukit Holbung — Samosir (5 Jam)',
    location: 'Samosir',
    category: 'Wisata Alam',
    price: 420000,
    durationHours: 5,
    distanceKm: 25,
    maxParticipants: 5,
    meetingPoint: 'Simpang Efrata Harian Boho',
    meetingPointDetail: 'Pos retribusi simpang jalan menuju Air Terjun Efrata, Kec. Harian.',
    startTime: '08:00 WIB',
    shortDescription:
      'Kombinasi wisata alam menyegarkan: merasakan kabut sejuk Air Terjun Efrata lalu mendaki bukit hijau Teletubbies di Bukit Holbung.',
    itinerary: [
      '08:00 — Bertemu di Simpang Efrata Harian Boho',
      '08:30 — Eksplorasi & sesi foto di Air Terjun Efrata',
      '10:15 — Perjalanan menuju kaki Bukit Holbung',
      '10:45 — Pendakian santai 20 menit menuju puncak Bukit Holbung',
      '12:30 — Turun bukit & tur selesai',
    ],
    includes: [
      'Pemandu eko-wisata lokal (5 jam)',
      'Pendampingan jalur & spot foto terbaik',
      'Air mineral 600ml per orang',
    ],
    excludes: ['Retribusi masuk Bukit Holbung & Air Terjun Efrata', 'Transportasi antar dua lokasi'],
    imageUrl: '/images/pkg_efrata_waterfall_1795261279867.jpg',
    isFeatured: true,
  },
  ...ADDITIONAL_PACKAGES,
];

const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    bookingId: 'bkg-seed-1',
    guideId: 'guide-lamhot',
    packageId: 'pkg-jelajah-samosir',
    packageTitle: 'Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita (4 Jam)',
    touristId: 'user-sari',
    touristName: 'Sari Lestari',
    rating: 5,
    comment: 'Penjelasan sejarah Raja Sidabutar dan Huta Siallagan sangat hidup dan runtut. Pemandu tepat waktu dan sabar membantu foto keluarga.',
    createdAt: '2026-10-14T14:00:00.000Z',
  },
  {
    id: 'rev-2',
    bookingId: 'bkg-seed-2',
    guideId: 'guide-lamhot',
    packageId: 'pkg-sunset-tuktuk',
    packageTitle: 'Sunset Photography Tepi Danau — Semenanjung Tuktuk (3 Jam)',
    touristId: 'user-budi',
    touristName: 'Budi Santoso',
    rating: 5,
    comment: 'Spot golden hour di tanjung Tuktuk luar biasa indah. Arahan komposisi fotonya sangat membantu.',
    createdAt: '2026-10-20T18:30:00.000Z',
  },
  {
    id: 'rev-3',
    bookingId: 'bkg-seed-3',
    guideId: 'guide-ramos',
    packageId: 'pkg-keliling-samosir',
    packageTitle: 'Keliling Pulau Samosir Full Day — Sidihoni, Lumban Suhi & Tano Ponggol (7 Jam)',
    touristId: 'user-budi',
    touristName: 'Budi Santoso',
    rating: 5,
    comment: 'Rute keliling Samosir sangat efisien. Kami diajak ke desa tenun Ulos dan Danau Sidihoni tanpa terburu-buru.',
    createdAt: '2026-10-28T16:00:00.000Z',
  },
  {
    id: 'rev-4',
    bookingId: 'bkg-seed-4',
    guideId: 'guide-marlina',
    packageId: 'pkg-parapat-tour',
    packageTitle: 'Pesona Kota & Tepian Danau — Parapat & Pesanggrahan Bung Karno (4 Jam)',
    touristId: 'user-sari',
    touristName: 'Sari Lestari',
    rating: 5,
    comment: 'Cocok untuk liburan keluarga dengan anak-anak. Kak Marlina sangat ramah dan informatif.',
    createdAt: '2026-11-02T13:30:00.000Z',
  },
  {
    id: 'rev-5',
    bookingId: 'bkg-seed-5',
    guideId: 'guide-grace',
    packageId: 'pkg-balige-heritage',
    packageTitle: 'Balige Heritage & Tepian Pasir Putih — Museum TB Silalahi & Lumban Bulbul (4 Jam)',
    touristId: 'user-sari',
    touristName: 'Sari Lestari',
    rating: 5,
    comment: 'Museum TB Silalahi Center dan Pantai Lumban Bulbul menjadi pengalaman tak terlupakan di Balige.',
    createdAt: '2026-11-05T15:00:00.000Z',
  },
  {
    id: 'rev-6',
    bookingId: 'bkg-seed-6',
    guideId: 'guide-bonar',
    packageId: 'pkg-trekking-tele',
    packageTitle: 'Trekking Hutan Pinus & Kaldera — Menara Pandang Tele ke Sipinsur (5 Jam)',
    touristId: 'user-budi',
    touristName: 'Budi Santoso',
    rating: 5,
    comment: 'Jalur trekking hutan pinusnya aman dan sejuk. Kopi hangat di gardu pandang Sipinsur juara!',
    createdAt: '2026-11-10T12:15:00.000Z',
  },
  {
    id: 'rev-7',
    bookingId: 'bkg-seed-7',
    guideId: 'guide-natalia',
    packageId: 'pkg-efrata-holbung',
    packageTitle: 'Eksplorasi Air Terjun Efrata & Sabana Bukit Holbung — Samosir (5 Jam)',
    touristId: 'user-sari',
    touristName: 'Sari Lestari',
    rating: 5,
    comment: 'Pemandangan Bukit Holbung memukau. Natalia mengarahkan jalur pendakian santai yang aman.',
    createdAt: '2026-11-12T13:00:00.000Z',
  },
  ...ADDITIONAL_REVIEWS,
];

const SAMPLE_PROOF_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220" viewBox="0 0 420 220">
      <rect width="420" height="220" fill="#F6F3EC"/>
      <rect x="16" y="16" width="388" height="188" rx="10" fill="#FFFFFF" stroke="#E2D9C8"/>
      <rect x="16" y="16" width="388" height="44" rx="10" fill="#153B46"/>
      <text x="32" y="43" fill="#FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">BUKTI TRANSFER BANK BCA</text>
      <text x="32" y="86" fill="#202A2C" font-family="sans-serif" font-size="13" font-weight="bold">Pengirim: Budi Santoso</text>
      <text x="32" y="112" fill="#526063" font-family="sans-serif" font-size="12">Penerima: PT TobaGuide Wisata Nusantara</text>
      <text x="32" y="142" fill="#2F7774" font-family="sans-serif" font-size="16" font-weight="bold">Nominal: Rp 380.000</text>
      <text x="32" y="176" fill="#315B48" font-family="monospace" font-size="11">STATUS: BERHASIL TERKIRIM</text>
    </svg>`
  );

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'bkg-demo-1',
    code: '#TG-261205-801',
    touristId: 'user-sari',
    touristName: 'Sari Lestari',
    touristPhone: '081234567890',
    touristEmail: 'sari@wisatawan.id',
    guideId: 'guide-lamhot',
    packageId: 'pkg-jelajah-samosir',
    packageTitle: 'Jejak Budaya Batak — Desa Tomok & Batu Persidangan Ambarita (4 Jam)',
    location: 'Tomok',
    travelDate: '2026-12-15',
    startTime: '08:30 WIB',
    participants: 2,
    notes: 'Tiba di Pelabuhan Tomok pukul 08:15 WIB.',
    packagePrice: 350000,
    serviceFee: 5000,
    totalAmount: 355000,
    status: 'Tiket Aktif · Lunas',
    ticketQrToken: 'TG-QR-TG-261205-801-DEMO',
    paymentProof: {
      method: 'Transfer Bank BCA',
      fileName: 'struk_bca_sari.png',
      fileDataUrl: SAMPLE_PROOF_SVG,
      uploadedAt: '2026-11-28T09:15:00.000Z',
      senderName: 'Sari Lestari',
    },
    createdAt: '2026-11-28T08:00:00.000Z',
    updatedAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'bkg-demo-2',
    code: '#TG-261208-802',
    touristId: 'user-budi',
    touristName: 'Budi Santoso',
    touristPhone: '081345678901',
    touristEmail: 'budi@wisatawan.id',
    guideId: 'guide-grace',
    packageId: 'pkg-balige-heritage',
    packageTitle: 'Balige Heritage & Tepian Pasir Putih — Museum TB Silalahi & Lumban Bulbul (4 Jam)',
    location: 'Balige',
    travelDate: '2026-12-19',
    startTime: '09:00 WIB',
    participants: 3,
    notes: 'Fokus kunjungan ke Museum TB Silalahi dan tenun Ulos.',
    packagePrice: 375000,
    serviceFee: 5000,
    totalAmount: 380000,
    status: 'Menunggu Verifikasi Admin',
    paymentProof: {
      method: 'Transfer Bank BCA',
      fileName: 'bukti_transfer_budi.png',
      fileDataUrl: SAMPLE_PROOF_SVG,
      uploadedAt: '2026-11-30T11:20:00.000Z',
      senderName: 'Budi Santoso',
    },
    createdAt: '2026-11-29T14:00:00.000Z',
    updatedAt: '2026-11-30T11:20:00.000Z',
  },
];

let memoryState: AppState | null = null;
let memorySessionUserId: string | null = null;

function createInitialState(): AppState {
  return {
    users: structuredClone(INITIAL_USERS),
    guides: structuredClone(INITIAL_GUIDES),
    packages: structuredClone(INITIAL_PACKAGES),
    bookings: structuredClone(INITIAL_BOOKINGS),
    reviews: structuredClone(INITIAL_REVIEWS),
  };
}

export function loadDemoState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.guides) && Array.isArray(parsed.packages)) {
        const merged: AppState = {
          users: mergeMissingById(Array.isArray(parsed.users) ? parsed.users : [], INITIAL_USERS),
          guides: mergeMissingById(parsed.guides, INITIAL_GUIDES),
          packages: mergeMissingById(parsed.packages, INITIAL_PACKAGES),
          bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
          reviews: mergeMissingById(Array.isArray(parsed.reviews) ? parsed.reviews : [], INITIAL_REVIEWS),
        };
        const changed =
          merged.users.length !== (parsed.users?.length ?? 0) ||
          merged.guides.length !== parsed.guides.length ||
          merged.packages.length !== parsed.packages.length ||
          merged.reviews.length !== (parsed.reviews?.length ?? 0);
        memoryState = merged;
        if (changed) {
          saveDemoState(merged);
        }
        return merged;
      }
    }
  } catch {
    // Fallback to memoryState
  }
  if (!memoryState) {
    memoryState = createInitialState();
  }
  return memoryState;
}

export function saveDemoState(next: AppState): void {
  memoryState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function loadDemoSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY) ?? memorySessionUserId;
  } catch {
    return memorySessionUserId;
  }
}

export function saveDemoSessionUserId(userId: string | null): void {
  memorySessionUserId = userId;
  try {
    if (userId) {
      window.localStorage.setItem(SESSION_KEY, userId);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file bukti pembayaran.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file bukti pembayaran.'));
    reader.readAsDataURL(file);
  });
}

export function demoLogin(email: string, password: string): { user?: UserAccount; error?: string } {
  const state = loadDemoState();
  const normalized = email.trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) {
    return { error: 'Email atau kata sandi tidak cocok.' };
  }
  const expectedPassword = user.password || DEMO_PASSWORD;
  if (password !== expectedPassword && password !== 'demo123') {
    return { error: 'Email atau kata sandi tidak cocok.' };
  }
  saveDemoSessionUserId(user.id);
  return { user };
}

export function demoRegisterTourist(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): { state: AppState; user?: UserAccount; error?: string } {
  const state = loadDemoState();
  const normalized = input.email.trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
    return { state, error: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' };
  }
  const newUser: UserAccount = {
    id: `user-${Date.now()}`,
    name: input.name.trim(),
    email: normalized,
    password: input.password,
    role: 'wisatawan',
    phone: input.phone.trim(),
    city: 'Indonesia',
    createdAt: new Date().toISOString(),
  };
  const nextState: AppState = { ...state, users: [newUser, ...state.users] };
  saveDemoState(nextState);
  saveDemoSessionUserId(newUser.id);
  return { state: nextState, user: newUser };
}

export function demoRegisterGuide(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  location: GuideProfile['location'];
  bio: string;
  certification: string;
  specialties: GuideProfile['specialties'];
  languages: GuideProfile['languages'];
  documentName: string;
}): { state: AppState; user?: UserAccount; error?: string } {
  const state = loadDemoState();
  const normalized = input.email.trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
    return { state, error: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' };
  }
  const userId = `user-${Date.now()}`;
  const guideId = `guide-${Date.now()}`;
  const nowIso = new Date().toISOString();

  const newGuide: GuideProfile = {
    id: guideId,
    userId,
    name: input.name.trim(),
    email: normalized,
    phone: input.phone.trim(),
    location: input.location,
    areaLabel: input.location,
    bio: input.bio.trim(),
    certification: input.certification.trim(),
    experienceYears: 1,
    specialties: input.specialties,
    languages: input.languages,
    rating: 4.8,
    reviewCount: 0,
    completedTrips: 0,
    verificationStatus: 'Menunggu Verifikasi',
    isDemo: false,
    isBookable: false,
    documentName: input.documentName,
    unavailableDates: [],
    joinedAt: nowIso.slice(0, 10),
  };

  const newUser: UserAccount = {
    id: userId,
    name: input.name.trim(),
    email: normalized,
    password: input.password,
    role: 'guide',
    phone: input.phone.trim(),
    city: input.location,
    guideId,
    createdAt: nowIso,
  };

  const nextState: AppState = {
    ...state,
    users: [newUser, ...state.users],
    guides: [newGuide, ...state.guides],
  };
  saveDemoState(nextState);
  saveDemoSessionUserId(newUser.id);
  return { state: nextState, user: newUser };
}

export function demoCreateBooking(
  user: UserAccount,
  input: {
    packageId: string;
    travelDate: string;
    participants: number;
    touristName: string;
    touristPhone: string;
    notes: string;
  }
): { state: AppState; booking?: Booking; error?: string } {
  const state = loadDemoState();
  const pkg = state.packages.find((p) => p.id === input.packageId);
  if (!pkg) return { state, error: 'Paket wisata tidak ditemukan.' };
  const guide = state.guides.find((g) => g.id === pkg.guideId);
  if (!guide || guide.verificationStatus !== 'Terverifikasi') {
    return { state, error: 'Pemandu untuk paket ini belum terverifikasi.' };
  }
  const booking = applyCreateBooking({
    existingCodes: state.bookings.map((b) => b.code),
    touristId: user.id,
    touristName: input.touristName || user.name,
    touristPhone: input.touristPhone || user.phone,
    touristEmail: user.email,
    guideId: guide.id,
    pkg,
    travelDate: input.travelDate,
    participants: input.participants,
    notes: input.notes,
  });
  const nextState: AppState = { ...state, bookings: [booking, ...state.bookings] };
  saveDemoState(nextState);
  return { state: nextState, booking };
}

export function demoTransitionBooking(
  bookingId: string,
  action:
    | { type: 'accept' }
    | { type: 'reject'; reason: string }
    | { type: 'payment'; method: PaymentMethod; fileName: string; fileDataUrl: string; senderName: string }
    | { type: 'verify' }
    | { type: 'revision'; note: string }
    | { type: 'cancel'; reason: string }
    | { type: 'complete' }
): { state: AppState; error?: string } {
  const state = loadDemoState();
  const existing = state.bookings.find((b) => b.id === bookingId);
  if (!existing) return { state, error: 'Pemesanan tidak ditemukan.' };

  let result;
  switch (action.type) {
    case 'accept':
      result = applyAcceptBooking(existing);
      break;
    case 'reject':
      result = applyRejectBooking(existing, action.reason);
      break;
    case 'payment':
      result = applySubmitPaymentProof(
        existing,
        action.method,
        action.fileName,
        action.fileDataUrl,
        action.senderName
      );
      break;
    case 'verify':
      result = applyVerifyPaymentLunas(existing);
      break;
    case 'revision':
      result = applyRequestPaymentRevision(existing, action.note);
      break;
    case 'cancel':
      result = applyCancelBooking(existing, action.reason);
      break;
    case 'complete':
      result = applyCompleteTrip(existing);
      break;
  }

  if (!result.ok) {
    return { state, error: result.error };
  }

  let nextGuides = state.guides;
  if (action.type === 'complete') {
    nextGuides = state.guides.map((g) =>
      g.id === existing.guideId ? { ...g, completedTrips: g.completedTrips + 1 } : g
    );
  }

  const nextState: AppState = {
    ...state,
    guides: nextGuides,
    bookings: state.bookings.map((b) => (b.id === bookingId ? result.booking : b)),
  };
  saveDemoState(nextState);
  return { state: nextState };
}

export function demoSubmitReview(
  user: UserAccount,
  bookingId: string,
  rating: number,
  comment: string
): { state: AppState; error?: string } {
  const state = loadDemoState();
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return { state, error: 'Pemesanan tidak ditemukan.' };
  if (booking.status !== 'Selesai') {
    return { state, error: 'Ulasan hanya dapat dikirim setelah perjalanan selesai.' };
  }
  if (state.reviews.some((r) => r.bookingId === bookingId)) {
    return { state, error: 'Anda sudah memberikan ulasan untuk perjalanan ini.' };
  }

  const newReview: Review = {
    id: `rev-${Date.now()}`,
    bookingId: booking.id,
    guideId: booking.guideId,
    packageId: booking.packageId,
    packageTitle: booking.packageTitle,
    touristId: user.id,
    touristName: user.name,
    rating,
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };

  const nextReviews = [newReview, ...state.reviews];
  const { rating: avgRating, reviewCount } = recalculateGuideRating(booking.guideId, nextReviews);
  const nextGuides = state.guides.map((g) =>
    g.id === booking.guideId ? { ...g, rating: avgRating, reviewCount } : g
  );

  const nextState: AppState = {
    ...state,
    guides: nextGuides,
    reviews: nextReviews,
  };
  saveDemoState(nextState);
  return { state: nextState };
}
