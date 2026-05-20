export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log10(bytes) / 3));
  const v = bytes / Math.pow(1000, i);
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeUrlOrSearch(input: string, searchUrl: (q: string) => string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^[a-z]+:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('about:') || trimmed.startsWith('data:')) return trimmed;
  const looksLikeDomain = /^[^\s]+\.[^\s]{2,}$/.test(trimmed) && !trimmed.includes(' ');
  if (looksLikeDomain) return `https://${trimmed}`;
  return searchUrl(trimmed);
}
