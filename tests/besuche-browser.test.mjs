// Besuchermessung im Browser: Die Seiten laufen unter https://playsaal.com aus ./public (abgefangen, kein Netz), Supabase ist eine Attrappe.
// Eingeschaltet wird nur im Test (AN = true im ausgelieferten Skript). Start: node --test --test-concurrency=1 tests/besuche-browser.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const PUB = join(dirname(fileURLToPath(import.meta.url)), '../public');
let pw; try { pw = await import('playwright'); } catch (e) { pw = await import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'playwright/index.mjs')).href); }
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const KERN = ['Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'];
let browser; before(async () => { browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); }); after(() => browser.close());

async function neu({ an = true, host = 'playsaal.com', init, webdriver = false, antwort } = {}) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: KERN[0] });
  const m = [], alt = [], fremd = [], fehler = [];
  if (!webdriver) await c.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  if (init) await c.addInitScript(init);
  await c.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname.endsWith('.supabase.co')) {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.request().method() === 'POST') { const fn = u.pathname.split('/').pop(), b = r.request().postDataJSON(); if (fn === 'besuch_melden') m.push(b); else alt.push([fn, b]); const x = antwort && antwort(fn, b); if (x !== undefined) return r.fulfill({ headers: cors, json: x }); }
      return r.fulfill({ status: r.request().method() === 'OPTIONS' ? 200 : 404, headers: cors, json: {} });
    }
    if (u.hostname !== host) { if (u.hostname.endsWith('.beispiel')) return r.fulfill({ contentType: 'text/html', body: `<a id="l" href="https://${host}${u.searchParams.get('z') || '/'}">x</a>` }); fremd.push(u.href); return r.abort(); }
    let f = join(PUB, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html'; if (!extname(f)) f += '.html';
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    let body = readFileSync(f);
    if (an && u.pathname === '/assets/besuche.js') { const t = body.toString().replace('const AN = false;', 'const AN = true;'); assert.ok(t.includes('AN = true')); body = t; }
    return r.fulfill({ contentType: TYP[extname(f)] || 'application/octet-stream', body });
  });
  const p = await c.newPage(); p.on('pageerror', (e) => fehler.push(e.message));
  const auf = async (pfad, o) => { await p.goto(`https://${host}${pfad}`, { waitUntil: 'load', ...o }); await p.waitForTimeout(150); };
  return { c, p, m, alt, fremd, fehler, auf, arten: () => m.map((x) => x.p_art + ':' + x.p_seite) };
}
const tipp = (p) => p.touchscreen.tap(200, 420);

