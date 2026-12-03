/**
 * Utilitários para datas no formato YYYY-MM-DD (data "de calendário" local do usuário).
 * O cliente envia a data local para respeitar o fuso horário do usuário (regra 6).
 */
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const d = parseDate(value);
  return !Number.isNaN(d.getTime()) && formatDate(d) === value;
}

export function parseDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(value: string, days: number): string {
  const d = parseDate(value);
  d.setUTCDate(d.getUTCDate() + days);
  return formatDate(d);
}

/** 0 = domingo ... 6 = sábado */
export function weekdayOf(value: string): number {
  return parseDate(value).getUTCDay();
}

/** Segunda-feira da semana que contém a data. */
export function startOfWeek(value: string): string {
  const wd = weekdayOf(value);
  const diff = wd === 0 ? -6 : 1 - wd;
  return addDays(value, diff);
}

export function diffInDays(a: string, b: string): number {
  return Math.round((parseDate(a).getTime() - parseDate(b).getTime()) / 86_400_000);
}

/** Data de hoje em um fuso IANA (fallback quando o cliente não envia a data). */
export function todayIn(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return formatDate(new Date());
  }
}
