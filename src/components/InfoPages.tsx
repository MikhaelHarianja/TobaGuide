import React, { useState } from 'react';
import { Headphones, HelpCircle, Search, ShieldCheck, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';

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
      desc: 'Isi tanggal perjalanan, jumlah peserta, serta lihat rincian biaya transparan (Harga Paket + Biaya Layanan Rp 5.000). Pesanan langsung masuk ke pemandu.',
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
        <p className="text-xs font-semibold text-[#0077C8]">Alur Pemesanan Aman &amp; Terstruktur</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60] mt-1">
          Cara Kerja TobaGuide
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Dirancang agar wisatawan dan pemandu lokal saling terhubung dengan kepastian jadwal dan
          pembayaran yang jelas.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {steps.map((s) => (
          <div
            key={s.num}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-2.5"
          >
            <span className="font-mono text-sm font-bold text-[#0077C8] tabular-nums">
              Langkah {s.num}
            </span>
            <h2 className="text-lg font-bold text-[#0B3B60]">{s.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 bg-[#EAF4FC] border border-[#BAE0FC] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0B3B60]">Siap Menjelajahi Danau Toba?</h2>
          <p className="text-sm text-slate-700 mt-1">
            Temukan pemandu lokal terverifikasi di seluruh kawasan Danau Toba sekarang.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('guides')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0077C8] hover:bg-[#0062A6] rounded-lg cursor-pointer"
          >
            Jelajahi Guide
          </button>
          <button
            type="button"
            onClick={() => navigate('auth', { authTab: 'login' })}
            className="px-4 py-2 text-sm font-semibold text-[#0B3B60] bg-white border border-[#CBD5E1] rounded-lg cursor-pointer"
          >
            Masuk / Daftar
          </button>
        </div>
      </div>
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

  const filteredFaqs = FAQS.filter((item) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B3B60]">Pusat Bantuan TobaGuide</h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Jawaban cepat seputar pemesanan pemandu lokal, pembayaran berjenjang, dan penggunaan
          tiket digital.
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          aria-label="Cari pertanyaan bantuan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari topik bantuan (contoh: revisi, ulasan, biaya layanan)..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0077C8]"
        />
      </div>

      <div className="space-y-3">
        {filteredFaqs.map((item, idx) => (
          <div key={idx} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1.5">
            <h2 className="text-sm font-bold text-[#0B3B60] flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-[#0077C8] shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </h2>
            <p className="text-sm text-slate-600 pl-6 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <Ticket className="w-5 h-5 text-[#0077C8] mb-2" />
          <p className="text-sm font-bold text-[#0B3B60]">Status Tiket</p>
          <p className="text-xs text-slate-600 mt-1">
            Cek tiket aktif &amp; titik kumpul langsung di Dashboard Wisatawan.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <ShieldCheck className="w-5 h-5 text-[#0077C8] mb-2" />
          <p className="text-sm font-bold text-[#0B3B60]">Keamanan Verifikasi</p>
          <p className="text-xs text-slate-600 mt-1">
            Semua pemandu lolos pemeriksaan sertifikasi dan identitas lokal.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <Headphones className="w-5 h-5 text-[#0077C8] mb-2" />
          <p className="text-sm font-bold text-[#0B3B60]">Layanan Pelanggan</p>
          <p className="text-xs text-slate-600 mt-1">
            Hubungi bantuan@tobaguide.id atau WhatsApp 0811-6000-7788 setiap hari 07.00–21.00 WIB.
          </p>
          <button
            type="button"
            onClick={() => navigate('packages')}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B60] bg-[#EAF4FC] hover:bg-[#D9ECFA] rounded-lg cursor-pointer"
          >
            <span>Lihat Paket Wisata</span>
          </button>
        </div>
      </div>
    </div>
  );
}
