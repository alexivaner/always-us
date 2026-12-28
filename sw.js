'use strict';
// Unlocks the album in the browser. Everything on the server stays encrypted.
const ROOT = new URL('./', self.location).pathname, ALBUM = ROOT + 'album/';
let list, kept = null; const hot = new Map();
const key = () => new Promise((ok, no) => { const r = indexedDB.open('scrapbook', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, g = d.transaction('k').objectStore('k').get('key'); g.onsuccess = () => { d.close(); ok(g.result && g.result.key); }; g.onerror = () => no(g.error); }; });
const open = async (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
async function index(k, fresh) {
  if (list && !fresh) return list;
  const r = await fetch(ROOT + 'index.bin', { cache: 'no-store' }); if (!r.ok) throw new Error('index');
  const next = JSON.parse(new TextDecoder().decode(await open(k, await r.arrayBuffer())));
  if (fresh) (async () => { const c = await caches.open('scrapbook'), now = new Set(Object.values(next).map((f) => ROOT + 'f/' + f[0])); for (const q of await c.keys()) if (!now.has(new URL(q.url).pathname)) await c.delete(q); })().catch(() => {});
  return (list = next);
}
async function plain(k, f) {
  if (hot.has(f[0])) return hot.get(f[0]);
  const u = ROOT + 'f/' + f[0], c = await caches.open('scrapbook').catch(() => null); let r = c && await c.match(u);
  if (!r) { r = await fetch(u); if (!r.ok) throw new Error('file'); if (c) await c.put(u, r.clone()).catch(() => {}); }
  const b = await open(k, await r.arrayBuffer());
  if (/^(video|audio)/.test(f[1])) { hot.set(f[0], b); if (hot.size > 3) hot.delete(hot.keys().next().value); }
  return b;
}
async function answer(q, path) {
  try {
    const k = await key(); if (!k) return Response.redirect(ROOT, 302);
    const name = decodeURIComponent(path) || 'index.html', all = await index(k, name === 'index.html'), f = all[name];
    if (!f) return new Response('', { status: 404 });
    const b = await plain(k, f), h = { 'Content-Type': f[1], 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' }, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || '');
    if (!m || (!m[1] && !m[2])) return new Response(b, { headers: { ...h, 'Content-Length': String(b.byteLength) } });
    const n = b.byteLength, a = m[1] ? +m[1] : Math.max(0, n - m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    if (a >= n) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
    return new Response(b.slice(a, z + 1), { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${z}/${n}`, 'Content-Length': String(z + 1 - a) } });
  } catch (e) { return q.mode === 'navigate' ? new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:20px Georgia;padding:30px">The scrapbook can’t be reached. Check the internet connection, then reload.</p>', { status: 503, headers: { 'Content-Type': 'text/html' } }) : new Response('', { status: 503 }); }
}
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (u.origin === self.location.origin && u.pathname.startsWith(ALBUM)) e.respondWith(answer(e.request, u.pathname.slice(ALBUM.length))); });
