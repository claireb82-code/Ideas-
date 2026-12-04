// Time helpers. Everything the dashboard shows is in Europe/Zurich local time.
const TZ = 'Europe/Zurich';
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function parts(ms) {
  const p = {};
  for (const x of fmt.formatToParts(ms)) p[x.type] = x.value;
  return p;
}

/** UTC milliseconds -> local hour label "YYYY-MM-DDTHH". */
export function localHour(ms) {
  const p = parts(ms);
  return `${p.year}-${p.month}-${p.day}T${p.hour}`;
}

/** UTC milliseconds -> { date: "YYYY-MM-DD", hour: 0-23, minute: 0-59 } local. */
export function localParts(ms) {
  const p = parts(ms);
  return { date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, minute: +p.minute };
}

/** "YYYYMMDDHHMM" (UTC, MeteoSwiss) -> milliseconds. */
export function parseCompactUtc(s) {
  return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12));
}

export const todayLocal = (now = Date.now()) => localParts(now).date;

export function addDays(date, n) {
  const t = new Date(date + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** Local hour label for a date and hour, e.g. at("2026-12-04", 12) -> "2026-12-04T12". */
export const at = (date, hour) => `${date}T${String(hour).padStart(2, '0')}`;
