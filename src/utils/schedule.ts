import type { Doctor } from '../types';

/**
 * Doctor working hours and calendar helpers.
 * All labels are Uzbek (Latin). Week starts on Monday: Du, Se, Ch, Pa, Ju, Sh, Ya.
 */

export const UZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

/** Short weekday names in calendar column order (Monday first). */
export const UZ_WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/** Long weekday names indexed by JavaScript getDay() (0 = Yakshanba). */
export const UZ_WEEKDAY_LONG = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

/** Mon–Sat by default (JavaScript day numbers). */
export const DEFAULT_WORK_DAYS = [1, 2, 3, 4, 5, 6];

export function parseTime(value: string | undefined, fallback: string): number {
  const source = (value || fallback).trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(source);
  if (!match) return parseTime(fallback, '09:00');
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Working window of a doctor, with safe defaults for older cloud records. */
export function doctorWindow(doctor: Doctor): { start: number; end: number } {
  const start = parseTime(doctor.workStart, '09:00');
  const end = parseTime(doctor.workEnd, '17:00');
  return end > start ? { start, end } : { start, end: start + 8 * 60 };
}

/** Days when the doctor receives patients (0 = Yakshanba). */
export function doctorWorkDays(doctor: Doctor): number[] {
  const days = doctor.workDays;
  if (!Array.isArray(days) || days.length === 0) return DEFAULT_WORK_DAYS;
  return days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
}

/** True when the doctor does not work on that day (“Dam olish kuni”). */
export function isRestDay(doctor: Doctor, date: Date): boolean {
  return !doctorWorkDays(doctor).includes(date.getDay());
}

/** 30-minute slot list strictly inside the working hours (09:00–17:00 → …16:30). */
export function buildSlots(doctor: Doctor): string[] {
  const { start, end } = doctorWindow(doctor);
  const slots: string[] = [];
  for (let m = start; m + 30 <= end; m += 30) slots.push(formatTime(m));
  return slots;
}

/** Local date → YYYY-MM-DD (never UTC, so the day never shifts). */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD → local Date at 00:00. */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** “2026-12-12” → “12-dekabr, 2026” (Uzbek, Latin). */
export function formatDateUz(key: string | null | undefined): string {
  if (!key) return '—';
  const date = fromDateKey(key);
  if (Number.isNaN(date.getTime())) return key;
  return `${date.getDate()}-${UZ_MONTHS[date.getMonth()].toLowerCase()}, ${date.getFullYear()}`;
}

/** True for a day before today (past days are not bookable). */
export function isPastDay(date: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime() < today.getTime();
}

/** Days of the month aligned to a Monday-first grid; null = empty cell. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** “+998 90 123 45 67” mask for the phone input. */
export function formatUzPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('998')) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(
    Boolean,
  );
  return `+998${parts.length ? ` ${parts.join(' ')}` : ' '}`;
}

/** True when the phone holds the 9 local digits after +998. */
export function isPhoneComplete(phone: string): boolean {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('998')) digits = digits.slice(3);
  return digits.length === 9;
}
