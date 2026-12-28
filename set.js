'use strict';
const $ = (i) => document.getElementById(i), say = (t) => { $('m').textContent = t; }, un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// the lock page's form, with a second field, a "show" box and a place for the code
const el = (n, o, css) => { const x = Object.assign(document.createElement(n), o); x.style.cssText = css || ''; return x; };
const q = $('p').cloneNode(); q.id = 'q'; const v = el('input', { type: 'checkbox', id: 'v' }, 'width:22px;min-height:22px;margin:0'), show = el('label', {}, 'display:flex;align-items:center;gap:10px;margin-top:16px;min-height:44px');
show.append(v, 'Show what I type'); $('b').before(el('label', { htmlFor: 'q', textContent: 'The same password again' }), q, show);
$('f').before(el('p', { textContent: 'This is the password you will give Celine. What you type stays on this phone.' }));
const box = el('div', { id: 'o', hidden: true });
box.append(el('p', { textContent: 'Copy this code and paste it in the chat with Claude. Only your MacBook can use it.' }), el('textarea', { id: 'c', readOnly: true, rows: 6, ariaLabel: 'Code' }, 'width:100%;box-sizing:border-box;margin-top:12px;font:15px Menlo,monospace;color:inherit;background:#fffdf8;border:1.5px solid #a08466;padding:10px'), el('button', { id: 'y', type: 'button', textContent: 'Copy the code' }));
$('m').before(box);
v.addEventListener('change', () => { $('p').type = q.type = v.checked ? 'text' : 'password'; });
$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); const w = $('p').value.normalize('NFC').trim(); $('o').hidden = true;
  if (w.length < 12) { say('That is too short. Use at least 12 characters. Four or five unrelated words work well.'); return; }
  if (w !== $('q').value.normalize('NFC').trim()) { say('The two passwords are different. Type them again.'); return; }
  $('b').disabled = true; say('Making the code…');
  try {
    const k = await (await fetch('set.json', { cache: 'no-store' })).json(), salt = crypto.getRandomValues(new Uint8Array(16));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(w), 'PBKDF2', false, ['deriveBits']);
    const lock = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: k.rounds }, base, 256));
    const pub = await crypto.subtle.importKey('spki', un(k.pub), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, new Uint8Array([...salt, ...lock])));
    $('c').value = 'AU1:' + btoa(String.fromCharCode(...sealed)); $('o').hidden = false; $('p').value = $('q').value = ''; say('Write your password down now. Nobody can recover it.');
  } catch (x) { say('The code could not be made. Check the internet connection, reload the page and try again.'); }
  $('b').disabled = false;
});
$('y').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('c').value); say('Copied. Now paste it in the chat with Claude, and write your password down.'); } catch (x) { $('c').select(); say('Press and hold the code to copy it.'); } });
