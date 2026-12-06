/** Format Indonesian mobile numbers for display using the international +62 prefix. */
export function formatIndonesianPhone(value: string | null | undefined): string | null {
  if (!value) return null;
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('62')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  if (!digits.startsWith('8') || digits.length < 9 || digits.length > 12) return null;

  const groups = [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7)].filter(Boolean);
  return `+62 ${groups.join('-')}`;
}

/** Normalize phone input to the digits-only international form expected by WhatsApp. */
export function normalizeIndonesianPhone(value: string): string | null {
  if (!value) return null;
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  else if (digits.startsWith('62')) digits = digits.slice(2);
  if (!digits.startsWith('8') || digits.length < 9 || digits.length > 12) return null;
  return `62${digits}`;
}
