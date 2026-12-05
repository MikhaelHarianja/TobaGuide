import React, { useState } from 'react';
import {
  ChevronDown,
  Headphones,
  HelpCircle,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CursorSpotlightCard,
  EmptyStateCard,
  GorgaDivider,
  ScrollReveal,
} from './MotionPrimitives';

export function HowItWorksPage() {
  const { navigate } = useApp();

  const steps = [
    {
      num: '01',
      title: 'Pilih Pemandu & Paket Wisata',
      desc: 'Filter berdasarkan area Danau Toba (Samosir, Parapat, Balige, Tele), spesialisasi, bahasa, dan tanggal yang tersedia.',
    },
    {
      num: '02',
      title: 'Kirim Permintaan Pemesanan',
      desc: 'Isi tanggal perjalanan, jumlah peserta, serta lihat rincian biaya transparan (Harga Paket per rombongan + Biaya Layanan Rp 5.000). Pesanan langsung masuk ke pemandu.',
    },
    {
      num: '03',
      title: 'Konfirmasi Pemandu & Unggah Bukti Bayar',
      desc: 'Setelah pemandu menerima pesanan Anda, lakukan pembayaran via Transfer Bank, QRIS, atau E-Wallet dan unggah bukti transfer.',
    },
    {
      num: '04',
      title: 'Verifikasi Admin & Tiket Digital Terbit',
      desc: 'Admin memverifikasi bukti pembayaran dan menerbitkan E-Ticket resmi lengkap dengan QR Code unik dan titik kumpul spesifik.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774]">
          Alur Pemesanan Aman &amp; Terstruktur
        </p>
        <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#153B46] mt-1.5">
          Cara Kerja TobaGuide
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#526063] leading-relaxed">
          Dirancang agar wisatawan dan pemandu lokal Danau Toba saling terhubung dengan kepastian
          jadwal dan transparansi pembayaran.
        </p>
      </div>

      <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => (
            <CursorSpotlightCard
              key={s.num}
              className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-2.5 hover:border-[#2F7774]/45"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B96D52] tabular-nums">
                Langkah {s.num}
              </span>
              <h2 className="font-editorial text-xl font-semibold text-[#153B46]">{s.title}</h2>
              <p className="text-sm text-[#526063] leading-relaxed">{s.desc}</p>
            </CursorSpotlightCard>
          ))}
        </div>
      </ScrollReveal>

      <ScrollReveal delayMs={80}>
        <div className="mt-10 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8">
          <GorgaDivider tone="warm" className="mb-6" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                Siap Menjelajahi Danau Toba?
              </h2>
              <p className="text-sm text-[#526063] mt-1">
                Temukan pemandu lokal terverifikasi di seluruh kawasan Danau Toba sekarang.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('guides')}
                className="px-5 py-2.5 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
              >
                Jelajahi Guide
              </button>
              <button
                type="button"
                onClick={() => navigate('auth', { authTab: 'login' })}
                className="px-5 py-2.5 text-sm font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors"
              >
                Masuk / Daftar
              </button>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}

const FAQS = [
  {
    q: 'Apakah saya langsung membayar saat mengirim formulir pemesanan?',
    a: 'Tidak. Pesanan baru berstatus "Menunggu Konfirmasi Guide". Anda hanya membayar setelah pemandu mengonfirmasi ketersediaan tanggal perjalanan Anda.',
  },
  {
    q: 'Berapa biaya layanan platform TobaGuide?',
    a: 'Biaya layanan transparan sebesar Rp 5.000 per transaksi pemesanan, sudah ditampilkan sebelum Anda mengirim permintaan.',
  },
  {
    q: 'Bagaimana jika bukti pembayaran saya diminta revisi oleh Admin?',
    a: 'Buka Dashboard Wisatawan Anda, pilih pesanan berstatus "Perlu Revisi", baca catatan dari Admin, lalu unggah ulang foto bukti transfer yang lebih jelas.',
  },
  {
    q: 'Kapan saya bisa memberikan ulasan dan rating untuk pemandu?',
    a: 'Tombol "Beri Ulasan" aktif setelah perjalanan Anda ditandai selesai ("Selesai") oleh pemandu atau melalui detail tiket.',
  },
  {
    q: 'Bagaimana cara mendaftar menjadi pemandu lokal di TobaGuide?',
    a: 'Klik "Daftar Sebagai Guide", lengkapi profil, spesialisasi, dan unggah dokumen identitas atau sertifikasi. Tim Admin akan memverifikasi pengajuan sebelum profil Anda tampil di katalog publik.',
  },
];

