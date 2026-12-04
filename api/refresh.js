// Daily refresh, called by the Vercel cron in vercel.json (about 05:30 UTC = 06:30 or 07:30 Zurich).
// Throttled so a stray visit cannot hammer the public data providers.
import { refresh } from '../lib/refresh.mjs';
import { blobStore } from '../lib/store.mjs';

export const config = { maxDuration: 60 };

const MIN_GAP_CRON_MS = 10 * 60e3;
const MIN_GAP_OTHER_MS = 6 * 3600e3;

export async function GET(request) {
  const ua = request.headers.get('user-agent') || '';
  const isCron = ua.includes('vercel-cron');
  const prev = await blobStore.readJson('latest.json').catch(() => null);
  const age = prev ? Date.now() - Date.parse(prev.generated_at) : Infinity;
  if (age < (isCron ? MIN_GAP_CRON_MS : MIN_GAP_OTHER_MS)) {
    return Response.json({ ok: true, skipped: true, reason: 'refreshed recently', generated_at: prev.generated_at });
  }
  const lines = [];
  const { latest } = await refresh({ store: blobStore, log: (l) => lines.push(l) });
  return Response.json({ ok: true, generated_at: latest.generated_at, sources: latest.sources.length, errors: latest.errors, log: lines });
}
