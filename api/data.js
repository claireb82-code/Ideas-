// Read-only data for the page: GET /api/data (latest forecasts) or /api/data?part=accuracy (accuracy log).
import { blobStore } from '../lib/store.mjs';

export async function GET(request) {
  const part = new URL(request.url).searchParams.get('part');
  const name = part === 'accuracy' ? 'accuracy_log.json' : 'latest.json';
  const data = await blobStore.readJson(name);
  if (!data) return Response.json({ empty: true }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } });
}
