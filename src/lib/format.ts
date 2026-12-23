import type { Timestamp } from 'firebase/firestore';

export function formatVND(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('vi-VN')}₫`;
}

export function formatCompactVND(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return '0₫';
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return `${Math.round(amount)}₫`;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateTimeVN(ts?: Timestamp | null, fallbackDateKey?: string): string {
  if (ts && typeof ts.toDate === 'function') {
    const d = ts.toDate();
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (fallbackDateKey && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDateKey)) {
    const [y, m, d] = fallbackDateKey.split('-');
    return `${d}/${m}/${y}`;
  }
  return '—';
}

export function formatDateShortVN(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [, m, d] = dateKey.split('-');
  return `${d}/${m}`;
}

export function getStartOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function generateOrderCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `XS${yy}${mm}${dd}-${rand}`;
}

export function generateSafeDocId(prefix: string): string {
  const cleaned = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'doc';
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${cleaned}_${ts}_${rand}`;
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (trimmed.startsWith('https://')) return trimmed;
  return '';
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
