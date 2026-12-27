/**
 * Pure local-date helpers (YYYY-MM-DD) avoiding UTC timezone drift.
 */

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

export function addDaysISO(dateStr: string, days: number): string {
  const dt = parseISODate(dateStr);
  dt.setDate(dt.getDate() + days);
  return formatISODate(dt);
}

export function diffDaysISO(a: string, b: string): number {
  const da = parseISODate(a);
  const db = parseISODate(b);
  const ms = da.getTime() - db.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function getDayOfWeekName(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return dt.toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const dt = parseISODate(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(dateStr: string): string {
  if (!dateStr) return '—';
  const dt = parseISODate(dateStr);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatMinutes(totalMins: number): string {
  if (totalMins <= 0) return '0m';
  const h = Math.floor(totalMins / 60);
  const m = Math.round(totalMins % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
