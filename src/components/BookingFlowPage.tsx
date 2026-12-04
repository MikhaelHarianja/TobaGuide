import React, { useEffect, useState } from 'react';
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
import type { BookingPriceQuote, PaymentMethod } from '../types';
import {
  calculateBookingTotal,
  formatDateId,
  formatRupiah,
  getTodayIso,
} from '../utils/bookingLogic';
import { formatDurationLabel, formatPackageDisplayTitle } from '../utils/packageDisplay';
import { validateBookingForm, validatePaymentForm } from '../utils/validation';
import { GuideAvatar } from './GuideAvatar';
import { GorgaDivider } from './MotionPrimitives';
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
    <rect width="420" height="240" fill="#F6F3EC"/>
    <rect x="16" y="16" width="388" height="208" rx="12" fill="#FCFBF8" stroke="#D8CEB8"/>
    <rect x="16" y="16" width="388" height="44" rx="12" fill="#153B46"/>
    <text x="32" y="44" fill="#FCFBF8" font-family="sans-serif" font-size="13" font-weight="bold">BUKTI PEMBAYARAN · ${method.toUpperCase()}</text>
    <text x="32" y="88" fill="#153B46" font-family="sans-serif" font-size="13" font-weight="bold">Pengirim: ${sender}</text>
    <text x="32" y="114" fill="#526063" font-family="sans-serif" font-size="12">Penerima: PT TobaGuide Wisata Nusantara</text>
    <text x="32" y="144" fill="#2F7774" font-family="sans-serif" font-size="16" font-weight="bold">Nominal: ${totalText}</text>
    <text x="32" y="180" fill="#224D3A" font-family="monospace" font-size="11">STATUS: BERHASIL DIUNGGAH (${getTodayIso()})</text>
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
    quoteBookingPrice,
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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [priceQuote, setPriceQuote] = useState<BookingPriceQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteError, setQuoteError] = useState('');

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

  useEffect(() => {
    if (existingBooking || !pkg?.id) return;
    let active = true;
    setQuoteLoading(true);
    setQuoteError('');
    quoteBookingPrice(pkg.id)
      .then((quote) => {
        if (!active) return;
        setPriceQuote(quote);
        setQuoteMessage(quote.message);
      })
      .catch((error) => {
        if (!active) return;
        setQuoteError(error instanceof Error ? error.message : 'Harga belum dapat divalidasi.');
      })
      .finally(() => { if (active) setQuoteLoading(false); });
    return () => { active = false; };
  }, [pkg?.id, existingBooking?.id, quoteBookingPrice]);

  if (!pkg || !guide) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="font-editorial text-lg font-semibold text-[#153B46]">
          Data pemesanan tidak ditemukan.
        </p>
        <button
          type="button"
          onClick={() => navigate('packages')}
          className="mt-4 px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] rounded-xl cursor-pointer"
        >
          Lihat Paket Wisata
        </button>
      </div>
    );
  }

  const displayTitle = formatPackageDisplayTitle(pkg);
  const basePricing = calculateBookingTotal(pkg.price);
  const pricing = priceQuote
    ? { packageSubtotal: priceQuote.packagePrice, serviceFee: priceQuote.serviceFee, discountAmount: priceQuote.discountAmount, total: priceQuote.totalAmount }
    : { ...basePricing, discountAmount: 0 };

  const handleApplyPromo = async () => {
    if (quoteLoading) return;
    setQuoteLoading(true);
    setQuoteError('');
    try {
      const quote = await quoteBookingPrice(pkg.id, promoCode.trim() || undefined);
      setPriceQuote(quote);
      setQuoteMessage(quote.message);
    } catch (error) {
      setPriceQuote(null);
      setQuoteError(error instanceof Error ? error.message : 'Kode promo tidak dapat diperiksa.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleSubmitStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errs = validateBookingForm(
      { travelDate, participants, touristName, touristPhone },
      pkg.maxParticipants,
      guide.unavailableDates
    );
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      // Refresh the quote immediately before sending the request; the server recalculates again atomically.
      const latestQuote = await quoteBookingPrice(pkg.id, promoCode.trim() || undefined);
      setPriceQuote(latestQuote);
      setQuoteMessage(latestQuote.message);
      await createBooking({
        packageId: pkg.id,
        travelDate,
        participants,
        touristName,
        touristPhone,
        notes,
        promoCode: promoCode.trim() || undefined,
      });
    } catch (error) {
      setQuoteError(error instanceof Error ? error.message : 'Harga/promo gagal divalidasi.');
    } finally {
      setIsSubmitting(false);
    }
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
    if (!existingBooking || isSubmitting) return;
    const errs = validatePaymentForm(paymentMethod, proofFileName, proofDataUrl, senderName);
    if (!proofFile) errs.proofFile = 'Pilih file bukti pembayaran yang akan diunggah.';
    setPaymentErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      const result = await submitPaymentProof(
        existingBooking.id,
        paymentMethod,
        proofFileName,
        proofFile!,
        senderName
      );
      if (result.ok) {
        setProofFileName('');
        setProofDataUrl('');
        setProofFile(null);
      }
    } finally {
      setIsSubmitting(false);
    }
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
        text: `Ini balasan simulasi untuk demonstrasi. Pesan "${msg}" belum dikirim kepada pemandu. Titik kumpul paket: ${pkg.meetingPoint}.`,
        time: 'Baru saja',
      },
    ]);
    setChatInput('');
  };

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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F7774] hover:text-[#153B46] cursor-pointer transition-colors"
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
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774]">
          {stepHeading}
        </p>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#153B46] mt-1">
          {displayTitle}
        </h1>
      </div>

      {/* STEP 1: NEW BOOKING FORM */}
      {!existingBooking && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmitStep1}
            noValidate
            className="lg:col-span-7 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
              Data Perjalanan &amp; Pemesan
            </h2>

            <div>
              <label htmlFor="bk-date" className="block text-xs font-semibold text-[#153B46] mb-1.5">
                Tanggal Perjalanan
              </label>
              <input
                id="bk-date"
                type="date"
                min={getTodayIso()}
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              />
              {guide.unavailableDates.length > 0 && (
                <p className="mt-1.5 text-xs text-[#526063]">
                  Tanggal tidak tersedia oleh {guide.name}:{' '}
                  {guide.unavailableDates.map(formatDateId).join(', ')}
                </p>
              )}
              {formErrors.travelDate && (
                <p className="mt-1 text-xs font-medium text-[#8E2B24]">{formErrors.travelDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="bk-participants"
                className="block text-xs font-semibold text-[#153B46] mb-1.5"
              >
                Jumlah Peserta (Maksimal {pkg.maxParticipants} orang)
              </label>
              <input
                id="bk-participants"
                type="number"
                min={1}
                value={participants}
                onChange={(e) => setParticipants(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              />
              {formErrors.participants && (
                <p className="mt-1 text-xs font-medium text-[#8E2B24]">
                  {formErrors.participants}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bk-name" className="block text-xs font-semibold text-[#153B46] mb-1.5">
                  Nama Lengkap Pemesan
                </label>
                <input
                  id="bk-name"
                  type="text"
                  value={touristName}
                  onChange={(e) => setTouristName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                />
                {formErrors.touristName && (
                  <p className="mt-1 text-xs font-medium text-[#8E2B24]">
                    {formErrors.touristName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bk-phone"
                  className="block text-xs font-semibold text-[#153B46] mb-1.5"
                >
                  Nomor WhatsApp
                </label>
                <input
                  id="bk-phone"
                  type="tel"
                  placeholder="081234567890"
                  value={touristPhone}
                  onChange={(e) => setTouristPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                />
                {formErrors.touristPhone && (
                  <p className="mt-1 text-xs font-medium text-[#8E2B24]">
                    {formErrors.touristPhone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="bk-notes" className="block text-xs font-semibold text-[#153B46] mb-1.5">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="bk-notes"
                rows={3}
                placeholder="Misalnya: jam kedatangan kapal, permintaan ritme santai, atau preferensi kuliner..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer"
            >
              {isSubmitting ? 'Mengirim Permintaan...' : 'Kirim Permintaan Pemesanan'}
            </button>
          </form>

          {/* Transparent Pricing Summary */}
          <aside className="lg:col-span-5 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E2D9C8]">
              <GuideAvatar
                name={guide.name}
                verified={guide.verificationStatus === 'Terverifikasi'}
                size="md"
              />
              <div>
                <p className="text-sm font-bold text-[#153B46]">{guide.name}</p>
                <p className="text-xs text-[#526063]">
                  {pkg.location} · {formatDurationLabel(pkg.durationHours)} · {pkg.distanceKm} km
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#526063]">
                <span>Harga Paket · per rombongan</span>
                <span className="font-semibold text-[#153B46] tabular-nums">{formatRupiah(pricing.packageSubtotal)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-[#315B48]">
                  <span className="min-w-0 pr-3">Diskon {priceQuote?.discountName ?? 'Promo TobaGuide'}</span>
                  <span className="font-semibold tabular-nums">−{formatRupiah(pricing.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526063]">
                <span>Biaya Layanan TobaGuide</span>
                <span className="font-semibold text-[#153B46] tabular-nums">{formatRupiah(pricing.serviceFee)}</span>
              </div>
              <div className="pt-3 border-t border-[#E2D9C8] flex justify-between font-bold text-[#153B46]">
                <span>Total Biaya</span>
                <span className="text-lg text-[#2F7774] tabular-nums">{formatRupiah(pricing.total)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] p-4 space-y-2.5">
              <div>
                <p className="text-sm font-bold text-[#153B46]">Punya kode promo?</p>
                <p className="text-[11px] text-[#526063] mt-0.5">Diskon pelanggan setia 3% otomatis muncul jika syarat terpenuhi. Maksimal Rp25.000.</p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(event) => setPromoCode(event.target.value.toUpperCase())}
                  placeholder="Masukkan kode promo"
                  maxLength={24}
                  className="min-w-0 flex-1 rounded-xl border border-[#D8CEB8] bg-[#FCFBF8] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[#153B46] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                />
                <button type="button" onClick={handleApplyPromo} disabled={quoteLoading} className="shrink-0 rounded-xl bg-[#153B46] px-3.5 py-2 text-xs font-semibold text-[#FCFBF8] transition-colors hover:bg-[#1E4F5D] disabled:opacity-60">
                  {quoteLoading ? 'Cek…' : 'Terapkan'}
                </button>
              </div>
              {quoteMessage && !quoteError && <p className="text-[11px] font-medium text-[#315B48]">{quoteMessage}</p>}
              {quoteError && <p role="alert" className="text-[11px] font-medium text-[#8E2B24]">{quoteError}</p>}
              {priceQuote?.discountType === 'loyalty' && <p className="text-[10px] text-[#526063]">Voucher otomatis berlaku untuk satu pemesanan berikutnya dalam 30 hari setelah perjalanan selesai.</p>}
            </div>

            <div className="bg-[#EDF5F4] border border-[#BFDCD9] rounded-xl p-4 text-xs text-[#153B46] space-y-1.5 leading-relaxed">
              <p className="font-bold">Alur Konfirmasi Berjenjang</p>
              <p>
                1. Permintaan masuk dengan status{' '}
                <span className="font-semibold">Menunggu Konfirmasi Guide</span>.
              </p>
              <p>
                2. Setelah diterima oleh {guide.name}, Anda melakukan transfer dan mengunggah bukti
                bayar.
              </p>
              <p>3. Admin memverifikasi bukti pembayaran lalu menerbitkan Tiket Digital resmi.</p>
            </div>
          </aside>
        </div>
      )}

      {/* EXISTING BOOKING VIEW */}
      {existingBooking && (
        <div className="space-y-6">
          {/* Summary Header Card */}
          <section className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2D9C8]">
              <div>
                <p className="text-xs text-[#526063]">Kode Pemesanan</p>
                <p className="text-xl font-bold font-mono text-[#153B46] tabular-nums">
                  {existingBooking.code}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-[#526063]">Total Tagihan</p>
                <p className="text-xl font-bold text-[#2F7774] tabular-nums">
                  {formatRupiah(existingBooking.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#526063]">Tanggal &amp; Jam Mulai</p>
                <p className="font-semibold text-[#153B46] mt-0.5">
                  {formatDateId(existingBooking.travelDate)} · {existingBooking.startTime}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#526063]">Jumlah Peserta</p>
                <p className="font-semibold text-[#153B46] mt-0.5 tabular-nums">
                  {existingBooking.participants} orang
                </p>
              </div>
              <div>
                <p className="text-xs text-[#526063]">Pemandu Lokal</p>
                <p className="font-semibold text-[#153B46] mt-0.5">{guide.name}</p>
              </div>
              <div>
                <p className="text-xs text-[#526063]">Titik Kumpul</p>
                <p className="font-semibold text-[#153B46] mt-0.5">{pkg.meetingPoint}</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#E2D9C8] bg-[#F6F3EC] p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3 text-[#526063]"><span>Harga paket</span><strong className="text-[#153B46] tabular-nums">{formatRupiah(existingBooking.packagePrice)}</strong></div>
              {Number(existingBooking.discountAmount ?? 0) > 0 && <div className="flex justify-between gap-3 text-[#315B48]"><span>Diskon {existingBooking.discountCode || 'TobaGuide'}</span><strong className="tabular-nums">−{formatRupiah(existingBooking.discountAmount ?? 0)}</strong></div>}
              <div className="flex justify-between gap-3 text-[#526063]"><span>Biaya layanan</span><strong className="text-[#153B46] tabular-nums">{formatRupiah(existingBooking.serviceFee)}</strong></div>
              <div className="flex justify-between gap-3 border-t border-[#D8CEB8] pt-2 font-bold text-[#153B46]"><span>Total dibayar</span><strong className="text-[#2F7774] tabular-nums">{formatRupiah(existingBooking.totalAmount)}</strong></div>
              {existingBooking.pricingVersion === 2 && <p className="text-[10px] leading-relaxed text-[#526063]">Harga ini dikunci saat request dibuat. Perubahan promo berikutnya tidak mengubah tagihan pemesanan ini.</p>}
            </div>

            {existingBooking.notes && (
              <p className="mt-4 text-xs text-[#526063] bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-3.5">
                <span className="font-semibold text-[#153B46]">Catatan Anda:</span>{' '}
                {existingBooking.notes}
              </p>
            )}
          </section>

          {/* Status-specific sections */}
          {existingBooking.status === 'Menunggu Konfirmasi Guide' && (
            <section className="bg-[#FDF6EA] border border-[#EAD4AD] rounded-2xl p-6 space-y-3">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#8A5612] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-[#6F430C]">
                    Menunggu Konfirmasi Pemandu
                  </h2>
                  <p className="mt-1 text-sm text-[#8A5612] leading-relaxed">
                    Permintaan Anda sudah dikirim ke <span className="font-semibold">{guide.name}</span>.
                    Anda dapat melakukan pembayaran segera setelah pemandu menerima pesanan ini.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FCFBF8] border border-[#E8C2BF] hover:bg-[#FBF0EF] rounded-xl cursor-pointer transition-colors"
                >
                  Batalkan Pesanan
                </button>
              </div>
            </section>
          )}

          {existingBooking.status === 'Ditolak · Tidak Ditagih' && (
            <section className="bg-[#FBF0EF] border border-[#E8C2BF] rounded-2xl p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[#8E2B24] font-bold text-base">
                <XCircle className="w-5 h-5" />
                <span>Pesanan Ditolak oleh Pemandu · Tidak Ditagih</span>
              </div>
              <p className="text-sm text-[#8E2B24]">
                Alasan: {existingBooking.rejectionReason || 'Jadwal tidak tersedia.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('guides')}
                className="mt-2 px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] rounded-xl cursor-pointer"
              >
                Cari Pemandu Lain
              </button>
            </section>
          )}

          {existingBooking.status === 'Dibatalkan' && (
            <section className="bg-[#FBF0EF] border border-[#E8C2BF] rounded-2xl p-6">
              <p className="text-base font-bold text-[#8E2B24]">Pesanan Dibatalkan</p>
              <p className="text-sm text-[#8E2B24] mt-1">
                Alasan: {existingBooking.cancellationReason || 'Dibatalkan oleh wisatawan.'}
              </p>
            </section>
          )}

          {/* STEP 4 & 5: PAYMENT & PROOF UPLOAD */}
          {(existingBooking.status === 'Diterima · Siap Dibayar' ||
            existingBooking.status === 'Perlu Revisi') && (
            <section className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8 space-y-6">
              {existingBooking.status === 'Perlu Revisi' && (
                <div className="bg-[#FBF0EF] border border-[#E8C2BF] rounded-xl p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#8E2B24] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#8E2B24]">
                      Bukti Pembayaran Perlu Diperbaiki
                    </p>
                    <p className="text-sm text-[#8E2B24] mt-0.5">
                      Catatan Admin: {existingBooking.revisionNote}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                  Pilih Metode Pembayaran &amp; Unggah Bukti Transfer
                </h2>
                <p className="text-sm text-[#526063] mt-1">
                  Transfer tepat sebesar{' '}
                  <span className="font-bold text-[#153B46] tabular-nums">
                    {formatRupiah(existingBooking.totalAmount)}
                  </span>{' '}
                  (sudah termasuk diskon yang disetujui dan biaya layanan TobaGuide).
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
                        ? 'bg-[#EDF5F4] border-[#2F7774] text-[#153B46]'
                        : 'bg-[#F6F3EC] border-[#D8CEB8] text-[#202A2C] hover:border-[#2F7774]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <CreditCard className="w-4 h-4 text-[#2F7774]" />
                      <span>{opt.method}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl p-4">
                <p className="text-xs font-semibold text-[#526063]">Tujuan Pembayaran Dipilih</p>
                <p className="text-sm font-bold text-[#153B46] mt-1">
                  {selectedPaymentMeta.accountLabel}
                </p>
                <p className="text-base font-mono font-semibold text-[#2F7774] mt-1 tabular-nums">
                  {selectedPaymentMeta.accountNumber}
                </p>
              </div>

              <form onSubmit={handleSendPaymentProof} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="pay-sender"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Nama Pengirim (sesuai rekening / akun e-wallet)
                  </label>
                  <input
                    id="pay-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Contoh: Sari Lestari"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {paymentErrors.senderName && (
                    <p className="mt-1 text-xs font-medium text-[#8E2B24]">
                      {paymentErrors.senderName}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#153B46] mb-1.5">
                    Unggah Bukti Pembayaran (JPG / PNG / PDF)
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/75 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-[#2F7774]" />
                      <span>Pilih File Bukti Transfer</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleFilePick}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-xs text-[#526063]">
                      Unggah foto struk atau tangkapan layar transfer (maks. 5 MB)
                    </span>
                  </div>
                  {paymentErrors.proofFile && (
                    <p className="mt-1.5 text-xs font-medium text-[#8E2B24]">
                      {paymentErrors.proofFile}
                    </p>
                  )}
                </div>

                {proofFileName && proofDataUrl && (
                  <div className="bg-[#EDF5F4] border border-[#BFDCD9] rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#153B46]">
                        Bukti Terpilih: {proofFileName}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setProofFileName('');
                          setProofDataUrl('');
                          setProofFile(null);
                        }}
                        className="text-xs font-semibold text-[#8E2B24] hover:underline cursor-pointer"
                      >
                        Hapus File
                      </button>
                    </div>
                    <img
                      src={proofDataUrl}
                      alt="Preview bukti pembayaran"
                      className="max-h-56 rounded-xl border border-[#D8CEB8] bg-[#FCFBF8]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="px-4 py-2.5 text-xs font-semibold text-[#8E2B24] bg-[#FBF0EF] hover:bg-[#F5DFDD] border border-[#E8C2BF] rounded-xl cursor-pointer transition-colors"
                  >
                    Batalkan Pesanan
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
                  >
                    {isSubmitting ? 'Mengunggah Bukti...' : 'Kirim Bukti Pembayaran'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* STEP 5: WAITING ADMIN VERIFICATION */}
          {existingBooking.status === 'Menunggu Verifikasi Admin' && (
            <section className="bg-[#F6F3EC] border border-[#D8CEB8] rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#2F7774] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-bold text-[#153B46]">
                    Bukti Pembayaran Diterima · Menunggu Verifikasi Admin
                  </h2>
                  <p className="text-sm text-[#202A2C] mt-1 leading-relaxed">
                    Tim Admin TobaGuide sedang memeriksa bukti transfer{' '}
                    <span className="font-semibold">{existingBooking.paymentProof?.method}</span>{' '}
                    ({existingBooking.paymentProof?.fileName}). Tiket Digital akan otomatis terbit
                    setelah pembayaran diverifikasi lunas.
                  </p>
                </div>
              </div>
              {existingBooking.paymentProof?.fileDataUrl &&
                (existingBooking.paymentProof.fileName.toLowerCase().endsWith('.pdf') ? (
                  <a
                    href={existingBooking.paymentProof.fileDataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-sm font-semibold text-[#2F7774] underline"
                  >
                    Buka bukti pembayaran PDF
                  </a>
                ) : (
                  <img
                    src={existingBooking.paymentProof.fileDataUrl}
                    alt="Bukti transfer terkirim"
                    className="max-h-48 rounded-xl border border-[#D8CEB8] bg-[#FCFBF8]"
                  />
                ))}
              <div className="rounded-xl border border-[#C2D8CC] bg-[#FCFBF8] p-4 space-y-2">
                <div className="flex items-center gap-2 text-[#224D3A]">
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  <h3 className="text-sm font-bold">Butuh bantuan verifikasi pembayaran?</h3>
                </div>
                <p className="text-xs leading-relaxed text-[#526063]">
                  Jika pembayaran belum diverifikasi, hubungi Admin TobaGuide melalui WhatsApp dengan
                  menyertakan kode pemesanan ini.
                </p>
                <a
                  href={buildAdminWhatsAppLink({
                    code: existingBooking.code,
                    touristName: existingBooking.touristName,
                    packageTitle: displayTitle,
                    totalAmount: existingBooking.totalAmount,
                    paymentMethod: existingBooking.paymentProof?.method,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#315B48] px-4 py-2.5 text-sm font-semibold text-[#FCFBF8] transition-colors hover:bg-[#264738]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Hubungi Admin via WhatsApp
                </a>
                <p className="text-[11px] text-[#526063]">
                  WhatsApp Admin TobaGuide · +62 812-6066-6804
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-[#8E2B24] bg-[#FCFBF8] border border-[#E8C2BF] hover:bg-[#FBF0EF] rounded-xl cursor-pointer transition-colors"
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
              <section className="lg:col-span-7 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-[#153B46] text-[#FCFBF8] px-6 py-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#E7DDCC] font-semibold uppercase tracking-wider">
                      E-TICKET RESMI TOBAGUIDE
                    </p>
                    <h2 className="text-xl font-bold font-mono tabular-nums mt-0.5">
                      {existingBooking.code}
                    </h2>
                  </div>
                  <span className="px-3 py-1 text-xs font-bold bg-[#315B48] text-[#FCFBF8] rounded-lg">
                    {existingBooking.status === 'Selesai' ? 'SELESAI' : 'LUNAS'}
                  </span>
                </div>

                <div className="px-6 pt-4">
                  <GorgaDivider tone="warm" />
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="space-y-3 flex-1">
                      <div>
                        <p className="text-xs text-[#526063]">Wisatawan</p>
                        <p className="text-base font-bold text-[#153B46]">
                          {existingBooking.touristName}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#526063]">Paket Wisata</p>
                        <p className="text-sm font-bold text-[#153B46]">{displayTitle}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#526063]">Pemandu Lokal Terverifikasi</p>
                        <p className="text-sm font-semibold text-[#153B46] flex items-center gap-1.5">
                          <BadgeCheck className="w-4 h-4 text-[#2F7774]" />
                          <span>{guide.name}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-4 pt-1">
                        <div>
                          <p className="text-xs text-[#526063] flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#2F7774]" />
                            Tanggal &amp; Jam
                          </p>
                          <p className="text-xs font-semibold text-[#153B46] mt-0.5">
                            {formatDateId(existingBooking.travelDate)} · {existingBooking.startTime}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#526063] flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#2F7774]" />
                            Peserta
                          </p>
                          <p className="text-xs font-semibold text-[#153B46] mt-0.5 tabular-nums">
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
                      <span className="mt-2 text-[11px] font-mono text-[#526063]">
                        Tunjukkan ke Pemandu
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-[#D8CEB8] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setContactModalOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#2F7774]" />
                      <span>Hubungi Guide</span>
                    </button>

                    {existingBooking.status === 'Selesai' &&
                      currentUser?.role === 'wisatawan' && (
                        <button
                          type="button"
                          onClick={() => navigate('dashboard-wisatawan')}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] rounded-xl cursor-pointer transition-colors"
                        >
                          <span>Beri Ulasan di Dashboard</span>
                        </button>
                      )}
                  </div>
                </div>
              </section>

              {/* Meeting Point Card */}
              <aside className="lg:col-span-5 bg-[#EDF5F4] border border-[#BFDCD9] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#153B46]">
                  <MapPin className="w-5 h-5 text-[#2F7774]" />
                  <h2 className="text-base font-bold">Informasi Titik Kumpul</h2>
                </div>
                <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-xl p-4 space-y-2">
                  <p className="text-sm font-bold text-[#153B46]">{pkg.meetingPoint}</p>
                  <p className="text-sm text-[#526063] leading-relaxed">
                    {pkg.meetingPointDetail}
                  </p>
                  <p className="text-xs text-[#526063] pt-1">
                    Waktu temu:{' '}
                    <span className="font-semibold text-[#153B46]">{pkg.startTime}</span>
                  </p>
                </div>
                <div className="text-xs text-[#202A2C] space-y-1.5 leading-relaxed">
                  <p className="font-semibold text-[#153B46]">Petunjuk Persiapan:</p>
                  <p>• Hadir 15 menit sebelum jadwal mulai untuk verifikasi QR tiket.</p>
                  <p>
                    • Nomor pribadi pemandu tidak ditampilkan di halaman ini. Gunakan detail titik kumpul dan waktu temu pada tiket untuk persiapan perjalanan.
                  </p>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalOpen && existingBooking && (
        <div
          className="fixed inset-0 z-50 bg-[#153B46]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 id="cancel-dialog-title" className="font-editorial text-lg font-semibold text-[#153B46]">
              Batalkan Pesanan {existingBooking.code}?
            </h3>
            <p className="text-sm text-[#526063]">
              Pesanan yang dibatalkan tidak dapat diaktifkan kembali. Anda dapat menuliskan alasan
              pembatalan di bawah ini.
            </p>
            <textarea
              rows={3}
              placeholder="Alasan pembatalan (opsional)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC] border border-[#D8CEB8] rounded-xl cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelBooking(existingBooking.id, cancelReason || 'Dibatalkan oleh wisatawan');
                  setCancelModalOpen(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#FCFBF8] bg-[#A63A32] hover:bg-[#8E2B24] rounded-xl cursor-pointer"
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
          className="fixed inset-0 z-50 bg-[#153B46]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-dialog-title"
        >
          <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="bg-[#153B46] text-[#FCFBF8] px-5 py-4 flex items-center justify-between">
              <div>
                <h3 id="contact-dialog-title" className="text-sm font-bold">
                  Koordinasi dengan {guide.name}
                </h3>
                <p className="text-xs text-[#E7DDCC]">Kontak pribadi pemandu dilindungi</p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="text-xs font-semibold text-[#E7DDCC] hover:text-[#FCFBF8] cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="p-4 h-64 overflow-y-auto space-y-3 bg-[#F6F3EC]">
              <p className="rounded-lg border border-[#D8CEB8] bg-[#FCFBF8] p-3 text-[11px] leading-relaxed text-[#526063]">Mode demonstrasi: pesan pada panel ini hanya simulasi di browser dan tidak dikirim kepada pemandu.</p>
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
                        ? 'bg-[#2F7774] text-[#FCFBF8]'
                        : 'bg-[#FCFBF8] border border-[#E2D9C8] text-[#153B46]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-[#526063] mt-1">{msg.time}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={handleSendChat}
              className="p-3 bg-[#FCFBF8] border-t border-[#E2D9C8] flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tulis pesan koordinasi titik kumpul..."
                className="flex-1 px-3.5 py-2 text-xs bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
              />
              <button
                type="submit"
                aria-label="Kirim pesan"
                className="px-3.5 py-2 bg-[#2F7774] hover:bg-[#245F5C] text-[#FCFBF8] rounded-xl cursor-pointer"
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