test('ausgeliefert ist die Messung aus: keine Meldung, auch nicht nach dem Spielen', async () => {
  assert.match(readFileSync(join(PUB, 'assets/besuche.js'), 'utf8'), /const AN = false;/);
  const s = await neu({ an: false }); await s.auf('/'); await s.auf('/spiele/punktlandung'); await tipp(s.p); await s.p.waitForTimeout(300);
  assert.equal(s.m.length, 0); await s.c.close();
});
test('jede Spielseite, Startseite, Themen und Ratgeber binden das Skript genau einmal ein', () => {
  for (const f of ['index.html', 'kinderspiele.html', 'spiele-zu-zweit.html', 'whatsapp-spiele.html', ...readdirSync(join(PUB, 'spiele')).filter((x) => x.endsWith('.html')).map((x) => 'spiele/' + x), ...readdirSync(join(PUB, 'tipps')).map((x) => 'tipps/' + x)]) {
    const h = readFileSync(join(PUB, f), 'utf8'); assert.equal(h.split('/assets/besuche.js').length, 2, f); assert.equal(h.split('playsaal-config.js').length, 2, f + ' Konfiguration');
  }
});
test('10 und 60 aktive Sekunden: je einmal, Pausen und Hintergrund zählen nicht, bloßes Öffnen auch nicht', async () => {
  const s = await neu(); await s.p.clock.install(); await s.auf('/spiele/punktlandung');
  assert.deepEqual(s.arten(), ['aufruf:punktlandung']); await s.p.clock.runFor(70000); assert.equal(s.m.length, 1, 'ohne Eingabe kein Start');
  await tipp(s.p); await s.p.clock.runFor(8000); assert.deepEqual(s.arten().slice(1), ['start:punktlandung']);
  const sicht = (v) => s.p.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await sicht('hidden'); await s.p.clock.runFor(60000); assert.equal(s.m.length, 2, 'Hintergrundtab zählt nicht');
  await sicht('visible'); await s.p.clock.runFor(60000); assert.equal(s.m.length, 2, 'ohne neue Eingabe keine Zeit');
  await tipp(s.p); await s.p.clock.runFor(3000); assert.equal(s.arten()[2], 'a10:punktlandung');
  for (let i = 0; i < 4; i++) { await tipp(s.p); await s.p.clock.runFor(10000); } assert.equal(s.m.length, 3, 'noch keine 60 Sekunden');
  for (let i = 0; i < 3; i++) { await tipp(s.p); await s.p.clock.runFor(10000); }
  assert.deepEqual(s.arten(), ['aufruf', 'start', 'a10', 'a60'].map((x) => x + ':punktlandung')); await s.c.close();
});
test('Pause über 15 Sekunden: nur die ersten 15 zählen', async () => {
  const s = await neu(); await s.p.clock.install(); await s.auf('/spiele/punktlandung'); await tipp(s.p); await s.p.clock.runFor(300000);
  assert.deepEqual(s.arten(), ['aufruf', 'start', 'a10'].map((x) => x + ':punktlandung')); await s.c.close();
});
test('Herkunft: Gruppen statt Adressen', async () => {
  const faelle = [['https://www.google.de/', '/', 'google'], ['https://www.google.com/', '/spiele/glibber?utm_source=x1', 'google'], ['https://www.bing.com/', '/', 'bing'], ['https://duckduckgo.com/', '/', 'suche'], ['https://chatgpt.com/', '/kinderspiele', 'ki'], ['', '/?utm_source=chatgpt.com', 'ki'], ['https://gemini.google.com/', '/', 'ki'], ['https://www.perplexity.ai/', '/', 'ki'],
    ['https://l.instagram.com/', '/', 'social'], ['https://t.co/', '/', 'social'], ['https://web.whatsapp.com/', '/spiele/kopfgleich?c=abc', 'einladung'], ['', '/spiele/plumpsglas?r=12', 'einladung'], ['', '/?r=12', 'direkt'], ['', '/spiele/plumpsglas?fbclid=1', 'direkt'], ['https://elternblog.beispiel/', '/', 'andere'], ['https://mail.google.com/', '/', 'andere'], ['https://notgoogle.com/', '/', 'andere'], ['https://playsaal.com/', '/spiele/glibber', 'intern'], ['', '/', 'direkt']];
  for (const [ref, pfad, soll] of faelle) {
    const s = await neu({ init: `Object.defineProperty(Document.prototype,'referrer',{get:()=>${JSON.stringify(ref)}})` }); await s.auf(pfad);
    assert.equal(s.m[0]?.p_quelle, soll, ref + ' ' + pfad); assert.deepEqual(Object.keys(s.m[0]).sort(), ['p_art', 'p_quelle', 'p_seite']); await s.c.close();
  }
});
test('Ausschlüsse: eigenes Gerät, Testmodus, DNT, GPC, automatischer Browser, Vorschau, Admin und Rechtstexte', async () => {
  const faelle = [{ init: "localStorage.setItem('playsaal.nichtzaehlen','1')" }, { init: "Object.defineProperty(Navigator.prototype,'doNotTrack',{get:()=>'1'})" }, { init: "Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true})" }, { webdriver: true }, { host: 'seo-playaz.cf-922.workers.dev' }];
  for (const f of faelle) { const s = await neu(f); await s.auf('/'); await s.auf('/spiele/punktlandung'); await tipp(s.p); await s.p.waitForTimeout(100); assert.equal(s.m.length, 0, JSON.stringify(f)); await s.c.close(); }
  const s = await neu(); await s.auf('/?playsaal-test'); for (const x of ['/admin', '/konto', '/datenschutz', '/impressum']) await s.auf(x); assert.equal(s.m.length, 0); await s.c.close();
});
test('Klick auf einen Link ist kein Spielstart; Meldung stört das Spiel auch bei Ausfall nicht', async () => {
  const s = await neu(); await s.auf('/spiele/kopfgleich'); const a = s.p.locator('.mehr-spiele a').first(); await a.scrollIntoViewIfNeeded(); await a.click(); await s.p.waitForTimeout(300);
  assert.ok(!s.arten().some((x) => x.startsWith('start:kopfgleich'))); assert.deepEqual(s.fehler, []); await s.c.close();
});
test('Bestehende Spielstatistik meldet unverändert; Riffbande ist jetzt dabei und bleibt spielbar', async () => {
  for (const an of [false, true]) for (const g of ['punktlandung', 'riffbande']) {
    const s = await neu({ an }); await s.p.clock.install(); await s.auf('/spiele/' + g); await tipp(s.p); await s.p.clock.runFor(2000);
    for (let i = 0; i < 40 && !s.alt.some((x) => x[0] === 'statistik_melden'); i++) await new Promise((r) => setTimeout(r, 50)); // Netzaufruf läuft in echter Zeit
    // die Attrappe läuft ohne webdriver-Kennzeichen, daher p_test = false wie bei echten Besuchern
    const st = s.alt.filter((x) => x[0] === 'statistik_melden'); assert.equal(st.length, 1, g); assert.equal(st[0][1].p_game, g); assert.deepEqual(st[0][1].p_events, [{ k: 'start', r: 'p' }]);
    if (g === 'riffbande') { assert.ok(await s.p.locator('#playsaal-ui .tab').isVisible()); assert.deepEqual(s.fehler, []); await s.p.screenshot({ path: '/tmp/riffbande-tab.png' }); }
    await s.c.close();
  }
});

