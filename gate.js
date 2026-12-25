// The app itself is stored encrypted (app.bin). This page asks for access, then opens it with the key that was accepted for this device.
(() => {
  // Installing: the browser's own prompt when it has one, and a full copy of the files for use without internet.
  const PWA = window.coachPWA = {
    ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), android: /Android/.test(navigator.userAgent),
    app: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, prompt: null, mb: 0, onready: null,
    async install() { const e = this.prompt; if (!e) return null; this.prompt = null; e.prompt(); return (await e.userChoice).outcome === 'accepted'; },
    async full() { try { return localStorage['coach-full'] === ver.v; } catch (_) { return false; } },
    async download(step) {
      const box = await caches.open('coach'), all = ver.files; let n = 0;
      const one = async f => { const u = new URL(f, location.href).href; if (!await box.match(u)) { const r = await fetch(f); if (!r.ok) throw Error('net'); if (!await box.match(u)) await box.put(u, r); } step(++n / all.length); };
      const todo = [...all]; await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await one(todo.shift()); }));
      try { const css = document.querySelector('link[href*="googleapis.com/css2"]').href, r = await fetch(css); await box.put(css, r.clone()); for (const [, u] of (await r.text()).matchAll(/url\((https:[^)]+)\)/g)) if (!await box.match(u)) await box.put(u, await fetch(u)); } catch (_) {}
      try { localStorage['coach-full'] = ver.v; } catch (_) {} navigator.storage?.persist?.().catch(() => {});
    } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.prompt = e; PWA.onready?.(); }); addEventListener('appinstalled', () => { PWA.prompt = null; PWA.app = true; PWA.onready?.(); });
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  // A new version replaces only what changed; the rest stays on the device.
  async function refresh() {
    let was = {}; try { was = JSON.parse(localStorage['coach-ver'] || '{}'); } catch (_) {} if (was.v === ver.v || !window.caches) return;
    const box = await caches.open('coach'), full = localStorage['coach-full'] === was.v && was.v; for (const r of await box.keys()) { const p = new URL(r.url).pathname; if (/app\.bin$/.test(p) || (/\/audio\//.test(p) && was.a !== ver.a) || (/\/py\//.test(p) && was.p !== ver.p)) await box.delete(r); }
    localStorage['coach-ver'] = JSON.stringify({ v: ver.v, a: ver.a, p: ver.p }); if (full) PWA.download(() => {}).catch(() => {});
  }
  const T = {
    fr: { t: 'Mon coach Python', p: 'Cette application est privée. Demande l\'accès à Anas : lui seul peut l\'accepter.', n: 'Ton nom', go: 'Préparer ma demande', s1: 'Envoie ta demande à Anas, puis attends sa réponse. Il te renverra un lien à ouvrir sur ce même appareil.', wa: 'Envoyer avec WhatsApp', cp: 'Copier la demande', ok: 'Demande copiée', re: 'Changer le nom', ios: 'Sur iPhone et iPad : pour avoir l\'icône sur ton écran, touche d\'abord Partager, puis « Sur l\'écran d\'accueil ». Ouvre ensuite l\'app avec son icône et fais ta demande là.', s2: 'Envoie ta demande à Anas. Quand il répond, copie son message, puis colle-le ci-dessous, dans cette app.', have: 'J\'ai déjà reçu une réponse', paste: 'Colle ici le message ou le lien reçu', open: 'Ouvrir l\'application', load: 'Ouverture…', bad: 'Ce lien ne correspond pas à cet appareil. Ouvre-le dans le navigateur où tu as fait la demande, ou envoie une nouvelle demande.', old: 'Ton accès n\'est plus valable. Envoie une nouvelle demande.', net: 'Le chargement a échoué. Vérifie la connexion, puis recharge la page.', store: 'Ce navigateur bloque la mémoire du site. Quitte la navigation privée, puis réessaie.', msg: 'Bonjour Anas, je voudrais accéder à « Mon coach Python ». Mon nom : ' },
    en: { t: 'My Python coach', p: 'This app is private. Ask Anas for access: only he can accept.', n: 'Your name', go: 'Prepare my request', s1: 'Send your request to Anas, then wait for his reply. He will send you a link to open on this same device.', wa: 'Send with WhatsApp', cp: 'Copy the request', ok: 'Request copied', re: 'Change the name', ios: 'On iPhone and iPad: to get the icon on your screen, first tap Share, then "Add to Home Screen". Then open the app from its icon and make your request there.', s2: 'Send your request to Anas. When he replies, copy his message, then paste it below, inside this app.', have: 'I already got a reply', paste: 'Paste the message or link you received', open: 'Open the app', load: 'Opening…', bad: 'This link does not match this device. Open it in the browser where you made the request, or send a new request.', old: 'Your access is no longer valid. Send a new request.', net: 'Loading failed. Check your connection, then reload the page.', store: 'This browser blocks site storage. Leave private browsing, then try again.', msg: 'Hello Anas, I would like access to "My Python coach". My name: ' },
    ar: { t: 'مدرّبي لبايثون', p: 'هذا التطبيق خاص. اطلب الوصول من أنس، فهو وحده من يقبل.', n: 'اسمك', go: 'تحضير طلبي', s1: 'أرسل طلبك إلى أنس ثم انتظر رده. سيرسل لك رابطًا تفتحه على هذا الجهاز نفسه.', wa: 'إرسال عبر واتساب', cp: 'نسخ الطلب', ok: 'تم نسخ الطلب', re: 'تغيير الاسم', ios: 'على iPhone وiPad: لتظهر الأيقونة على شاشتك، المس أولًا «مشاركة» ثم «إضافة إلى الشاشة الرئيسية». بعدها افتح التطبيق من أيقونته وأرسل طلبك من هناك.', s2: 'أرسل طلبك إلى أنس. عندما يرد، انسخ رسالته ثم ألصقها في الأسفل داخل هذا التطبيق.', have: 'وصلني الرد', paste: 'ألصق هنا الرسالة أو الرابط الذي وصلك', open: 'فتح التطبيق', load: 'جارٍ الفتح…', bad: 'هذا الرابط لا يخص هذا الجهاز. افتحه في المتصفح الذي أرسلت منه الطلب، أو أرسل طلبًا جديدًا.', old: 'لم يعد وصولك صالحًا. أرسل طلبًا جديدًا.', net: 'تعذّر التحميل. تحقق من الاتصال ثم أعد تحميل الصفحة.', store: 'هذا المتصفح يمنع التخزين. اخرج من التصفح الخاص ثم حاول مجددًا.', msg: 'مرحبًا أنس، أريد الوصول إلى «مدرّبي لبايثون». اسمي: ' } };
  const box = document.getElementById('gate'), $ = s => box.querySelector(s), C = crypto.subtle;
  let lang = 'fr', dev, ver; try { lang = JSON.parse(localStorage['pycoach-ui'] || '{}').lang || navigator.language.slice(0, 2); } catch (_) {} if (!T[lang]) lang = 'fr';
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const base = () => new Promise((ok, no) => { const r = indexedDB.open('pycoach-key', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (k, v) => { const d = await base(); return new Promise((ok, no) => { const x = d.transaction('k', v === undefined ? 'readonly' : 'readwrite'), s = x.objectStore('k'), r = v === undefined ? s.get(k) : s.put(v, k); x.oncomplete = () => { d.close(); ok(r.result); }; x.onerror = x.onabort = () => { d.close(); no(x.error); }; }); };
  // reply = one-time public key (65) + iv (12) + the content key, readable only with this device's private key
  async function unwrap(code) {
    const a = un(code), pub = await C.importKey('raw', a.slice(0, 65), { name: 'ECDH', namedCurve: 'P-256' }, false, []), bits = await C.deriveBits({ name: 'ECDH', public: pub }, dev.priv, 256);
    const h = await C.importKey('raw', bits, 'HKDF', false, ['deriveKey']), k = await C.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: new TextEncoder().encode('mon-coach-python') }, h, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return C.importKey('raw', await C.decrypt({ name: 'AES-GCM', iv: a.slice(65, 77) }, k, a.slice(77)), 'AES-GCM', false, ['decrypt']);
  }
  const plain = async (key, buf) => C.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  const get = async f => { const r = await fetch(f); if (!r.ok) throw Error('net'); return r.arrayBuffer(); };
  async function openApp(key) {
    let bin; try { bin = await get('app.bin?' + ver.v); } catch (_) { throw Error('net'); }
    const zip = await plain(key, bin), app = JSON.parse(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    const f0 = window.fetch.bind(window);
    window.fetch = async (u, o) => { const m = /^audio\/(.+)\.mp3$/.exec(u); if (!m) return f0(u, o); const r = await f0('audio/' + m[1] + '.bin'); return r.ok ? new Response(await plain(key, await r.arrayBuffer())) : r; };
    document.getElementById('gateCss').remove(); try { localStorage['pycoach-ui'] = JSON.stringify({ ...JSON.parse(localStorage['pycoach-ui'] || '{}'), lang }); } catch (_) {}
    const s = document.createElement('style'); s.textContent = app.css; document.head.append(s);
    document.body.innerHTML = app.body; for (const j of app.js) { const e = document.createElement('script'); e.textContent = j; document.body.append(e); }
    navigator.storage?.persist?.().catch(() => {});
  }
  const say = k => { const e = $('.err'); if (e) e.textContent = T[lang][k]; };
  async function accept(text) {
    const m = /ok=([\w-]{120,})/.exec(text) || /([\w-]{160,})/.exec(text); if (!m) return say('bad');
    let key; try { key = await unwrap(m[1]); await openApp(key); } catch (e) { return draw(e.message === 'net' ? 'net' : 'bad'); }
    await kv('access', key); history.replaceState(null, '', location.pathname + '#path');
  }
  const request = name => T[lang].msg + name + '\n\nMCP1.' + b64(new TextEncoder().encode(name)) + '.' + dev.pub;
  function draw(err) {
    const x = T[lang], name = dev.name; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = x.t;
    box.innerHTML = `<div class="l">${[['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']].map(([k, n]) => `<button type="button" data-l="${k}" aria-pressed="${k === lang}">${n}</button>`).join('')}</div><img src="logo.svg" alt=""><h1>${x.t}</h1><p>${x.p}</p><p class="err" role="alert">${err ? x[err] : ''}</p>` +
      (name ? `<div class="step"><p>${PWA.ios && PWA.app ? x.s2 : x.s1}</p><a class="b m" target="_blank" rel="noopener">${x.wa}</a><button type="button" id="cp">${x.cp}</button><button type="button" id="re">${x.re}</button></div>` : `<form id="f"><label for="n">${x.n}</label><input id="n" maxlength="40" autocomplete="name" required><button class="m">${x.go}</button></form>`) +
      `${PWA.ios && !PWA.app ? `<p class="tip">${x.ios}</p>` : ''}<details ${err === 'bad' || (PWA.ios && PWA.app && name) ? 'open' : ''}><summary>${x.have}</summary><form id="g"><label for="r">${x.paste}</label><input id="r" dir="ltr" autocomplete="off"><button class="m">${x.open}</button></form></details>`;
    $('.l').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { lang = b.dataset.l; draw(err); } };
    $('#g').onsubmit = e => { e.preventDefault(); accept($('#r').value); };
    if (name) { $('a.b').href = 'https://wa.me/?text=' + encodeURIComponent(request(name)); $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(request(name)); $('#cp').textContent = x.ok; } catch (_) {} }; $('#re').onclick = () => { dev.name = ''; draw(); }; }
    else $('#f').onsubmit = async e => { e.preventDefault(); const n = $('#n').value.trim(); if (!n) return; dev.name = n; try { await kv('device', dev); } catch (_) {} draw(); };
  }
  (async () => {
    box.innerHTML = `<img src="logo.svg" alt=""><p>${T[lang].load}</p>`;
    try { ver = JSON.parse(new TextDecoder().decode(await get('version.json?' + Date.now()))); } catch (_) { box.innerHTML += `<p class="err">${T[lang].net}</p>`; return; }
    try { await refresh(); } catch (_) {} PWA.mb = ver.mb;
    let key;
    try {
      dev = await kv('device'); key = await kv('access');
      if (!dev) { const p = await C.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); dev = { priv: p.privateKey, pub: b64(await C.exportKey('raw', p.publicKey)), name: '' }; await kv('device', dev); }
    } catch (_) { box.innerHTML += `<p class="err">${T[lang].store}</p>`; return; }
    const m = /ok=([\w-]+)/.exec(location.hash); if (m) return accept(location.hash);
    if (!key) return draw();
    try { return await openApp(key); } catch (e) { if (e.message === 'net') return draw('net'); }
    // The key was changed: people who are still accepted find their new key here.
    try { const w = JSON.parse(new TextDecoder().decode(await get('keys.json?' + ver.v)))[dev.pub.slice(0, 24)]; key = await unwrap(w); await openApp(key); await kv('access', key); } catch (_) { draw('old'); }
  })();
  addEventListener('hashchange', () => { if (box.isConnected && /ok=/.test(location.hash)) accept(location.hash); });
})();
