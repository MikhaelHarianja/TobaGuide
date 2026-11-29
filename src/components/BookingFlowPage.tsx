import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  MessageCircle,
  Send,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PaymentMethod } from '../types';
import {
  SERVICE_FEE,
  calculateBookingTotal,
  formatDateId,
  formatRupiah,
  getTodayIso,
} from '../utils/bookingLogic';
import { validateBookingForm, validatePaymentForm } from '../utils/validation';
import { GuideAvatar } from './GuideAvatar';
import { QrCodeSvg } from './QrCodeSvg';
import { StatusBadge } from './StatusBadge';
import { buildAdminWhatsAppLink } from '../lib/whatsapp';

const PAYMENT_OPTIONS: {
  method: PaymentMethod;
  accountLabel: string;
  accountNumber: string;
}[] = [
  {
    method: 'Transfer Bank BCA',
    accountLabel: 'Bank BCA · PT TobaGuide Wisata Nusantara',
    accountNumber: '8270-4419-2011',
  },
  {
    method: 'Transfer Bank Mandiri',
    accountLabel: 'Bank Mandiri · PT TobaGuide Wisata Nusantara',
    accountNumber: '107-00-1892451-3',
  },
  {
    method: 'QRIS',
    accountLabel: 'QRIS Resmi TobaGuide (NMID: ID1026882910)',
    accountNumber: 'Scan kode QR TobaGuide pada aplikasi bank/e-wallet Anda',
  },
  {
    method: 'E-Wallet Dana',
    accountLabel: 'DANA · TobaGuide Official',
    accountNumber: '0811-6000-7788',
  },
  {
    method: 'E-Wallet GoPay',
    accountLabel: 'GoPay · TobaGuide Official',
    accountNumber: '0811-6000-7788',
  },
  {
    method: 'E-Wallet OVO',
    accountLabel: 'OVO · TobaGuide Official',
    accountNumber: '0811-6000-7788',
  },
];

