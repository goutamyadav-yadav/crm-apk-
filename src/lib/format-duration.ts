export function formatCallDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return `${r}s`;
  return `${m}m ${r}s`;
}

export function phoneForTel(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

export function phoneForWhatsApp(raw: string): string {
  return raw.replace(/\D/g, '');
}
