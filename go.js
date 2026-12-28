'use strict';
const $ = (i) => document.getElementById(i), say = (t) => { $('m').textContent = t; }, un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let box = null; fetch('go.json', { cache: 'no-store' }).then((r) => r.json()).then((g) => { box = g.letters; $('l').hidden = !box; }).catch(() => {});
$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); $('b').disabled = true; $('o').hidden = true; say('Checking the password…');
  let k, g; try { [k, g] = await Promise.all(['key.json', 'go.json'].map(async (n) => (await fetch(n, { cache: 'no-store' })).json())); } catch (x) { say('The page can’t be reached. Check the internet connection and try again.'); $('b').disabled = false; return; }
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('p').value.normalize('NFC').trim()), 'PBKDF2', false, ['deriveBits']);
  const lock = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un(k.salt), iterations: k.rounds }, base, 256);
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(k.iv) }, await crypto.subtle.importKey('raw', lock, 'AES-GCM', false, ['decrypt']), un(k.key)); }
  catch (x) { say('That password doesn’t open it. Check capital letters and spaces, then try again.'); $('b').disabled = false; $('p').select(); return; }
  const t = box ? $('t').value.trim() : '';
  if (t) { // tried here, so a wrong key is noticed before it is published
    say('Checking the letterbox key…'); let c = 0;
    try { c = (await fetch('https://api.github.com/repos/' + box + '/contents/ready.txt', { method: 'PUT', headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ message: 'The letterbox is ready', content: btoa('ready') }) })).status; } catch (x) { /* c stays 0 */ }
    if (![200, 201, 409, 422].includes(c)) { say(c ? 'GitHub refuses that letterbox key. Check that you chose always-us-letters, and that “Contents” is “Read and write”.' : 'GitHub can’t be reached. Check the internet connection and try again.'); $('b').disabled = false; return; }
  }
  try {
    const all = new Uint8Array([...new Uint8Array(lock), ...new TextEncoder().encode(t)]);
    const pub = await crypto.subtle.importKey('spki', un(g.pub), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    $('c').value = 'AU2:' + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, all)))); $('o').hidden = false; $('p').value = $('t').value = ''; say('');
  } catch (x) { say('The code could not be made. Reload the page and try again.'); }
  $('b').disabled = false;
});
$('y').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('c').value); say('Copied. Now paste it in the chat with Claude.'); } catch (x) { $('c').select(); say('Press and hold the code to copy it.'); } });
