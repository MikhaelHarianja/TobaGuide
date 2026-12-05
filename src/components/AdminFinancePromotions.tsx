import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  CalendarClock,
  ChartNoAxesCombined,
  Coins,
  PauseCircle,
  PlayCircle,
  Plus,
  Wallet,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Booking, TourPackage } from '../types';
import { formatRupiah } from '../utils/bookingLogic';

type PromoCampaign = {
  id: string;
  title: string;
  code: string;
  description: string;
  discount_percent: number;
  maximum_discount: number;
  minimum_package_price: number;
  starts_at: string;
  ends_at: string;
  usage_limit: number;
  usage_count: number;
  package_ids: string[];
  is_active: boolean;
};

function localDateTimeValue(date: Date): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function addDays(value: Date, days: number): Date {
  const result = new Date(value);
  result.setDate(result.getDate() + days);
  return result;
}

function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
}

function sumBy<T>(items: T[], getter: (item: T) => number): number {
  return items.reduce((sum, item) => sum + getter(item), 0);
}

function getCampaignStatus(campaign: PromoCampaign): { label: string; tone: string } {
  const now = Date.now();
  if (!campaign.is_active) return { label: 'Nonaktif', tone: 'bg-[#F1EEE7] text-[#526063]' };
  if (campaign.usage_count >= campaign.usage_limit) return { label: 'Kuota habis', tone: 'bg-[#FBF0EF] text-[#8E2B24]' };
  if (new Date(campaign.starts_at).getTime() > now) return { label: 'Akan datang', tone: 'bg-[#FDF6EA] text-[#8A5612]' };
  if (new Date(campaign.ends_at).getTime() <= now) return { label: 'Berakhir', tone: 'bg-[#F1EEE7] text-[#526063]' };
  return { label: 'Aktif', tone: 'bg-[#EAF2ED] text-[#315B48]' };
}

