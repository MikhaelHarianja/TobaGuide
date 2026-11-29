/**
 * Public WhatsApp contact used by the TobaGuide payment-support flow.
 * This number is intentionally public because visitors open it from the website.
 */
export const ADMIN_WHATSAPP_NUMBER = '6281260666804';

export const GUIDE_SAMPLE_WHATSAPP_DISPLAY = '+62 812-XXX-XXXX';

export interface AdminWhatsAppBookingDetails {
  code: string;
  touristName: string;
  packageTitle: string;
  totalAmount: number;
  paymentMethod?: string;
}

export function buildAdminWhatsAppLink(booking: AdminWhatsAppBookingDetails): string {
  const message = [
    'Halo Admin TobaGuide, saya ingin menanyakan verifikasi pembayaran.',
    '',
    `Kode pemesanan: ${booking.code}`,
    `Nama wisatawan: ${booking.touristName}`,
    `Paket wisata: ${booking.packageTitle}`,
    `Total pembayaran: Rp${booking.totalAmount.toLocaleString('id-ID')}`,
    ...(booking.paymentMethod ? [`Metode pembayaran: ${booking.paymentMethod}`] : []),
    '',
    'Saya sudah mengirim bukti pembayaran melalui website. Mohon bantu periksa status verifikasinya. Terima kasih.',
  ].join('\n');

  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
