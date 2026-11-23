export const hanoiTimeZone = 'Asia/Ho_Chi_Minh';

export function getHanoiDateKey(date = new Date()) {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: hanoiTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addCalendarDays(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatHanoiDate(dateKey, options) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: hanoiTimeZone,
    ...options,
  }).format(new Date(`${dateKey}T12:00:00.000Z`));
}

export function formatHanoiDateTime(value, options) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: hanoiTimeZone,
    ...options,
  }).format(new Date(value));
}
