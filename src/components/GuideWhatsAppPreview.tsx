import { Info, MessageCircle, ShieldCheck } from 'lucide-react';
import type { GuideProfile } from '../types';
import { formatIndonesianPhone } from '../utils/phone';

type GuideWhatsAppPreviewProps = {
  guide: Pick<GuideProfile, 'name' | 'phone' | 'isDemo' | 'isBookable' | 'isWhatsappPublic'>;
  /** Use compact when the card is embedded in a narrow column. */
  variant?: 'full' | 'compact';
};

/**
 * Displays a real Guide phone number only after the Guide explicitly opts in.
 * This is intentionally static text (not a WhatsApp link or button), as requested.
 */
export function GuideWhatsAppPreview({ guide, variant = 'full' }: GuideWhatsAppPreviewProps) {
  const publicPhone =
    guide.isBookable && !guide.isDemo && guide.isWhatsappPublic
      ? formatIndonesianPhone(guide.phone)
      : null;

  if (variant === 'compact') {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#F6F3EC] px-3 py-2 text-xs text-[#202A2C]">
        <MessageCircle className="h-4 w-4 shrink-0 text-[#315B48]" aria-hidden="true" />
        <span className="font-medium">
          {publicPhone ? `WhatsApp Guide: ${publicPhone}` : 'WhatsApp tersedia melalui permintaan pemesanan'}
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="Kontak WhatsApp Guide"
      className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF5F0] border border-[#C1D8C8]">
          <MessageCircle className="h-5 w-5 text-[#315B48]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-[#153B46]">Kontak WhatsApp Guide</h3>
          {publicPhone ? (
            <>
              <p className="mt-2 font-mono text-base font-semibold tracking-wide text-[#202A2C] tabular-nums">
                {publicPhone}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526063]">
                Nomor ini dibagikan oleh {guide.name} untuk keperluan informasi perjalanan.
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold text-[#153B46]">
                Nomor WhatsApp belum dibagikan oleh pemandu.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526063]">
                Anda tetap dapat mengirim permintaan pemesanan melalui TobaGuide. Pemandu akan menerima detail permintaan melalui akun mereka.
              </p>
            </>
          )}
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#526063]">
            {publicPhone ? (
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7774]" aria-hidden="true" />
            ) : (
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7774]" aria-hidden="true" />
            )}
            <span>
              Untuk pertanyaan pembayaran atau verifikasi pesanan, gunakan kontak layanan pelanggan TobaGuide pada detail pemesanan.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
