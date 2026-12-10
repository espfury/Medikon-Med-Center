const MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

const WORK_START = 8;
const WORK_END = 20;

/** Adds lab working hours (08:00–20:00, Sunday closed) to a start time. */
export function addLabHours(start: Date, hours: number): Date {
  const d = new Date(start);
  let remaining = hours;

  if (remaining <= 0.5) return d; // instant diagnostics (UTT) — result at once

  let guard = 0;
  while (remaining > 0 && guard < 60) {
    guard += 1;
    if (d.getDay() === 0) {
      d.setDate(d.getDate() + 1);
      d.setHours(WORK_START, 0, 0, 0);
      continue;
    }
    const h = d.getHours() + d.getMinutes() / 60;
    if (h < WORK_START) {
      d.setHours(WORK_START, 0, 0, 0);
      continue;
    }
    if (h >= WORK_END) {
      d.setDate(d.getDate() + 1);
      d.setHours(WORK_START, 0, 0, 0);
      continue;
    }
    const available = WORK_END - h;
    if (remaining <= available) {
      d.setMinutes(d.getMinutes() + Math.round(remaining * 60));
      return d;
    }
    remaining -= available;
    d.setDate(d.getDate() + 1);
    d.setHours(WORK_START, 0, 0, 0);
  }
  return d;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatReady(date: Date, from: Date = new Date()): string {
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const tomorrow = new Date(from);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (sameDay(date, from)) return `Bugun soat ${time}`;
  if (sameDay(date, tomorrow)) return `Ertaga soat ${time}`;
  return `${date.getDate()}-${MONTHS[date.getMonth()]}, soat ${time}`;
}

export function toLocalInput(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}