export function HelpPage() {
  const { navigate } = useApp();
  const [search, setSearch] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const filteredFaqs = FAQS.filter((item) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774] mb-1.5">
          Informasi &amp; Dukungan
        </p>
        <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#153B46]">
          Pusat Bantuan TobaGuide
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#526063]">
          Jawaban cepat seputar pemesanan pemandu lokal, pembayaran berjenjang, dan penggunaan
          tiket digital.
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#526063] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          aria-label="Cari pertanyaan bantuan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari topik bantuan (contoh: revisi, ulasan, biaya layanan)..."
          className="w-full pl-11 pr-4 py-3 text-sm bg-[#FCFBF8] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
        />
      </div>

      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <EmptyStateCard
            icon={<HelpCircle className="w-5 h-5" />}
            title="Topik bantuan tidak ditemukan."
            description="Coba kata kunci lain seperti revisi, ulasan, atau biaya layanan."
            actionLabel="Tampilkan Semua FAQ"
            onAction={() => setSearch('')}
          />
        ) : (
          filteredFaqs.map((item, idx) => {
            const isOpen = search.trim() !== '' || openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl overflow-hidden transition-colors hover:border-[#2F7774]/40"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen && search.trim() === '' ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-sm font-bold text-[#153B46] flex items-start gap-2.5">
                    <HelpCircle className="w-4 h-4 text-[#2F7774] shrink-0 mt-0.5" />
                    <span>{item.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#526063] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#2F7774]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-0.5 text-sm text-[#526063] pl-11.5 leading-relaxed border-t border-[#E2D9C8]/50">
                    <p className="pt-2.5">{item.a}</p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40">
            <Ticket className="w-5 h-5 text-[#2F7774] mb-2.5" />
            <p className="text-sm font-bold text-[#153B46]">Status Tiket</p>
            <p className="text-xs text-[#526063] mt-1 leading-relaxed">
              Cek tiket aktif &amp; titik kumpul langsung di Dashboard Wisatawan.
            </p>
          </CursorSpotlightCard>
          <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40">
            <ShieldCheck className="w-5 h-5 text-[#2F7774] mb-2.5" />
            <p className="text-sm font-bold text-[#153B46]">Keamanan Verifikasi</p>
            <p className="text-xs text-[#526063] mt-1 leading-relaxed">
              Semua pemandu lolos pemeriksaan sertifikasi dan identitas lokal.
            </p>
          </CursorSpotlightCard>
          <CursorSpotlightCard className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-5 hover:border-[#2F7774]/40">
            <Headphones className="w-5 h-5 text-[#2F7774] mb-2.5" />
            <p className="text-sm font-bold text-[#153B46]">Layanan Pelanggan</p>
            <p className="text-xs text-[#526063] mt-1 leading-relaxed">
              Hubungi bantuan@tobaguide.id atau WhatsApp 0811-6000-7788 setiap hari 07.00–21.00 WIB.
            </p>
            <button
              type="button"
              onClick={() => navigate('packages')}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#153B46] bg-[#F6F3EC] hover:bg-[#E7DDCC]/80 border border-[#D8CEB8] rounded-lg cursor-pointer transition-colors"
            >
              <span>Lihat Paket Wisata</span>
            </button>
          </CursorSpotlightCard>
        </div>
      </ScrollReveal>
    </div>
  );
}
