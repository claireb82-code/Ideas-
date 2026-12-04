// Ride-day score (0-100) and type of day. Ported from the old dashboard's "rideplan"
// calc (see README "How the score is worked out"). The inputs are the same ideas,
// but each source is scored on its own numbers: there is no master forecast.
import { snowWindows } from './series.mjs';

const r1 = (v) => Math.round(v * 10) / 10;

export function rate({ fresh, older, during, sun, hi, wind, gust }) {
  const recent = fresh + older;
  const windy = (wind != null && wind >= 25) || (gust != null && gust >= 40);
  const calm = wind != null && wind <= 5 && (gust == null || gust <= 10);
  let type;
  if (windy) type = 'Windy day';
  else if (during >= 10) type = 'Storm day';
  else if (recent >= 5 && sun >= 0.6 && during < 1) type = 'Bluebird powder';
  else if (fresh >= 5) type = 'Powder day (cloudy)';
  else if (during >= 1) type = 'Snowy day';
  else if (sun >= 0.6 && hi <= 2) type = 'Bluebird';
  else if (hi >= 3) type = 'Mild and soft';
  else if (sun < 0.4) type = 'Grey day';
  else type = 'Mixed light';
  const snowBonus = during >= 10 ? -12 : during >= 1 ? 6 : 0;
  let score = 50
    + Math.min(fresh, 15) * 2
    + Math.min(older, 10)
    + (sun - 0.5) * 36
    + snowBonus
    + (type === 'Bluebird powder' ? 14 : 0)
    - (windy ? 15 : 0)
    - (hi > 3 ? (hi - 3) * 2 : 0);
  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, type, windy, wind_label: windy ? 'Windy' : calm ? 'Calm' : 'Light' };
}

/** Add a `ride` object to each daily row of a source. Needs snow, sun and a high. */
export function addRide(s, rows) {
  for (const row of rows) {
    if (row.sun_pct == null || row.tmax_c == null) { row.ride = null; continue; }
    const w = snowWindows(s, row.date);
    if (w.fresh.n === 0 && w.during.n === 0) { row.ride = null; continue; }
    const fresh = w.fresh.total, older = w.older.total, during = w.during.total;
    const out = rate({ fresh, older, during, sun: row.sun_pct / 100, hi: row.tmax_c, wind: row.wind_kmh, gust: row.gust_kmh });
    row.ride = {
      ...out,
      fresh_cm: r1(fresh), older_cm: r1(older), during_cm: r1(during),
      // The look-back windows start the evening before and may run past the first hours we hold.
      partial: w.fresh.partial || w.older.partial,
    };
  }
  return rows;
}
