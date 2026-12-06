import { isDateUnavailableForGuide, isPastDate, getTodayIso } from './bookingLogic';

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return 'Alamat email wajib diisi.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return 'Format email tidak valid (contoh: nama@email.com).';
  }
  return undefined;
}

export function validateWhatsApp(phone: string): string | undefined {
  const trimmed = phone.trim();
  if (!trimmed) return 'Nomor WhatsApp wajib diisi.';
  if (!/^[+0-9\s().-]+$/.test(trimmed)) {
    return 'Gunakan nomor telepon Indonesia yang valid.';
  }
  const digits = trimmed.replace(/\D/g, '');
  const national = digits.startsWith('62') ? digits.slice(2) : digits.startsWith('0') ? digits.slice(1) : '';
  if (!national.startsWith('8')) {
    return 'Nomor WhatsApp harus menggunakan nomor seluler Indonesia dengan awalan 08 atau +62 8.';
  }
  if (national.length < 9 || national.length > 12) {
    return 'Panjang nomor seluler setelah kode negara harus 9 hingga 12 digit.';
  }
  return undefined;
}

export interface BookingFormValues {
  travelDate: string;
  participants: number;
  touristName: string;
  touristPhone: string;
}

export function validateBookingForm(
  values: BookingFormValues,
  maxParticipants: number,
  unavailableDates: string[],
  todayStr: string = getTodayIso()
): FieldErrors<'travelDate' | 'participants' | 'touristName' | 'touristPhone'> {
  const errors: FieldErrors<'travelDate' | 'participants' | 'touristName' | 'touristPhone'> = {};

  if (!values.travelDate) {
    errors.travelDate = 'Tanggal perjalanan wajib dipilih.';
  } else if (isPastDate(values.travelDate, todayStr)) {
    errors.travelDate = 'Tanggal perjalanan tidak boleh tanggal yang sudah lewat.';
  } else if (isDateUnavailableForGuide(values.travelDate, unavailableDates)) {
    errors.travelDate = 'Tanggal tersebut ditandai Tidak Tersedia oleh pemandu. Silakan pilih tanggal lain.';
  }

  if (!Number.isFinite(values.participants) || values.participants < 1) {
    errors.participants = 'Jumlah peserta minimal 1 orang.';
  } else if (values.participants > maxParticipants) {
    errors.participants = `Jumlah peserta maksimal untuk paket ini adalah ${maxParticipants} orang.`;
  }

  if (!values.touristName.trim() || values.touristName.trim().length < 2) {
    errors.touristName = 'Nama lengkap pemesan wajib diisi minimal 2 karakter.';
  }

  const phoneErr = validateWhatsApp(values.touristPhone);
  if (phoneErr) {
    errors.touristPhone = phoneErr;
  }

  return errors;
}

export function validatePaymentForm(
  method: string,
  fileName: string,
  fileDataUrl: string,
  senderName: string
): FieldErrors<'method' | 'proofFile' | 'senderName'> {
  const errors: FieldErrors<'method' | 'proofFile' | 'senderName'> = {};

  if (!method) {
    errors.method = 'Pilih metode pembayaran terlebih dahulu.';
  }
  if (!fileName.trim() || !fileDataUrl.trim()) {
    errors.proofFile = 'Unggah foto atau file bukti transfer sebelum mengirim konfirmasi.';
  }
  if (!senderName.trim() || senderName.trim().length < 2) {
    errors.senderName = 'Nama pengirim rekening/e-wallet wajib diisi.';
  }
  return errors;
}

export interface PackageFormValues {
  title: string;
  location: string;
  category: string;
  price: number;
  durationHours: number;
  distanceKm: number;
  maxParticipants: number;
  meetingPoint: string;
  meetingPointDetail: string;
  startTime: string;
  shortDescription: string;
}

