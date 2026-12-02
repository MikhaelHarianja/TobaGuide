import { Info, MessageCircle } from 'lucide-react';
import { GUIDE_SAMPLE_WHATSAPP_DISPLAY } from '../lib/whatsapp';

type GuideWhatsAppPreviewProps = {
  /** Use compact on package cards; full on guide/package detail pages. */
  variant?: 'full' | 'compact';
};

/**
 * Demonstration-only Guide WhatsApp contact.
 * Intentionally has no href/onClick so it cannot open WhatsApp or contact a real number.
 */
export function GuideWhatsAppPreview({
  variant = 'full',
}: GuideWhatsAppPreviewProps) {
  if (variant === 'compact') {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#F6F3EC] px-3 py-2 text-xs text-[#202A2C]">
        <MessageCircle className="h-4 w-4 shrink-0 text-[#315B48]" aria-hidden="true" />
        <span className="font-medium">WhatsApp Guide: {GUIDE_SAMPLE_WHATSAPP_DISPLAY}</span>
        <span className="text-[#8A5612] font-semibold">· Contoh</span>
      </div>
    );
  }

  return (
    <section
      aria-label="Contoh kontak WhatsApp Guide"
      className="rounded-2xl border border-[#E2D9C8] bg-[#FCFBF8] p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF5F0] border border-[#C1D8C8]">
          <MessageCircle className="h-5 w-5 text-[#315B48]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#153B46]">Kontak WhatsApp Guide</h3>
            <span className="text-xs font-medium text-[#8A5612]">· Contoh demonstrasi</span>
          </div>
          <p className="mt-1.5 font-mono text-sm font-semibold tracking-wide text-[#202A2C] tabular-nums">
            {GUIDE_SAMPLE_WHATSAPP_DISPLAY}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#526063]">
            Nomor ini hanya contoh tampilan untuk demonstrasi TobaGuide. Nomor tidak aktif dan
            tidak dapat digunakan untuk menghubungi Guide.
          </p>
          <div className="mt-3 inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#F6F3EC] px-3 py-2 text-xs font-semibold text-[#526063]/70">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Hubungi Guide (Contoh)
          </div>
          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#526063]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7774]" aria-hidden="true" />
            Untuk pertanyaan pembayaran yang menunggu pemeriksaan, gunakan kontak Admin TobaGuide
            pada detail pesanan.
          </p>
        </div>
      </div>
    </section>
  );
}
