export const UA = 'klosters-ride-dashboard/1.0';

export async function getJson(url, { retries = 1, retryMs = 8000, headers = {} } = {}) {
  let last;
  for (let i = 0; i <= retries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
    if (res.ok) return res.json();
    last = new Error(`${res.status} ${res.statusText} for ${new URL(url).host}${new URL(url).pathname}`);
    // 429 (rate limit) and 5xx are worth one more try; anything else is not.
    if (res.status !== 429 && res.status < 500) break;
    if (i < retries) await new Promise((r) => setTimeout(r, retryMs));
  }
  throw last;
}
