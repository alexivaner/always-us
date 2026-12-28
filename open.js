'use strict';
const $ = (i) => document.getElementById(i), un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), say = (t) => { $('m').textContent = t; };
const db = () => new Promise((ok, no) => { const r = indexedDB.open('scrapbook', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const put = async (v) => { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('k', 'readwrite'); v ? t.objectStore('k').put(v, 'key') : t.objectStore('k').delete('key'); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); };
const get = async () => { const d = await db(); const v = await new Promise((ok, no) => { const r = d.transaction('k').objectStore('k').get('key'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); d.close(); return v; };
const worker = async () => { await navigator.serviceWorker.register('sw.js'); const r = await navigator.serviceWorker.ready; if (r.active.state !== 'activated') await new Promise((ok) => { r.active.addEventListener('statechange', (e) => { if (e.target.state === 'activated') ok(); }); }); };
const info = async () => { const r = await fetch('key.json', { cache: 'no-store' }); if (!r.ok) throw new Error('offline'); return r.json(); };
const good = !!(window.crypto && crypto.subtle && 'serviceWorker' in navigator && window.indexedDB);
(async () => {
  if (!good) { $('b').disabled = true; say('This browser can’t open the scrapbook. Open this page in Safari or Chrome, not inside another app and not in a private window.'); return; }
  if (location.hash === '#lock') { await put(null); history.replaceState(null, '', location.pathname); say('Locked. The password is needed again on this device.'); return; }
  try { const have = await get(); if (have && have.id === (await info()).id) { await worker(); location.replace('album/'); } } catch (e) { /* ask for the password */ }
})();
$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); if (!good) return; $('b').disabled = true; say('Opening…');
  let k; try { k = await info(); } catch (x) { say('The page can’t be reached. Check the internet connection and try again.'); $('b').disabled = false; return; }
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('p').value.normalize('NFC').trim()), 'PBKDF2', false, ['deriveKey']);
    const lock = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(k.salt), iterations: k.rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(k.iv) }, lock, un(k.key));
    await put({ id: k.id, key: await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']) });
  } catch (x) { say('That password doesn’t open it. Check capital letters and spaces, then try again.'); $('b').disabled = false; $('p').select(); return; }
  try { await worker(); location.replace('album/'); } catch (x) { say('This browser can’t open the scrapbook. Open this page in Safari or Chrome, not in a private window.'); $('b').disabled = false; }
});