// Generates a crisp receipt preview image data URL when a non-image file (e.g. PDF) is uploaded
function buildReceiptPreviewDataUrl(method: string, sender: string, totalText: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240">
    <rect width="420" height="240" fill="#F8FAFC"/>
    <rect x="16" y="16" width="388" height="208" rx="10" fill="#FFFFFF" stroke="#CBD5E1"/>
    <rect x="16" y="16" width="388" height="44" rx="10" fill="#0077C8"/>
    <text x="32" y="44" fill="#FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">BUKTI PEMBAYARAN · ${method.toUpperCase()}</text>
    <text x="32" y="88" fill="#0B3B60" font-family="sans-serif" font-size="13" font-weight="bold">Pengirim: ${sender}</text>
    <text x="32" y="114" fill="#475569" font-family="sans-serif" font-size="12">Penerima: PT TobaGuide Wisata Nusantara</text>
    <text x="32" y="144" fill="#0077C8" font-family="sans-serif" font-size="16" font-weight="bold">Nominal: ${totalText}</text>
    <text x="32" y="180" fill="#16A34A" font-family="monospace" font-size="11">STATUS: BERHASIL DIUNGGAH (${getTodayIso()})</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export function BookingFlowPage() {
  const {
    state,
    currentUser,
    selectedPackageId,
    selectedBookingId,
    navigate,
    createBooking,
    submitPaymentProof,
    cancelBooking,
  } = useApp();

  const existingBooking = selectedBookingId
    ? state.bookings.find((b) => b.id === selectedBookingId)
    : undefined;

  const pkg = existingBooking
    ? state.packages.find((p) => p.id === existingBooking.packageId)
    : state.packages.find((p) => p.id === selectedPackageId) ?? state.packages[0];

  const guide = pkg ? state.guides.find((g) => g.id === pkg.guideId) : undefined;

  // Step 1 Form State
  const [travelDate, setTravelDate] = useState('');
  const [participants, setParticipants] = useState(1);
  const [touristName, setTouristName] = useState(currentUser?.name ?? '');
  const [touristPhone, setTouristPhone] = useState(currentUser?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Step 4/5 Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transfer Bank BCA');
  const [senderName, setSenderName] = useState(
    existingBooking?.touristName ?? currentUser?.name ?? ''
  );
  const [proofFileName, setProofFileName] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});

  // Modals (Cancel & Contact Guide)
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<{ sender: 'Anda' | 'Guide'; text: string; time: string }[]>(
    [
      {
        sender: 'Guide',
        text: 'Horas! Saya siap membantu koordinasi titik kumpul dan perlengkapan tur Anda.',
        time: 'Baru saja',
      },
    ]
  );

  if (!pkg || !guide) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">Data pemesanan tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => navigate('packages')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg"
        >
          Lihat Paket Wisata
        </button>
      </div>
    );
  }

  const pricing = calculateBookingTotal(pkg.price);

  const handleSubmitStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateBookingForm(
      { travelDate, participants, touristName, touristPhone },
      pkg.maxParticipants,
      guide.unavailableDates
    );
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    await createBooking({
      packageId: pkg.id,
      travelDate,
      participants,
      touristName,
      touristPhone,
      notes,
    });
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFileName(file.name);
    setProofFile(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setProofDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setProofDataUrl(
        buildReceiptPreviewDataUrl(
          paymentMethod,
          senderName || touristName || 'Wisatawan',
          formatRupiah(existingBooking?.totalAmount ?? pricing.total)
        )
      );
    }
  };

  const handleSendPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingBooking) return;
    const errs = validatePaymentForm(paymentMethod, proofFileName, proofDataUrl, senderName);
    if (!proofFile) errs.proofFile = 'Pilih file bukti pembayaran yang akan diunggah.';
    setPaymentErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const result = await submitPaymentProof(
      existingBooking.id, paymentMethod, proofFileName, proofFile!, senderName
    );
    if (result.ok) { setProofFileName(''); setProofDataUrl(''); setProofFile(null); }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatLog((prev) => [
      ...prev,
      { sender: 'Anda', text: msg, time: 'Baru saja' },
      {
        sender: 'Guide',
        text: `Terima kasih pesannya! Catatan "${msg}" sudah kami terima, sampai jumpa di ${pkg.meetingPoint}.`,
        time: 'Baru saja',
      },
    ]);
    setChatInput('');
  };

  // Determine step header label
  const stepHeading = !existingBooking
    ? 'Form Pemesanan'
    : existingBooking.status === 'Menunggu Konfirmasi Guide'
    ? 'Ringkasan Pemesanan · Menunggu Konfirmasi Guide'
    : existingBooking.status === 'Diterima · Siap Dibayar' ||
      existingBooking.status === 'Perlu Revisi'
    ? 'Transfer & Unggah Bukti Pembayaran'
    : existingBooking.status === 'Menunggu Verifikasi Admin'
    ? 'Menunggu Verifikasi Pembayaran Admin'
    : existingBooking.status === 'Tiket Aktif · Lunas' || existingBooking.status === 'Selesai'
    ? 'Tiket Digital & Titik Kumpul'
    : 'Detail Status Pemesanan';

  const selectedPaymentMeta = PAYMENT_OPTIONS.find((p) => p.method === paymentMethod)!;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={() =>
            currentUser?.role === 'wisatawan'
              ? navigate('dashboard-wisatawan')
              : navigate('package-detail', { packageId: pkg.id })
          }
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#0062A6] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {currentUser?.role === 'wisatawan'
              ? 'Kembali ke Dashboard Wisatawan'
              : 'Kembali ke Detail Paket'}
          </span>
        </button>

        {existingBooking && <StatusBadge status={existingBooking.status} />}
      </div>

      <div className="mb-6">
        <p className="text-xs font-semibold text-[#0077C8]">{stepHeading}</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60] mt-1">
          {pkg.title}
        </h1>
      </div>

      {/* STEP 1: NEW BOOKING FORM */}
      {!existingBooking && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmitStep1}
            noValidate
            className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-lg font-bold text-[#0B3B60]">Data Perjalanan &amp; Pemesan</h2>

            <div>
              <label htmlFor="bk-date" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                Tanggal Perjalanan
              </label>
              <input
                id="bk-date"
                type="date"
                min={getTodayIso()}
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
              />
              {guide.unavailableDates.length > 0 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Tanggal tidak tersedia oleh {guide.name}:{' '}
                  {guide.unavailableDates.map(formatDateId).join(', ')}
                </p>
              )}
              {formErrors.travelDate && (
                <p className="mt-1 text-xs font-medium text-rose-600">{formErrors.travelDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="bk-participants"
                className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
              >
                Jumlah Peserta (Maksimal {pkg.maxParticipants} orang)
              </label>
              <input
                id="bk-participants"
                type="number"
                min={1}
                value={participants}
                onChange={(e) => setParticipants(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
              />
              {formErrors.participants && (
                <p className="mt-1 text-xs font-medium text-rose-600">{formErrors.participants}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bk-name" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                  Nama Lengkap Pemesan
                </label>
                <input
                  id="bk-name"
                  type="text"
                  value={touristName}
                  onChange={(e) => setTouristName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                />
                {formErrors.touristName && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{formErrors.touristName}</p>
                )}
              </div>

              <div>
                <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                  Nomor WhatsApp
                </label>
                <input
                  id="bk-phone"
                  type="tel"
                  placeholder="081234567890"
                  value={touristPhone}
                  onChange={(e) => setTouristPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                />
                {formErrors.touristPhone && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {formErrors.touristPhone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="bk-notes" className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="bk-notes"
                rows={3}
                placeholder="Misalnya: jam kedatangan kapal, permintaan ritme santai, atau preferensi kuliner..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors cursor-pointer"
            >
              Kirim Permintaan Pemesanan
            </button>
          </form>

          {/* Transparent Pricing Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
              <GuideAvatar name={guide.name} verified size="md" />
              <div>
                <p className="text-sm font-bold text-[#0B3B60]">{guide.name}</p>
                <p className="text-xs text-slate-600">
                  {pkg.location} · {pkg.durationHours} jam · {pkg.distanceKm} km
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Harga Paket × 1</span>
                <span className="font-semibold text-[#0B3B60] tabular-nums">
                  {formatRupiah(pricing.packageSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Biaya Layanan TobaGuide</span>
                <span className="font-semibold text-[#0B3B60] tabular-nums">
                  {formatRupiah(SERVICE_FEE)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-between font-bold text-[#0B3B60]">
                <span>Total Biaya</span>
                <span className="text-lg text-[#0077C8] tabular-nums">
                  {formatRupiah(pricing.total)}
                </span>
              </div>
            </div>

            <div className="bg-[#EAF4FC] border border-[#BAE0FC] rounded-xl p-4 text-xs text-[#0B3B60] space-y-1.5">
              <p className="font-bold">Alur Konfirmasi Berjenjang</p>
              <p>
                1. Permintaan masuk dengan status <span className="font-semibold">Menunggu Konfirmasi Guide</span>.
              </p>
              <p>
                2. Setelah diterima oleh {guide.name}, Anda melakukan transfer dan mengunggah bukti bayar.
              </p>
              <p>
                3. Admin memverifikasi bukti pembayaran lalu menerbitkan Tiket Digital resmi.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* EXISTING BOOKING VIEW */}
      {existingBooking && (
        <div className="space-y-6">
          {/* Summary Header Card */}
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-slate-500">Kode Pemesanan</p>
                <p className="text-xl font-bold font-mono text-[#0B3B60] tabular-nums">
                  {existingBooking.code}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500">Total Tagihan</p>
                <p className="text-xl font-bold text-[#0077C8] tabular-nums">
                  {formatRupiah(existingBooking.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Tanggal &amp; Jam Mulai</p>
                <p className="font-semibold text-[#0B3B60] mt-0.5">
                  {formatDateId(existingBooking.travelDate)} · {existingBooking.startTime}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jumlah Peserta</p>
                <p className="font-semibold text-[#0B3B60] mt-0.5 tabular-nums">
                  {existingBooking.participants} orang
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pemandu Lokal</p>
                <p className="font-semibold text-[#0B3B60] mt-0.5">{guide.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Titik Kumpul</p>
                <p className="font-semibold text-[#0B3B60] mt-0.5">{pkg.meetingPoint}</p>
              </div>
            </div>

            {existingBooking.notes && (
              <p className="mt-4 text-xs text-slate-600 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                <span className="font-semibold text-[#0B3B60]">Catatan Anda:</span>{' '}
                {existingBooking.notes}
              </p>
            )}
          </section>

          {/* Status-specific sections */}
          {existingBooking.status === 'Menunggu Konfirmasi Guide' && (
            <section className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-amber-900">
                    Menunggu Konfirmasi Pemandu
                  </h2>
                  <p className="mt-1 text-sm text-amber-800">
                    Permintaan Anda sudah dikirim ke <span className="font-semibold">{guide.name}</span>.
                    Anda dapat melakukan pembayaran segera setelah pemandu menerima pesanan ini.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  Batalkan Pesanan
                </button>
              </div>
            </section>
          )}

          {existingBooking.status === 'Ditolak · Tidak Ditagih' && (
            <section className="bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-2">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-base">
                <XCircle className="w-5 h-5" />
                <span>Pesanan Ditolak oleh Pemandu · Tidak Ditagih</span>
              </div>
              <p className="text-sm text-rose-700">
                Alasan: {existingBooking.rejectionReason || 'Jadwal tidak tersedia.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('guides')}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
              >
                Cari Pemandu Lain
              </button>
            </section>
          )}

          {existingBooking.status === 'Dibatalkan' && (
            <section className="bg-rose-50 border border-rose-200 rounded-2xl p-6">
              <p className="text-base font-bold text-rose-800">Pesanan Dibatalkan</p>
              <p className="text-sm text-rose-700 mt-1">
                Alasan: {existingBooking.cancellationReason || 'Dibatalkan oleh wisatawan.'}
              </p>
            </section>
          )}

          {/* STEP 4 & 5: PAYMENT & PROOF UPLOAD */}
          {(existingBooking.status === 'Diterima · Siap Dibayar' ||
            existingBooking.status === 'Perlu Revisi') && (
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6">
              {existingBooking.status === 'Perlu Revisi' && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-rose-900">
                      Bukti Pembayaran Perlu Diperbaiki
                    </p>
                    <p className="text-sm text-rose-800 mt-0.5">
                      Catatan Admin: {existingBooking.revisionNote}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-lg font-bold text-[#0B3B60]">
                  Pilih Metode Pembayaran &amp; Unggah Bukti Transfer
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Transfer tepat sebesar{' '}
                  <span className="font-bold text-[#0B3B60] tabular-nums">
                    {formatRupiah(existingBooking.totalAmount)}
                  </span>{' '}
                  (termasuk biaya layanan Rp 5.000).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.method}
                    type="button"
                    onClick={() => setPaymentMethod(opt.method)}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      paymentMethod === opt.method
                        ? 'bg-[#EAF4FC] border-[#0077C8] text-[#0B3B60]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <CreditCard className="w-4 h-4 text-[#0077C8]" />
                      <span>{opt.method}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs font-semibold text-slate-500">Tujuan Pembayaran Dipilih</p>
                <p className="text-sm font-bold text-[#0B3B60] mt-1">
                  {selectedPaymentMeta.accountLabel}
                </p>
                <p className="text-base font-mono font-semibold text-[#0077C8] mt-1 tabular-nums">
                  {selectedPaymentMeta.accountNumber}
                </p>
              </div>

              <form onSubmit={handleSendPaymentProof} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="pay-sender"
                    className="block text-xs font-semibold text-[#0B3B60] mb-1.5"
                  >
                    Nama Pengirim (sesuai rekening / akun e-wallet)
                  </label>
                  <input
                    id="pay-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Contoh: Sari Lestari"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
                  />
                  {paymentErrors.senderName && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {paymentErrors.senderName}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#0B3B60] mb-1.5">
                    Unggah Bukti Pembayaran (JPG / PNG / PDF)
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B3B60] bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] rounded-lg cursor-pointer">
                      <Upload className="w-4 h-4 text-[#0077C8]" />
                      <span>Pilih File Bukti Transfer</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleFilePick}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-xs text-slate-500">
                      Unggah foto struk atau tangkapan layar transfer (maks. 5 MB)
                    </span>
                  </div>
                  {paymentErrors.proofFile && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {paymentErrors.proofFile}
                    </p>
                  )}
                </div>

                {proofFileName && proofDataUrl && (
                  <div className="bg-[#EAF4FC] border border-[#BAE0FC] rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0B3B60]">
                        Bukti Terpilih: {proofFileName}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setProofFileName('');
                          setProofDataUrl('');
                        }}
                        className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        Hapus File
                      </button>
                    </div>
                    <img
                      src={proofDataUrl}
                      alt="Preview bukti pembayaran"
                      className="max-h-56 rounded-lg border border-[#CBD5E1] bg-white"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="px-4 py-2.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                  >
                    Batalkan Pesanan
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg transition-colors cursor-pointer"
                  >
                    Kirim Bukti Pembayaran
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* STEP 5: WAITING ADMIN VERIFICATION */}
          {existingBooking.status === 'Menunggu Verifikasi Admin' && (
            <section className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-indigo-950">
                    Bukti Pembayaran Diterima · Menunggu Verifikasi Admin
                  </h2>
                  <p className="text-sm text-indigo-900 mt-1">
                    Tim Admin TobaGuide sedang memeriksa bukti transfer{' '}
                    <span className="font-semibold">{existingBooking.paymentProof?.method}</span>{' '}
                    ({existingBooking.paymentProof?.fileName}). Tiket Digital akan otomatis terbit
                    setelah pembayaran diverifikasi lunas.
                  </p>
                </div>
              </div>
              {existingBooking.paymentProof?.fileDataUrl && (
                existingBooking.paymentProof.fileName.toLowerCase().endsWith('.pdf') ? (
                  <a href={existingBooking.paymentProof.fileDataUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-700 underline">Buka bukti pembayaran PDF</a>
                ) : (
                  <img src={existingBooking.paymentProof.fileDataUrl} alt="Bukti transfer terkirim" className="max-h-48 rounded-lg border border-indigo-200 bg-white" />
                )
              )}
              <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800">
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  <h3 className="text-sm font-bold">Butuh bantuan verifikasi pembayaran?</h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Jika pembayaran belum diverifikasi, hubungi Admin TobaGuide melalui WhatsApp dengan menyertakan kode pemesanan ini.
                </p>
                <a
                  href={buildAdminWhatsAppLink({
                    code: existingBooking.code,
                    touristName: existingBooking.touristName,
                    packageTitle: existingBooking.packageTitle,
                    totalAmount: existingBooking.totalAmount,
                    paymentMethod: existingBooking.paymentProof?.method,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Hubungi Admin via WhatsApp
                </a>
                <p className="text-[11px] text-slate-500">WhatsApp Admin TobaGuide · +62 812-6066-6804</p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  Batalkan Pesanan
                </button>
              </div>
            </section>
          )}

          {/* STEP 6 & 7: DIGITAL E-TICKET & MEETING POINT */}
          {(existingBooking.status === 'Tiket Aktif · Lunas' ||
            existingBooking.status === 'Selesai') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Official Digital Ticket */}
              <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-[#0B3B60] text-white px-6 py-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#BAE0FC] font-medium">
                      E-TICKET RESMI TOBAGUIDE
                    </p>
                    <h2 className="text-xl font-bold font-mono tabular-nums mt-0.5">
                      {existingBooking.code}
                    </h2>
                  </div>
                  <span className="px-3 py-1 text-xs font-bold bg-emerald-500 text-white rounded-md">
                    {existingBooking.status === 'Selesai' ? 'SELESAI' : 'LUNAS'}
                  </span>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="space-y-3 flex-1">
                      <div>
                        <p className="text-xs text-slate-500">Wisatawan</p>
                        <p className="text-base font-bold text-[#0B3B60]">
                          {existingBooking.touristName}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Paket Wisata</p>
                        <p className="text-sm font-bold text-[#0B3B60]">
                          {existingBooking.packageTitle}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Pemandu Lokal Terverifikasi</p>
                        <p className="text-sm font-semibold text-[#0B3B60] flex items-center gap-1.5">
                          <BadgeCheck className="w-4 h-4 text-[#0077C8]" />
                          <span>{guide.name}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-4 pt-1">
                        <div>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#0077C8]" />
                            Tanggal &amp; Jam
                          </p>
                          <p className="text-xs font-semibold text-[#0B3B60] mt-0.5">
                            {formatDateId(existingBooking.travelDate)} · {existingBooking.startTime}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#0077C8]" />
                            Peserta
                          </p>
                          <p className="text-xs font-semibold text-[#0B3B60] mt-0.5 tabular-nums">
                            {existingBooking.participants} orang
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center shrink-0">
                      <QrCodeSvg
                        value={existingBooking.ticketQrToken || existingBooking.code}
                        size={132}
                      />
                      <span className="mt-2 text-[11px] font-mono text-slate-500">
                        Tunjukkan ke Pemandu
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-[#CBD5E1] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setContactModalOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 text-[#0077C8]" />
                      <span>Hubungi Guide</span>
                    </button>

                    {existingBooking.status === 'Selesai' &&
                      currentUser?.role === 'wisatawan' && (
                        <button
                          type="button"
                          onClick={() => navigate('dashboard-wisatawan')}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
                        >
                          <span>Beri Ulasan di Dashboard</span>
                        </button>
                      )}
                  </div>
                </div>
              </section>

              {/* Meeting Point Card */}
              <aside className="lg:col-span-5 bg-[#EAF4FC] border border-[#BAE0FC] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#0B3B60]">
                  <MapPin className="w-5 h-5 text-[#0077C8]" />
                  <h2 className="text-base font-bold">Informasi Titik Kumpul</h2>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                  <p className="text-sm font-bold text-[#0B3B60]">{pkg.meetingPoint}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{pkg.meetingPointDetail}</p>
                  <p className="text-xs text-slate-500 pt-1">
                    Waktu temu: <span className="font-semibold text-[#0B3B60]">{pkg.startTime}</span>
                  </p>
                </div>
                <div className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
                  <p className="font-semibold text-[#0B3B60]">Petunjuk Persiapan:</p>
                  <p>• Hadir 15 menit sebelum jadwal mulai untuk verifikasi QR tiket.</p>
                  <p>• Hubungi pemandu ({guide.phone}) jika kapal penyeberangan mengalami penundaan.</p>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalOpen && existingBooking && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 id="cancel-dialog-title" className="text-lg font-bold text-[#0B3B60]">
              Batalkan Pesanan {existingBooking.code}?
            </h3>
            <p className="text-sm text-slate-600">
              Pesanan yang dibatalkan tidak dapat diaktifkan kembali. Anda dapat menuliskan alasan
              pembatalan di bawah ini.
            </p>
            <textarea
              rows={3}
              placeholder="Alasan pembatalan (opsional)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelBooking(existingBooking.id, cancelReason || 'Dibatalkan oleh wisatawan');
                  setCancelModalOpen(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Ya, Batalkan Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Guide Modal */}
      {contactModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-dialog-title"
        >
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="bg-[#0B3B60] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 id="contact-dialog-title" className="text-sm font-bold">
                  Koordinasi dengan {guide.name}
                </h3>
                <p className="text-xs text-[#BAE0FC]">WhatsApp: {guide.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="text-xs font-semibold text-white/80 hover:text-white cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="p-4 h-64 overflow-y-auto space-y-3 bg-[#F8FAFC]">
              {chatLog.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    msg.sender === 'Anda' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                      msg.sender === 'Anda'
                        ? 'bg-[#0077C8] text-white'
                        : 'bg-white border border-[#E2E8F0] text-[#0B3B60]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">{msg.time}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="p-3 bg-white border-t border-[#E2E8F0] flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tulis pesan koordinasi titik kumpul..."
                className="flex-1 px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
              />
              <button
                type="submit"
                aria-label="Kirim pesan"
                className="px-3.5 py-2 bg-[#0077C8] hover:bg-[#0062A6] text-white rounded-lg cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
