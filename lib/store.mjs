// Storage: Vercel Blob in production, a folder on disk for local testing.
import { put, list } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export const blobStore = {
  async readJson(name) {
    const { blobs } = await list({ prefix: name, limit: 5 });
    const b = blobs.find((x) => x.pathname === name);
    if (!b) return null;
    const res = await fetch(`${b.url}?t=${Date.now()}`);
    return res.ok ? res.json() : null;
  },
  async writeJson(name, obj) {
    await put(name, JSON.stringify(obj), {
      access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60,
    });
  },
};

export const fsStore = (dir) => ({
  async readJson(name) {
    try { return JSON.parse(await fs.readFile(path.join(dir, name), 'utf8')); } catch { return null; }
  },
  async writeJson(name, obj) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), JSON.stringify(obj));
  },
});
