export function formatNairaFromKobo(kobo: number | null | undefined): string {
  if (kobo === null || kobo === undefined || !Number.isFinite(kobo)) {
    return '₦0';
  }
  const naira = Math.round(kobo / 100);
  return `₦${naira.toLocaleString('en-NG')}`;
}

export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}