export function AdminFinancePromotions({
  bookings,
  packages,
  adminUserId,
  bookablePackageIds,
}: {
  bookings: Booking[];
  packages: TourPackage[];
  adminUserId: string;
  bookablePackageIds: string[];
}) {
  const [campaigns, setCampaigns] = useState<PromoCampaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [campaignError, setCampaignError] = useState('');
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [title, setTitle] = useState('Promo Jelajah Danau Toba');
  const [code, setCode] = useState('HORAS5');
  const [description, setDescription] = useState('Nikmati pengalaman lokal Danau Toba dengan harga lebih hemat bersama TobaGuide.');
  const [percent, setPercent] = useState(3);
  const [startsAt, setStartsAt] = useState(() => localDateTimeValue(new Date()));
  const [endsAt, setEndsAt] = useState(() => localDateTimeValue(addDays(new Date(), 15)));
  const [usageLimit, setUsageLimit] = useState(100);
  const [packageId, setPackageId] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) {
        setCampaignError('Supabase belum dikonfigurasi. Pengelolaan promo online memerlukan koneksi database.');
        setLoadingCampaigns(false);
        return;
      }
      const { data, error } = await supabase
        .from('promo_campaigns')
        .select('*')
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        setCampaignError(error.message.includes('promo_campaigns') || error.code === '42P01'
          ? 'Tabel promo belum tersedia. Terapkan migration 007_promotions_and_finance.sql di Supabase terlebih dahulu.'
          : `Gagal memuat campaign: ${error.message}`);
      } else {
        setCampaigns((data ?? []) as PromoCampaign[]);
        setCampaignError('');
      }
      setLoadingCampaigns(false);
    };
    void load();
    return () => { active = false; };
  }, [adminUserId]);

  const finance = useMemo(() => {
    const packageValue = sumBy(bookings, (booking) => booking.packagePrice);
    const customerPaid = sumBy(bookings, (booking) => booking.totalAmount);
    const guidePayout = sumBy(bookings, (booking) => booking.guidePayoutAmount ?? Math.round(booking.packagePrice * 0.9));
    const commission = sumBy(bookings, (booking) => booking.commissionAmount ?? Math.round(booking.packagePrice * 0.1));
    const serviceFee = sumBy(bookings, (booking) => booking.serviceFee);
    const promotionCost = sumBy(bookings, (booking) => booking.discountAmount ?? 0);
    const platformGross = commission + serviceFee;
    const platformContribution = platformGross - promotionCost;
    const welcomeCost = sumBy(bookings.filter((booking) => booking.discountType === 'welcome'), (booking) => booking.discountAmount ?? 0);
    const earlyBirdCost = sumBy(bookings.filter((booking) => booking.discountType === 'early_bird'), (booking) => booking.discountAmount ?? 0);
    const campaignCost = sumBy(bookings.filter((booking) => booking.discountType === 'campaign'), (booking) => booking.discountAmount ?? 0);

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: monthLabel(date), gross: 0, promo: 0, net: 0 };
    });
    const byKey = new Map(months.map((month) => [month.key, month]));
    bookings.forEach((booking) => {
      const dateValue = booking.paidAt ?? booking.updatedAt;
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return;
      const month = byKey.get(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
      if (!month) return;
      const gross = (booking.commissionAmount ?? Math.round(booking.packagePrice * 0.1)) + booking.serviceFee;
      const promo = booking.discountAmount ?? 0;
      month.gross += gross;
      month.promo += promo;
      month.net += gross - promo;
    });
    return {
      packageValue, customerPaid, guidePayout, commission, serviceFee,
      promotionCost, platformGross, platformContribution,
      welcomeCost, earlyBirdCost, campaignCost, months,
    };
  }, [bookings]);

  const maxMonthly = Math.max(1, ...finance.months.map((month) => month.gross));
  const guideShare = finance.customerPaid > 0 ? (finance.guidePayout / finance.customerPaid) * 100 : 0;
  const platformShare = finance.customerPaid > 0 ? (finance.platformContribution / finance.customerPaid) * 100 : 0;

  const handleCreateCampaign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || savingCampaign) return;
    const cleanCode = code.trim().toUpperCase();
    if (!title.trim() || !/^[A-Z0-9_-]{4,24}$/.test(cleanCode)) {
      setCampaignError('Isi nama promo dan kode 4–24 karakter (huruf, angka, - atau _).');
      return;
    }
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      setCampaignError('Tanggal akhir harus setelah tanggal mulai.');
      return;
    }
    setSavingCampaign(true);
    setCampaignError('');
    try {
      const { data, error } = await supabase
        .from('promo_campaigns')
        .insert({
          title: title.trim(),
          code: cleanCode,
          description: description.trim(),
          discount_percent: percent,
          maximum_discount: 25000,
          minimum_package_price: 300000,
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          usage_limit: usageLimit,
          package_ids: packageId ? [packageId] : [],
          created_by: adminUserId,
          is_active: true,
        })
        .select('*')
        .single();
      if (error) throw error;
      setCampaigns((previous) => [data as PromoCampaign, ...previous]);
      setTitle('Promo Jelajah Danau Toba');
      setCode('');
      setDescription('');
      setPercent(3);
      setUsageLimit(100);
      setPackageId('');
    } catch (error) {
      setCampaignError(error instanceof Error ? error.message : 'Gagal menyimpan campaign.');
    } finally {
      setSavingCampaign(false);
    }
  };

  const toggleCampaign = async (campaign: PromoCampaign) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('promo_campaigns')
      .update({ is_active: !campaign.is_active })
      .eq('id', campaign.id)
      .select('*')
      .single();
    if (error) {
      setCampaignError(`Gagal mengubah status campaign: ${error.message}`);
      return;
    }
    setCampaigns((previous) => previous.map((item) => item.id === campaign.id ? data as PromoCampaign : item));
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2F7774]">Keuangan & Pertumbuhan</p>
        <h2 className="font-editorial text-2xl font-semibold text-[#153B46] mt-1">Keuangan & Program Promo</h2>
        <p className="text-sm text-[#526063] mt-2 max-w-3xl">Ringkasan ini dihitung dari pemesanan yang sudah dikonfirmasi lunas oleh Admin. Angka kontribusi platform belum dikurangi biaya payment provider, pajak, refund, pemasaran, dan operasional.</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        {[
          { label: 'Pembayaran pelanggan', value: finance.customerPaid, icon: Wallet },
          { label: 'Hak pendapatan Guide', value: finance.guidePayout, icon: Coins },
          { label: 'Komisi platform', value: finance.commission, icon: BadgePercent },
          { label: 'Biaya layanan', value: finance.serviceFee, icon: CalendarClock },
          { label: 'Biaya promo', value: finance.promotionCost, icon: ChartNoAxesCombined },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-4">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#526063]"><span>{item.label}</span><Icon className="w-4 h-4 text-[#2F7774]" /></div>
              <p className="mt-2 text-lg sm:text-xl font-bold text-[#153B46] tabular-nums">{formatRupiah(item.value)}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-4">
          <div><h3 className="font-semibold text-[#153B46]">Alokasi pembayaran lunas</h3><p className="text-xs text-[#526063] mt-1">Pembayaran pelanggan dialokasikan ke hak Guide dan kontribusi platform setelah promosi.</p></div>
          <div className="h-5 rounded-full overflow-hidden flex bg-[#E2D9C8]">
            <div className="h-full bg-[#153B46]" style={{ width: `${Math.max(0, Math.min(100, guideShare))}%` }} />
            <div className="h-full bg-[#2F7774]" style={{ width: `${Math.max(0, Math.min(100, platformShare))}%` }} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-[#F6F3EC] p-3"><p className="text-xs text-[#526063]">Hak Guide (90%)</p><p className="font-bold text-[#153B46] mt-1 tabular-nums">{formatRupiah(finance.guidePayout)}</p></div>
            <div className="rounded-xl bg-[#EDF5F4] p-3"><p className="text-xs text-[#526063]">Kontribusi platform setelah promo</p><p className="font-bold text-[#245F5C] mt-1 tabular-nums">{formatRupiah(finance.platformContribution)}</p></div>
          </div>
          <div className="border-t border-[#E2D9C8] pt-3 space-y-2 text-xs text-[#526063]">
            <div className="flex justify-between"><span>Komisi 10%</span><strong className="text-[#153B46] tabular-nums">{formatRupiah(finance.commission)}</strong></div>
            <div className="flex justify-between"><span>Biaya layanan</span><strong className="text-[#153B46] tabular-nums">{formatRupiah(finance.serviceFee)}</strong></div>
            <div className="flex justify-between"><span>Biaya diskon dari TobaGuide</span><strong className="text-[#8A5612] tabular-nums">−{formatRupiah(finance.promotionCost)}</strong></div>
            <div className="flex justify-between border-t border-[#E2D9C8] pt-2 font-semibold"><span>Kontribusi platform</span><strong className="text-[#245F5C] tabular-nums">{formatRupiah(finance.platformContribution)}</strong></div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-4">
          <div><h3 className="font-semibold text-[#153B46]">Tren pendapatan 6 bulan</h3><p className="text-xs text-[#526063] mt-1">Kontribusi bulanan = komisi + biaya layanan − biaya promo, berdasarkan tanggal pembayaran terverifikasi.</p></div>
          <div className="flex flex-wrap gap-3 text-[10px] text-[#526063]">
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-[#2F7774]"/>Kontribusi</span>
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-[#B99A62]"/>Biaya promo</span>
          </div>
          <div className="h-48 flex items-end gap-3 border-b border-[#E2D9C8] pb-2">
            {finance.months.map((month) => {
              const netHeight = Math.max(0, (month.net / maxMonthly) * 100);
              const promoHeight = Math.max(0, (month.promo / maxMonthly) * 100);
              return (
                <div key={month.key} className="flex-1 h-full flex flex-col items-center justify-end gap-1 min-w-0">
                  <div className="w-full max-w-12 h-full flex items-end justify-center gap-0.5">
                    <div title={`Kontribusi ${month.label}: ${formatRupiah(month.net)}`} className="w-3/5 rounded-t-sm bg-[#2F7774] min-h-0.5" style={{ height: `${netHeight}%` }} />
                    <div title={`Promo ${month.label}: ${formatRupiah(month.promo)}`} className="w-2/5 rounded-t-sm bg-[#B99A62] min-h-0.5" style={{ height: `${promoHeight}%` }} />
                  </div>
                  <span className="text-[10px] text-[#526063]">{month.label}</span>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><p className="text-[#526063]">Nilai paket terjual</p><p className="font-bold text-[#153B46] mt-1 tabular-nums">{formatRupiah(finance.packageValue)}</p></div>
            <div><p className="text-[#526063]">Kontribusi setelah promo</p><p className="font-bold text-[#245F5C] mt-1 tabular-nums">{formatRupiah(finance.platformContribution)}</p></div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2D9C8]">
          <h3 className="font-semibold text-[#153B46]">Alokasi dana per transaksi</h3>
          <p className="text-xs text-[#526063] mt-1">Rincian hanya untuk pesanan yang sudah lunas atau selesai. Nilai Guide tidak dipotong oleh promo TobaGuide.</p>
        </div>
        {bookings.length === 0 ? <p className="p-5 text-sm text-[#526063]">Belum ada transaksi lunas untuk ditampilkan.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-xs text-left">
              <thead><tr className="bg-[#F6F3EC] text-[#526063]">
                <th className="px-4 py-3">Tanggal lunas</th><th className="px-4 py-3">Kode / Paket</th>
                <th className="px-4 py-3 text-right">Dibayar pelanggan</th><th className="px-4 py-3 text-right">Hak Guide</th>
                <th className="px-4 py-3 text-right">Komisi</th><th className="px-4 py-3 text-right">Biaya layanan</th>
                <th className="px-4 py-3 text-right">Biaya promo</th><th className="px-4 py-3 text-right">Kontribusi platform</th>
              </tr></thead>
              <tbody className="divide-y divide-[#E2D9C8]">
                {[...bookings].sort((a, b) => new Date(b.paidAt ?? b.updatedAt).getTime() - new Date(a.paidAt ?? a.updatedAt).getTime()).map((booking) => {
                  const commission = booking.commissionAmount ?? Math.round(booking.packagePrice * 0.10);
                  const promotion = booking.discountAmount ?? 0;
                  const contribution = commission + booking.serviceFee - promotion;
                  return <tr key={booking.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-[#526063]">{new Date(booking.paidAt ?? booking.updatedAt).toLocaleDateString('id-ID')}</td>
                    <td className="px-4 py-3"><strong className="text-[#153B46]">{booking.code}</strong><span className="block max-w-52 truncate text-[10px] text-[#526063]">{booking.packageTitle} · {booking.location}</span></td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#153B46]">{formatRupiah(booking.totalAmount)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#153B46]">{formatRupiah(booking.guidePayoutAmount ?? booking.packagePrice - commission)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#153B46]">{formatRupiah(commission)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#153B46]">{formatRupiah(booking.serviceFee)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#8A5612]">{promotion > 0 ? `−${formatRupiah(promotion)}` : '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#245F5C]">{formatRupiah(contribution)}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-4">
        <div><h3 className="font-semibold text-[#153B46]">Efektivitas program promo</h3><p className="text-xs text-[#526063] mt-1">Biaya promosi hanya menghitung transaksi yang sudah lunas.</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: 'Pengguna baru', note: '5% · maks. Rp25.000', amount: finance.welcomeCost },
            { title: 'Early Bird', note: '3% · maks. Rp30.000', amount: finance.earlyBirdCost },
            { title: 'Campaign Admin', note: '3–5% · maks. Rp25.000', amount: finance.campaignCost },
          ].map((item) => (
            <div key={item.title} className="rounded-xl bg-[#F6F3EC] border border-[#E2D9C8] p-4">
              <p className="text-sm font-semibold text-[#153B46]">{item.title}</p>
              <p className="text-[11px] text-[#526063] mt-0.5">{item.note}</p>
              <p className="text-lg font-bold text-[#8A5612] mt-3 tabular-nums">{formatRupiah(item.amount)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5 space-y-4">
        <div><h3 className="font-semibold text-[#153B46]">Buat campaign voucher</h3><p className="text-xs text-[#526063] mt-1">Buat kode 3–5% untuk periode atau paket tertentu. Potongan maksimal Rp25.000, minimal harga paket Rp300.000, dan tidak dapat digabung dengan promo otomatis.</p></div>
        <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-[#153B46]">Nama campaign<input required value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Kode voucher<input required maxLength={24} value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-semibold uppercase" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Deskripsi untuk wisatawan<input value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Persentase diskon<select value={percent} onChange={(event) => setPercent(Number(event.target.value))} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal"><option value={3}>3%</option><option value={4}>4%</option><option value={5}>5%</option></select></label>
          <label className="text-xs font-semibold text-[#153B46]">Mulai<input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Berakhir<input required type="datetime-local" min={startsAt} value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Kuota pemakaian<input required type="number" min={1} max={10000} value={usageLimit} onChange={(event) => setUsageLimit(Number(event.target.value))} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal" /></label>
          <label className="text-xs font-semibold text-[#153B46]">Paket yang berlaku<select value={packageId} onChange={(event) => setPackageId(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CEB8] bg-[#F6F3EC] px-3 py-2.5 text-sm font-normal"><option value="">Semua paket eligible</option>{packages.filter((item) => item.price >= 300000 && bookablePackageIds.includes(item.guideId)).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2D9C8]">
            <p className="text-[11px] text-[#526063]">Ditanggung anggaran TobaGuide; hak pendapatan Guide tidak dipotong.</p>
            <button type="submit" disabled={savingCampaign || !supabase} className="inline-flex items-center gap-2 rounded-xl bg-[#153B46] px-4 py-2.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#1E4F5D] disabled:opacity-50"><Plus className="w-4 h-4"/>{savingCampaign ? 'Menyimpan…' : 'Buat campaign'}</button>
          </div>
        </form>
        {campaignError && <p role="alert" className="text-xs text-[#8E2B24] bg-[#FBF0EF] border border-[#E8C2BF] rounded-lg p-3">{campaignError}</p>}
      </section>

      <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2D9C8]"><h3 className="font-semibold text-[#153B46]">Referensi harga katalog awal</h3><p className="text-xs text-[#526063] mt-1">Harga per rombongan untuk 8 paket katalog demo. Paket milik Guide sungguhan tetap mengikuti harga yang ditetapkan dan disetujui mitra.</p></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="bg-[#F6F3EC] text-[#526063]"><th className="px-4 py-3">Paket</th><th className="px-4 py-3 text-right">Harga tersimpan</th></tr></thead>
            <tbody className="divide-y divide-[#E2D9C8]">
              {packages.filter((item) => ['pkg-jelajah-samosir','pkg-sunset-tuktuk','pkg-keliling-samosir','pkg-parapat-tour','pkg-balige-heritage','pkg-ulos-kuliner','pkg-trekking-tele','pkg-efrata-holbung'].includes(item.id)).map((item) => (
                <tr key={item.id}><td className="px-4 py-3 font-medium text-[#153B46]">{item.title}<span className="block text-[10px] font-normal text-[#526063]">{item.location} · per rombongan</span></td><td className="px-4 py-3 text-right font-semibold text-[#2F7774] tabular-nums">{formatRupiah(item.price)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-5 py-3 text-[10px] text-[#8A5612]">Migration 007 memperbarui harga paket demo yang cocok ID-nya. Harga paket mitra nyata tidak diubah otomatis untuk melindungi kesepakatan dengan Guide.</p>
      </section>

      <section className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2D9C8]"><h3 className="font-semibold text-[#153B46]">Campaign aktif dan riwayat ({campaigns.length})</h3><p className="text-xs text-[#526063] mt-1">Kuota dihitung saat pemesanan dibuat; dikembalikan jika request ditolak atau dibatalkan sebelum pembayaran.</p></div>
        {loadingCampaigns ? <p className="p-5 text-sm text-[#526063]">Memuat campaign…</p> : campaigns.length === 0 ? <p className="p-5 text-sm text-[#526063]">Belum ada campaign yang dibuat.</p> : (
          <div className="divide-y divide-[#E2D9C8]">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-[#153B46]">{campaign.title}</strong><span className="rounded-md bg-[#EDF5F4] text-[#315B48] px-2 py-1 text-[11px] font-bold">{campaign.code}</span><span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${getCampaignStatus(campaign).tone}`}>{getCampaignStatus(campaign).label}</span></div>
                  <p className="text-xs text-[#526063] mt-1">{campaign.discount_percent}% · Maks. {formatRupiah(campaign.maximum_discount)} · Min. {formatRupiah(campaign.minimum_package_price)} · Kuota {campaign.usage_count}/{campaign.usage_limit}</p>
                  <p className="text-[10px] text-[#526063] mt-0.5">{campaign.description}</p>
                  <p className="text-[10px] text-[#526063] mt-0.5">{new Date(campaign.starts_at).toLocaleString('id-ID')} – {new Date(campaign.ends_at).toLocaleString('id-ID')}</p>
                </div>
                <button type="button" onClick={() => void toggleCampaign(campaign)} className="inline-flex items-center gap-2 rounded-xl border border-[#D8CEB8] px-3 py-2 text-xs font-semibold text-[#153B46] hover:bg-[#F6F3EC]">{campaign.is_active ? <PauseCircle className="w-4 h-4"/> : <PlayCircle className="w-4 h-4"/>}{campaign.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