export function validatePackageForm(
  values: PackageFormValues
): FieldErrors<keyof PackageFormValues> {
  const errors: FieldErrors<keyof PackageFormValues> = {};

  if (!values.title.trim() || values.title.trim().length < 5) {
    errors.title = 'Judul paket minimal 5 karakter.';
  }
  if (!values.location) {
    errors.location = 'Lokasi paket wajib dipilih.';
  }
  if (!values.category) {
    errors.category = 'Kategori spesialisasi wajib dipilih.';
  }
  if (!Number.isFinite(values.price) || values.price < 50000) {
    errors.price = 'Harga paket minimal Rp 50.000.';
  }
  if (!Number.isFinite(values.durationHours) || values.durationHours < 1 || values.durationHours > 24) {
    errors.durationHours = 'Durasi paket harus antara 1 hingga 24 jam.';
  }
  if (!Number.isFinite(values.distanceKm) || values.distanceKm < 1) {
    errors.distanceKm = 'Estimasi jarak minimal 1 km.';
  }
  if (!Number.isFinite(values.maxParticipants) || values.maxParticipants < 1 || values.maxParticipants > 20) {
    errors.maxParticipants = 'Kapasitas peserta harus antara 1 hingga 20 orang.';
  }
  if (!values.meetingPoint.trim() || values.meetingPoint.trim().length < 4) {
    errors.meetingPoint = 'Titik kumpul wajib diisi (minimal 4 karakter).';
  }
  if (!values.meetingPointDetail.trim() || values.meetingPointDetail.trim().length < 8) {
    errors.meetingPointDetail = 'Detail alamat/patokan titik kumpul minimal 8 karakter.';
  }
  if (!values.startTime.trim()) {
    errors.startTime = 'Jam mulai wajib diisi.';
  }
  if (!values.shortDescription.trim() || values.shortDescription.trim().length < 15) {
    errors.shortDescription = 'Deskripsi paket minimal 15 karakter.';
  }
  return errors;
}

export function validateReviewForm(
  rating: number,
  comment: string
): FieldErrors<'rating' | 'comment'> {
  const errors: FieldErrors<'rating' | 'comment'> = {};
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Pilih rating antara 1 hingga 5 bintang.';
  }
  if (!comment.trim() || comment.trim().length < 10) {
    errors.comment = 'Ulasan wajib diisi minimal 10 karakter agar bermanfaat bagi wisatawan lain.';
  }
  return errors;
}

export interface RegisterFormValues {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export function validateRegisterForm(
  values: RegisterFormValues
): FieldErrors<keyof RegisterFormValues> {
  const errors: FieldErrors<keyof RegisterFormValues> = {};
  if (!values.name.trim() || values.name.trim().length < 3) {
    errors.name = 'Nama lengkap minimal 3 karakter.';
  }
  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;
  const phoneErr = validateWhatsApp(values.phone);
  if (phoneErr) errors.phone = phoneErr;
  if (!values.password || values.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }
  return errors;
}

export interface GuideRegistrationValues extends RegisterFormValues {
  location: string;
  bio: string;
  certification: string;
  specialties: string[];
  languages: string[];
  documentName: string;
}

export function validateGuideRegistrationForm(
  values: GuideRegistrationValues
): FieldErrors<keyof GuideRegistrationValues> {
  const errors: FieldErrors<keyof GuideRegistrationValues> = validateRegisterForm(values);

  if (!values.location) {
    errors.location = 'Pilih area layanan utama Anda.';
  }
  if (!values.bio.trim() || values.bio.trim().length < 20) {
    errors.bio = 'Perkenalan singkat minimal 20 karakter.';
  }
  if (!values.certification.trim()) {
    errors.certification = 'Sebutkan pengalaman atau sertifikasi pemandu (contoh: Sertifikat HPI / Komunitas Lokal).';
  }
  if (values.specialties.length === 0) {
    errors.specialties = 'Pilih minimal 1 spesialisasi wisata.';
  }
  if (values.languages.length === 0) {
    errors.languages = 'Pilih minimal 1 bahasa yang dikuasai.';
  }
  if (!values.documentName.trim()) {
    errors.documentName = 'Unggah dokumen identitas atau sertifikasi pemandu untuk verifikasi admin.';
  }
  return errors;
}
