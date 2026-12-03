export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
/** Ordem de exibição: segunda → domingo */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Data local do dispositivo no formato YYYY-MM-DD (respeita o fuso do usuário). */
export function todayLocal(): string {
  const d = new Date();
  return toDateString(d);
}

export function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocal(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(value: string, days: number): string {
  const d = parseLocal(value);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export function formatLongDate(value: string): string {
  return parseLocal(value).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatShortDate(value: string): string {
  return parseLocal(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function formatDayMonth(value: string): string {
  return parseLocal(value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function durationMinutes(start: string, end: string | null): number | null {
  if (!end) return null;
  return Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000));
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function restLabel(seconds: number): string {
  if (seconds >= 120 && seconds % 60 === 0) return `${seconds / 60} min`;
  if (seconds >= 60 && seconds % 60 !== 0) return `${formatSeconds(seconds)}`;
  return `${seconds} s`;
}