const HEUTE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
const tag = (n) => { const d = new Date(HEUTE + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
async function admin(daten) {
  const s = await neu({ antwort: (fn, b) => (fn === 'admin_besuche' ? daten(b) : fn === 'ist_admin' ? true : undefined) });
  await s.auf('/admin'); // Anmeldung wird hier nicht geprüft (macht die Datenbank), nur die Darstellung
  await s.p.evaluate(() => { document.getElementById('laden').hidden = document.getElementById('login').hidden = true; document.getElementById('inhalt').hidden = false; });
  await s.p.click('[data-tab="besucher"]'); await s.p.waitForTimeout(300); return s;
}
const antw = (b, o = {}) => { const n = b.p_tage, i = Math.round((new Date(HEUTE) - new Date(b.p_bis)) / 864e5);
  return { von: tag(i + n - 1), bis: b.p_bis, vor_von: tag(i + 2 * n - 1), vor_bis: tag(i + n), heute: HEUTE, beginn: tag(90),
    summe: { aufrufe: 400, starts: 100, laeufe10: 75, laeufe60: 40, besucher: 140, aktiv10: 70, aktiv60: 35 }, vorher: { aufrufe: 300, starts: 80, laeufe10: 40, laeufe60: 20, besucher: 100, aktiv10: 40, aktiv60: 20 },
    quellen: [{ quelle: 'google', besucher: 90, aktiv10: 45, aktiv60: 30, vorher: 50 }, { quelle: 'direkt', besucher: 50, aktiv10: 25, aktiv60: 5, vorher: 50 }],
    spiele: [{ spiel: 'riffbande', aufrufe: 50, starts: 20, laeufe10: 15, besucher: 40, aktiv10: 10, aktiv60: 5, vorher: 4 }], tage: [{ day: b.p_bis, aufrufe: 60, besucher: 20, aktiv10: 10, aktiv60: 5 }], ...o }; };
test('Admin: Kennzahlen, Kennzeichnung summierter Tagesbesucher, Vergleich und Geräteausschluss', async () => {
  const s = await admin((b) => antw(b)); const t = () => s.p.textContent('[data-bereich="besucher"]');
  let x = await t(); assert.match(x, /140Summierte Tagesbesucher\+40 \(\+40 %\) zur Vorperiode/); assert.match(x, /20Ø Tagesbesucher/); assert.match(x, /50 %Conversion ab 10 Sek\.\+10 Punkte/); assert.match(x, /25 %Conversion ab 60 Sek\./); assert.match(x, /25 %Abbruchquote−25 Punkte/); assert.match(x, /Google90504530/); assert.match(x, /Riffbande/);
  await s.p.screenshot({ path: '/tmp/admin-besucher.png', fullPage: true }); assert.ok(await s.p.evaluate(() => document.documentElement.scrollWidth) <= 390);
  await s.p.click('[data-btage="1"]'); await s.p.waitForTimeout(200); x = await s.p.textContent('#besZahlen'); assert.match(x, /140Tagesbesucher/); assert.doesNotMatch(x, /ummiert/);
  await s.p.fill('#besBis', HEUTE); await s.p.waitForTimeout(200); assert.match(await s.p.textContent('#besZeit'), /laufende Tag ist unvollständig/); assert.doesNotMatch(await s.p.textContent('#besZahlen'), /Vorperiode/);
  await s.p.click('#besFlag'); assert.equal(await s.p.evaluate(() => localStorage.getItem('playsaal.nichtzaehlen')), '1'); assert.match(await s.p.textContent('#besGeraet'), /nicht mitgezählt/);
  await s.auf('/'); assert.equal(s.m.length, 0); await s.c.close();
});
test('Admin: kleine Vorperiode ohne Prozent, unvollständige ohne Vergleich, fehlende Einrichtung verständlich', async () => {
  let s = await admin((b) => antw(b, { vorher: { aufrufe: 5, starts: 2, laeufe10: 1, laeufe60: 0, besucher: 2, aktiv10: 1, aktiv60: 0 } })); assert.match(await s.p.textContent('#besZahlen'), /\+138 zur Vorperiode/); await s.c.close();
  s = await admin((b) => antw(b, { beginn: tag(9) })); assert.match(await s.p.textContent('#besZeit'), /Kein vollständiger Vergleichszeitraum/); assert.doesNotMatch(await s.p.textContent('#besZahlen'), /Vorperiode/); await s.c.close();
  s = await admin(() => undefined); assert.match(await s.p.textContent('#besZeit'), /nicht eingerichtet/); assert.deepEqual(s.fehler, []); await s.c.close();
});
test('Datenschutz-Entwurf: Knopf schließt das Gerät aus und nimmt es zurück', async () => {
  const s = await neu(); await s.auf('/datenschutz');
  const html = readFileSync(join(PUB, '../docs/besuchermessung/datenschutz-entwurf.html'), 'utf8').replace(/<script.*?<\/script>/s, '');
  await s.p.evaluate((h) => document.querySelector('main').insertAdjacentHTML('beforeend', h), html); await s.p.addScriptTag({ url: '/assets/besuche.js' });
  const k = s.p.locator('[data-besuche-knopf]'); await k.click(); assert.match(await k.textContent(), /wieder mitzählen/); await s.auf('/'); assert.equal(s.m.length, 0);
  await s.p.evaluate(() => window.PlaySaalBesuche.ausschliessen(false)); await s.auf('/'); assert.equal(s.m.length, 1); await s.c.close();
});
