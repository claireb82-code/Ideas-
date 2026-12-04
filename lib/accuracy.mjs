// Accuracy log: each source's snowfall forecast is saved when issued (1 and 3 days ahead),
// then scored against the measured rise in snow depth at the SLF stations Madrisa (KLO2)
// and Gatschiefer (KLO3), end of local day to end of local day. Same idea as the old dashboard's log.
import { addDays } from './time.mjs';
import { STATIONS } from './slf.mjs';

export const LEADS = [1, 3];
export const emptyLog = () => ({ schema: 1, rows: [], hs_daily: {}, updated_at: null });

export function updateAccuracy(log, { sources, stations, today, nowIso }) {
  const acc = log && log.rows ? log : emptyLog();
  acc.hs_daily ||= {};

  // 1. remember complete days of snow depth from the station files
  for (const [code, st] of Object.entries(stations || {})) {
    acc.hs_daily[code] ||= {};
    Object.assign(acc.hs_daily[code], st.end_of_day_hs);
  }

  // 2. save today's forecasts for target days 1 and 3 days ahead (first one issued wins)
  const have = new Set(acc.rows.map((r) => r.id));
  for (const s of sources) {
    if (s.stale) continue;
    for (const lead of LEADS) {
      const date = addDays(today, lead);
      const day = s.days.find((d) => d.date === date);
      if (!day || day.snow_cm == null) continue;
      const id = `${date}-snow-${s.id}-L${lead}`;
      if (have.has(id)) continue;
      acc.rows.push({
        id, target_date: date, metric: 'Snowfall', unit: 'cm', source_id: s.id, source: s.label, elevation_m: s.elevation_m,
        lead_days: lead, forecast: day.snow_cm, estimated: /estimated/.test(s.basis?.snow || ''), forecast_issued: today,
        observed_min: null, observed_max: null, observed_mean: null,
        observed_source: 'SLF stations Madrisa and Gatschiefer: rise in snow depth', status: 'pending', note: '',
      });
    }
  }

  // 3. score what the stations can now tell us
  for (const row of acc.rows) {
    if (row.status !== 'pending' || row.target_date >= today) continue;
    const prev = addDays(row.target_date, -1);
    const rises = [];
    for (const st of STATIONS) {
      const a = acc.hs_daily[st.code]?.[prev], b = acc.hs_daily[st.code]?.[row.target_date];
      if (a != null && b != null) rises.push(Math.max(0, Math.round((b - a) * 10) / 10));
    }
    if (!rises.length) continue;
    row.observed_min = Math.min(...rises);
    row.observed_max = Math.max(...rises);
    row.observed_mean = Math.round((rises.reduce((x, y) => x + y, 0) / rises.length) * 10) / 10;
    row.status = 'scored';
    row.note = `Rise in snow depth ${rises.length === 2 ? 'at both stations' : 'at one station'}, end of day to end of day. Depth rise understates fresh snow because it settles.`;
  }
  acc.updated_at = nowIso;
  return acc;
}
