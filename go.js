'use strict';
const $ = (i) => document.getElementById(i), say = (t) => { $('m').textContent = t; }, un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); $('b').disabled = true; $('o').hidden = true; say('Checking the password…');
  let k, g; try { [k, g] = await Promise.all(['key.json', 'go.json'].map(async (n) => (await fetch(n, { cache: 'no-store' })).json())); } catch (x) { say('The page can’t be reached. Check the internet connection and try again.'); $('b').disabled = false; return; }
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('p').value.normalize('NFC').trim()), 'PBKDF2', false, ['deriveBits']);
  const lock = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un(k.salt), iterations: k.rounds }, base, 256);
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(k.iv) }, await crypto.subtle.importKey('raw', lock, 'AES-GCM', false, ['decrypt']), un(k.key)); }
  catch (x) { say('That password doesn’t open it. Check capital letters and spaces, then try again.'); $('b').disabled = false; $('p').select(); return; }
  try {
    const pub = await crypto.subtle.importKey('spki', un(g.pub), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    $('c').value = 'AU2:' + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, lock)))); $('o').hidden = false; $('p').value = ''; say('');
  } catch (x) { say('The code could not be made. Reload the page and try again.'); }
  $('b').disabled = false;
});
$('y').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('c').value); say('Copied. Now paste it in the chat with Claude.'); } catch (x) { $('c').select(); say('Press and hold the code to copy it.'); } });
