import { Info, MessageCircle } from 'lucide-react';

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
      <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#FCFBF8] px-3 py-2">
        <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        <span className="text-xs font-medium text-[#526063]">WhatsApp Guide: +62 812-XXX-XXXX</span>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
          Contoh
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="Contoh kontak WhatsApp Guide"
      className="rounded-xl border border-[#E2D9C8] bg-[#FCFBF8] p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50">
          <MessageCircle className="h-5 w-5 text-emerald-700" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#153B46]">Kontak WhatsApp Guide</h3>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              Contoh demonstrasi
            </span>
          </div>
          <p className="mt-2 text-base font-semibold tracking-wide text-[#153B46]">
            +62 812-XXX-XXXX
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#526063]">
            Nomor ini hanya contoh tampilan untuk demonstrasi TobaGuide. Nomor tidak aktif dan tidak dapat digunakan untuk menghubungi Guide.
          </p>
          <div className="mt-3 inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-[#E2D9C8] bg-[#FCFBF8] px-3 py-2 text-xs font-semibold text-[#84908F]">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Hubungi Guide (Contoh)
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[#697777]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Untuk pertanyaan pembayaran yang menunggu pemeriksaan, gunakan kontak Admin TobaGuide pada detail pesanan.
          </p>
        </div>
      </div>
    </section>
  );
}
