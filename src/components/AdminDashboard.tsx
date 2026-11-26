import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateId, formatRupiah } from '../utils/bookingLogic';
import { StatusBadge } from './StatusBadge';

export function AdminDashboard() {
  const {
    state,
    currentUser,
    navigate,
    approveGuideApplicant,
    rejectGuideApplicant,
    verifyPaymentLunas,
    requestPaymentRevision,
  } = useApp();

  const [tab, setTab] = useState<
    'payments' | 'guide-verify' | 'guides' | 'tourists' | 'bookings'
  >('payments');

  // Revision Modal
  const [revTargetId, setRevTargetId] = useState<string | null>(null);
  const [revNote, setRevNote] = useState('');
  const [revErr, setRevErr] = useState('');

  // Reject Guide Modal
  const [rejGuideId, setRejGuideId] = useState<string | null>(null);
  const [rejGuideReason, setRejGuideReason] = useState('');
  const [rejGuideErr, setRejGuideErr] = useState('');

  // Booking monitoring status filter
  const [bookingStatusFilter, setBookingStatusFilter] = useState('Semua');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base font-semibold text-[#0B3B60]">
          Halaman ini khusus untuk Admin TobaGuide.
        </p>
        <button
          type="button"
          onClick={() => navigate('auth', { authTab: 'login' })}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] rounded-lg cursor-pointer"
        >
          Masuk Akun Admin
        </button>
      </div>
    );
  }

  const tourists = state.users.filter((u) => u.role === 'wisatawan');
  const verifiedGuides = state.guides.filter((g) => g.verificationStatus === 'Terverifikasi');
  const pendingGuides = state.guides.filter((g) => g.verificationStatus === 'Menunggu Verifikasi');
  const pendingPayments = state.bookings.filter(
    (b) => b.status === 'Menunggu Verifikasi Admin'
  );
  const paidBookings = state.bookings.filter(
    (b) => b.status === 'Tiket Aktif · Lunas' || b.status === 'Selesai'
  );
  const totalGmv = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalServiceRevenue = paidBookings.reduce((sum, b) => sum + b.serviceFee, 0);

  const monitoredBookings =
    bookingStatusFilter === 'Semua'
      ? state.bookings
      : state.bookings.filter((b) => b.status === bookingStatusFilter);

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTargetId) return;
    const res = await requestPaymentRevision(revTargetId, revNote);
    if (!res.ok && res.error) {
      setRevErr(res.error);
      return;
    }
    setRevTargetId(null);
    setRevNote('');
    setRevErr('');
  };

  const handleRejectGuideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejGuideId) return;
    if (rejGuideReason.trim().length < 5) {
      setRejGuideErr('Alasan penolakan wajib diisi minimal 5 karakter.');
      return;
    }
    const res = await rejectGuideApplicant(rejGuideId, rejGuideReason);
    if (!res.ok) { setRejGuideErr(res.error ?? 'Gagal menolak pendaftaran.'); return; }
    setRejGuideId(null);
    setRejGuideReason('');
    setRejGuideErr('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#0077C8]">Panel Kontrol Platform</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60] mt-1">
          Dashboard Admin TobaGuide
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Verifikasi pendaftaran pemandu baru, periksa bukti transfer wisatawan, dan pantau
          seluruh transaksi marketplace.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Wisatawan</span>
            <Users className="w-4 h-4 text-[#0077C8]" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {tourists.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Akun terdaftar aktif</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Guide Terverifikasi</span>
            <BadgeCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {verifiedGuides.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            +{pendingGuides.length} menunggu verifikasi
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Antrean Verifikasi Bayar</span>
            <CreditCard className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {pendingPayments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Perlu diperiksa Admin</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Transaksi Lunas &amp; Biaya Layanan</span>
            <Wallet className="w-4 h-4 text-[#0077C8]" />
          </div>
          <p className="text-xl font-bold text-[#0B3B60] tabular-nums mt-2">
            {formatRupiah(totalGmv)}
          </p>
          <p className="text-xs text-emerald-700 font-semibold tabular-nums mt-1">
            Biaya layanan: {formatRupiah(totalServiceRevenue)} ({paidBookings.length} tiket)
          </p>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3 mb-6">
        {[
          {
            key: 'payments',
            label: `Konfirmasi Pembayaran (${pendingPayments.length})`,
            icon: CreditCard,
          },
          {
            key: 'guide-verify',
            label: `Verifikasi Guide (${pendingGuides.length})`,
            icon: ShieldCheck,
          },
          {
            key: 'guides',
            label: `Data Guide & Paket (${state.guides.length})`,
            icon: UserCheck,
          },
          {
            key: 'tourists',
            label: `Data Wisatawan (${tourists.length})`,
            icon: Users,
          },
          {
            key: 'bookings',
            label: `Monitoring Pemesanan (${state.bookings.length})`,
            icon: ClipboardList,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                tab === item.key
                  ? 'bg-[#0B3B60] text-white'
                  : 'bg-white text-[#0B3B60] border border-[#E2E8F0] hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: KONFIRMASI PEMBAYARAN */}
      {tab === 'payments' && (
        <div className="space-y-4">
          {pendingPayments.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-600">
              Tidak ada bukti pembayaran yang menunggu verifikasi saat ini.
            </div>
          ) : (
            pendingPayments.map((b) => {
              const guide = state.guides.find((g) => g.id === b.guideId);
              return (
                <div
                  key={b.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-bold text-[#0B3B60] tabular-nums">
                        {b.code}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                    <h2 className="text-lg font-bold text-[#0B3B60]">{b.packageTitle}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                      <p>
                        Wisatawan: <span className="font-semibold text-[#0B3B60]">{b.touristName}</span>
                      </p>
                      <p>
                        Pemandu: <span className="font-semibold text-[#0B3B60]">{guide?.name}</span>
                      </p>
                      <p>
                        Metode: <span className="font-semibold text-[#0B3B60]">{b.paymentProof?.method}</span>
                      </p>
                      <p>
                        Pengirim: <span className="font-semibold text-[#0B3B60]">{b.paymentProof?.senderName}</span>
                      </p>
                      <p>
                        Tanggal Tur: <span className="font-semibold">{formatDateId(b.travelDate)}</span>
                      </p>
                      <p>
                        Total Tagihan:{' '}
                        <span className="font-bold text-[#0077C8] tabular-nums">
                          {formatRupiah(b.totalAmount)}
                        </span>
                      </p>
                    </div>

                    <div className="pt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => verifyPaymentLunas(b.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verifikasi Lunas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRevTargetId(b.id);
                          setRevNote('');
                          setRevErr('');
                        }}
                        className="px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                      >
                        Minta Revisi
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs font-semibold text-[#0B3B60] mb-2">
                      Preview Bukti Transfer ({b.paymentProof?.fileName})
                    </p>
                    {b.paymentProof?.fileDataUrl ? (
                      b.paymentProof.fileName.toLowerCase().endsWith('.pdf') ? (
                        <a href={b.paymentProof.fileDataUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#0077C8] underline">Buka bukti pembayaran PDF</a>
                      ) : (
                        <img src={b.paymentProof.fileDataUrl} alt={`Bukti transfer ${b.code}`} className="w-full max-h-56 object-contain rounded-lg border border-[#CBD5E1] bg-white" />
                      )
                    ) : <p className="text-xs text-slate-500">Preview tidak tersedia.</p>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: VERIFIKASI GUIDE BARU */}
      {tab === 'guide-verify' && (
        <div className="space-y-4">
          {pendingGuides.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-sm text-slate-600">
              Semua pengajuan pendaftaran pemandu lokal sudah diproses.
            </div>
          ) : (
            pendingGuides.map((g) => (
              <div
                key={g.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-[#0B3B60]">{g.name}</h2>
                      <StatusBadge status={g.verificationStatus} />
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {g.areaLabel} · {g.email} · WhatsApp: {g.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => approveGuideApplicant(g.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      Setujui Guide
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejGuideId(g.id);
                        setRejGuideReason('');
                        setRejGuideErr('');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                    >
                      Tolak
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{g.bio}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 text-xs text-slate-600">
                  <div>
                    <p className="font-semibold text-[#0B3B60]">Spesialisasi &amp; Bahasa</p>
                    <p className="mt-1">
                      {g.specialties.join(', ')} · {g.languages.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0B3B60]">Sertifikasi / Komunitas</p>
                    <p className="mt-1">{g.certification}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0B3B60]">Dokumen Verifikasi</p>
                    <p className="mt-1 flex items-center gap-1 text-[#0077C8]">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{g.documentName || 'dokumen_verifikasi.pdf'}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: DATA GUIDE & PAKET */}
      {tab === 'guides' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Guide</th>
                  <th className="py-3 px-4">Area</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Paket</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {state.guides.map((g) => {
                  const pkgCount = state.packages.filter((p) => p.guideId === g.id).length;
                  return (
                    <tr key={g.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0B3B60]">{g.name}</p>
                        <p className="text-xs text-slate-500">{g.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{g.areaLabel}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={g.verificationStatus} />
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-xs font-semibold">
                        {pkgCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-xs font-semibold">
                        ★ {g.rating.toFixed(1)} ({g.reviewCount})
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigate('guide-profile', { guideId: g.id })}
                          className="text-xs font-semibold text-[#0077C8] hover:underline cursor-pointer"
                        >
                          Profil Publik
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DATA WISATAWAN */}
      {tab === 'tourists' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Wisatawan</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">WhatsApp</th>
                  <th className="py-3 px-4">Kota</th>
                  <th className="py-3 px-4 text-right">Total Pesanan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {tourists.map((t) => {
                  const count = state.bookings.filter((b) => b.touristId === t.id).length;
                  return (
                    <tr key={t.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-semibold text-[#0B3B60]">{t.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.email}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">{t.phone}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{t.city || '-'}</td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">{count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: MONITORING PEMESANAN */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0B3B60]">Semua Transaksi Pemesanan</h2>
            <select
              aria-label="Filter status pemesanan"
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg"
            >
              <option value="Semua">Semua Status</option>
              <option value="Menunggu Konfirmasi Guide">Menunggu Konfirmasi Guide</option>
              <option value="Diterima · Siap Dibayar">Diterima · Siap Dibayar</option>
              <option value="Menunggu Verifikasi Admin">Menunggu Verifikasi Admin</option>
              <option value="Perlu Revisi">Perlu Revisi</option>
              <option value="Tiket Aktif · Lunas">Tiket Aktif · Lunas</option>
              <option value="Selesai">Selesai</option>
              <option value="Ditolak · Tidak Ditagih">Ditolak · Tidak Ditagih</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </select>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Wisatawan</th>
                    <th className="py-3 px-4">Paket &amp; Guide</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {monitoredBookings.map((b) => {
                    const g = state.guides.find((x) => x.id === b.guideId);
                    return (
                      <tr key={b.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B3B60] tabular-nums">
                          {b.code}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <p className="font-semibold text-[#0B3B60]">{b.touristName}</p>
                          <p className="text-slate-500">{b.touristPhone}</p>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <p className="font-semibold text-[#0B3B60]">{b.packageTitle}</p>
                          <p className="text-slate-500">{g?.name}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateId(b.travelDate)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#0B3B60] tabular-nums text-xs">
                          {formatRupiah(b.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT REVISION MODAL */}
      {revTargetId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rev-modal-title"
        >
          <form
            onSubmit={handleRevisionSubmit}
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 id="rev-modal-title" className="text-lg font-bold text-[#0B3B60]">
              Minta Revisi Bukti Pembayaran
            </h3>
            <p className="text-xs text-slate-600">
              Wisatawan akan menerima catatan ini dan dapat mengunggah ulang bukti pembayaran yang
              benar.
            </p>
            <div>
              <textarea
                rows={3}
                value={revNote}
                onChange={(e) => setRevNote(e.target.value)}
                placeholder="Contoh: Nominal transfer kurang sesuai atau foto bukti buram."
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
              {revErr && <p className="mt-1 text-xs text-rose-600">{revErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Kirim Catatan Revisi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REJECT GUIDE APPLICANT MODAL */}
      {rejGuideId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rej-guide-title"
        >
          <form
            onSubmit={handleRejectGuideSubmit}
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 id="rej-guide-title" className="text-lg font-bold text-[#0B3B60]">
              Tolak Pengajuan Pemandu
            </h3>
            <div>
              <textarea
                rows={3}
                value={rejGuideReason}
                onChange={(e) => setRejGuideReason(e.target.value)}
                placeholder="Tuliskan alasan penolakan (minimal 5 karakter)..."
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
              {rejGuideErr && <p className="mt-1 text-xs text-rose-600">{rejGuideErr}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejGuideId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
