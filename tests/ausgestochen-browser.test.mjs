// Ausgestochen! – Browserprüfung auf schmalem Handy: Startseite -> Kachel -> Menü, Teig mit dem Finger ausrollen, Form schieben, drehen und ausstechen, Ofen, Verzieren,
// Dose, Karte, Spielstand nach dem Neuladen, Kneten, Naschkatze, Tagesteig mit Herausforderung per Link, Album, Pause, viele Bildschirmgrößen. Eigener kleiner Static-Server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const ROOT = new URL('../public/', import.meta.url).pathname;
function ladePlaywright() {
  const req = createRequire(import.meta.url);
  try { return req('playwright'); } catch (e) {}
  const g = execSync('npm root -g').toString().trim();
  try { return req(join(g, 'playwright')); } catch (e) {}
  return req('/opt/npm-tools/node_modules/playwright');
}
const { chromium } = ladePlaywright();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
let server, browser, base;

before(async () => {
  server = createServer((req, res) => {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let f = join(ROOT, p);
    if (p === '/' || p === '') f = join(ROOT, 'index.html');
    if (existsSync(f + '.html') && (!existsSync(f) || statSync(f).isDirectory())) f += '.html';
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  try { browser = await chromium.launch(); } catch (e) {
    const dir = '/opt/pw-browsers', c = existsSync(dir) ? readdirSync(dir).filter((d) => d.startsWith('chromium-')).map((d) => join(dir, d, 'chrome-linux/chrome')).find(existsSync) : null;
    browser = await chromium.launch({ executablePath: c || '/usr/bin/google-chrome' });
  }
});
after(async () => { await browser?.close(); server?.close(); });

const LOESUNG = JSON.parse(readFileSync(new URL('ausgestochen-loesungen.json', import.meta.url), 'utf8'));

async function oeffne({ q = '?schnell', save = null, breite = 360, hoehe = 640 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, hasTouch: true, isMobile: true });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('ausgestochen.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  const page = await ctx.newPage(), fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/spiele/')) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/ausgestochen' + q); await page.waitForSelector('body.ready');
  return { ctx, page, fehler };
}
const passt = async (page) => { const m = await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]); assert.deepEqual(m, [true, true], 'nichts ragt hinaus'); };
const phase = (page, p) => page.waitForFunction((x) => window.__back.z.phase === x, p, { timeout: 15000 });
const frei = (page) => page.waitForFunction(() => { const s = window.__back.z.stech; return s && !s.drueckt && !window.__back.S.flug.length; }, null, { timeout: 15000 });
const beginne = async (page, m, n) => { await page.evaluate(([m, n]) => { window.__back.auto = true; window.__back.starte(m, n); }, [m, n]); await phase(page, 'stechen'); await page.evaluate(() => { window.__back.auto = false; }); };
// eine Form an ihren Platz setzen und ausstechen
const setze = async (page, [form, r, x, y, sorte]) => { await frei(page); await page.evaluate(([form, r, x, y, sorte]) => { const B = window.__back; B.waehle(form, sorte); B.drehe((r - B.z.stech.r + 36) % 24 - 12); B.schiebe(x, y); }, [form, r, x, y, sorte]); assert.equal(await page.evaluate(() => window.__back.z.stech.ok), true, form); await page.evaluate(() => window.__back.stechen()); };
const loese = async (page, n) => { await beginne(page, 'bestellung', n); for (const w of LOESUNG[n].wege) { await page.evaluate(() => { window.__back.z.katze = null; }); await setze(page, w); } await frei(page); assert.equal(await page.evaluate(() => window.__back.E.offen(window.__back.st)), 0); };
const backe = async (page) => { await page.click('#btnStich'); await phase(page, 'ofen'); await page.waitForFunction(() => { const o = window.__back.z.ofen; return o.laeuft && o.t >= o.w.gold + 0.1; }, null, { timeout: 20000, polling: 20 }); await page.evaluate(() => window.__back.raus()); await phase(page, 'deko'); };

test('Startseite -> Kachel -> Menü -> Teig mit dem Finger ausrollen -> Karte -> Form schieben, drehen, ausstechen', async () => {
  const { ctx, page, fehler } = await oeffne({ q: '' });
  await page.goto(base + '/'); const kachel = page.locator('#neu .kachel[data-slug="ausgestochen"] a'); assert.equal(await kachel.count(), 1);
  await kachel.click(); await page.waitForURL(/\/spiele\/ausgestochen$/); await page.waitForSelector('body.ready'); await passt(page); assert.match(await page.textContent('#startUnter'), /Bestellung 1/);
  await page.click('#btnStart'); await phase(page, 'rollen'); await page.waitForTimeout(600); const cdp = await ctx.newCDPSession(page), finger = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y]) => ({ x, y })) });
  for (let i = 0; i < 8 && await page.evaluate(() => window.__back.z.phase === 'rollen'); i++) { const a = i % 2 ? 420 : 200, b = i % 2 ? 200 : 420; await finger('touchStart', [[180, a]]); for (let k = 1; k <= 10; k++) { await finger('touchMove', [[180, a + (b - a) * k / 10]]); await page.waitForTimeout(16); } await finger('touchEnd', []); }
  await page.waitForSelector('#neu[open]'); assert.match(await page.textContent('#neuText'), /Ausstechen/); await page.click('#btnNeu'); await phase(page, 'stechen');
  const [, r, x, y] = LOESUNG[1].wege[0]; let d = await page.evaluate((r) => (r - window.__back.z.stech.r + 36) % 24 - 12, r); while (d) { await page.tap(d > 0 ? '#btnRechts' : '#btnLinks'); d += d > 0 ? -1 : 1; } assert.equal(await page.evaluate(() => window.__back.z.stech.r), r);
  const v = await page.evaluate(([x, y]) => { const B = window.__back, a = B.S.zuBild(B.z.stech.x, B.z.stech.y), b = B.S.zuBild(x, y); return [b[0] - a[0], b[1] - a[1]]; }, [x, y]); await finger('touchStart', [[180, 330]]); for (let k = 1; k <= 12; k++) { await finger('touchMove', [[180 + v[0] * k / 12, 330 + v[1] * k / 12]]); await page.waitForTimeout(16); } await finger('touchEnd', []);
  const s = await page.evaluate(() => [window.__back.z.stech.x, window.__back.z.stech.y, window.__back.z.stech.ok]); assert.ok(Math.hypot(s[0] - x, s[1] - y) < 4 && s[2], 'liegt richtig: ' + s); await page.tap('#btnStich'); await page.waitForFunction(() => window.__back.st.plaetze[0].da === 1, null, { timeout: 5000 });
  assert.equal(await page.textContent('#formen button b'), '2'); assert.deepEqual(fehler, []); await ctx.close();
});

test('Ganze Bestellung: ausstechen, goldgelb backen, verzieren, Dose, drei Sterne, neue Form, bleibt nach dem Neuladen', async () => {
  const { ctx, page, fehler } = await oeffne();
  await loese(page, 1); assert.match(await page.textContent('#btnStich'), /Ofen/); await backe(page); assert.equal(await page.evaluate(() => window.__back.backen), 'gold');
  const k = await page.evaluate(() => { const D = window.__back.D; return D.kekse.map((x) => D.punkt(x.x, x.y)); }); assert.equal(k.length, 3); await page.touchscreen.tap(...k[0]); assert.deepEqual(await page.evaluate(() => window.__back.D.ops.map((o) => o.a)), ['g'], 'antippen macht Guss');
  await page.mouse.move(k[1][0] - 30, k[1][1]); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(k[1][0] - 30 + i * 7, k[1][1] + (i % 2) * 8); await page.mouse.up(); assert.deepEqual(await page.evaluate(() => window.__back.D.ops.map((o) => o.a)), ['g', 's'], 'ziehen malt eine Linie');
  await page.click('#btnZurueck'); assert.equal(await page.evaluate(() => window.__back.D.ops.length), 1); await page.locator('#werkzeuge button.zu').first().click(); assert.match(await page.textContent('#toast'), /noch 8 Plätzchen/); await page.click('#btnWichtel'); assert.ok(await page.evaluate(() => window.__back.D.ops.length) > 2);
  await page.click('#btnFertig'); await page.waitForSelector('#ende[open]', { timeout: 15000 }); assert.equal(await page.locator('#endSterne li.an').count(), 3); assert.match(await page.textContent('#tuerText'), /Herz/); assert.match(await page.getAttribute('#endeFoto', 'src'), /^data:image\/jpeg/);
  await page.reload(); await page.waitForSelector('body.ready'); assert.match(await page.textContent('#startUnter'), /Bestellung 2/); assert.match(await page.textContent('#rang'), /3 Plätzchen/);
  await page.click('#btnBuch'); assert.equal(await page.locator('#seiten button').count(), 24); assert.equal(await page.locator('#seiten button:not([disabled])').count(), 2); await passt(page); await page.click('#buch .zurueck'); await page.click('#btnAlbum'); assert.equal(await page.locator('#fotos button').count(), 1);
  assert.deepEqual(fehler, []); await ctx.close();
});

test('Kneten kostet nur den dritten Stern, passt noch etwas, wird nachgefragt; zu früh aus dem Ofen ist blass', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: { 1: 7 } } });
  await beginne(page, 'bestellung', 2); assert.ok(await page.locator('#btnKneten').isDisabled()); await setze(page, LOESUNG[2].wege[0]); await frei(page); await page.click('#btnKneten'); assert.match(await page.textContent('#toast'), /noch mal tippen/); assert.equal(await page.evaluate(() => window.__back.z.phase), 'stechen');
  await page.evaluate(() => { window.__back.auto = true; }); await page.click('#btnKneten'); await page.waitForFunction(() => window.__back.st.runde === 2 && window.__back.z.phase === 'stechen', null, { timeout: 15000 }); assert.match(await page.textContent('#chip'), /2\. Teig/);
  for (let i = 0; i < 12 && await page.evaluate(() => window.__back.E.offen(window.__back.st)); i++) { await frei(page); const w = await page.evaluate(() => { const B = window.__back, m = B.E.nochMoeglich(B.st); return m && [m.form, m.r, m.x, m.y, 0]; }); if (w) await setze(page, w); else { await page.waitForFunction(() => window.__back.nichts); await page.evaluate(() => window.__back.knete()); await phase(page, 'stechen'); } await page.waitForTimeout(60); }
  await frei(page); await page.click('#btnStich'); await page.waitForFunction(() => window.__back.z.ofen?.laeuft && window.__back.z.ofen.t > 0.3, null, { timeout: 15000 }); await page.click('#btnRaus'); await phase(page, 'deko'); assert.equal(await page.evaluate(() => window.__back.backen), 'blass');
  await page.click('#btnFertig'); await page.waitForSelector('#ende[open]', { timeout: 15000 }); assert.equal(await page.locator('#endSterne li.an').count(), 1); assert.match(await page.textContent('#endSterne'), /zu blass/); await page.click('#btnNaechstes'); await page.waitForFunction(() => window.__back.st?.nr === 3); assert.deepEqual(fehler, []); await ctx.close();
});

test('Naschkatze: antippen verscheucht sie, sonst fehlt ein Plätzchen', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i + 1, 7])) } });
  await beginne(page, 'bestellung', 12); for (const w of LOESUNG[12].wege.slice(0, 2)) await setze(page, w); await frei(page); await page.evaluate(() => window.__back.katzeKommt()); await page.waitForFunction(() => window.__back.z.katze?.greif > 0.1, null, { timeout: 8000 });
  const o = await page.evaluate(() => window.__back.S.katzeOrt(window.__back.z.katze).kopf); await page.touchscreen.tap(Math.min(354, o.x), o.y); await page.waitForFunction(() => !window.__back.z.katze, null, { timeout: 5000 }); assert.equal(await page.evaluate(() => window.__back.E.offen(window.__back.st)), 4);
  await page.evaluate(() => window.__back.katzeKommt()); await page.waitForFunction(() => window.__back.E.offen(window.__back.st) === 5, null, { timeout: 9000 }); assert.deepEqual(fehler, []); await ctx.close();
});

test('Tagesteig mit Herausforderung per Link: zählen, Wichtel, Aufhören nur mit Nachfrage, Bestwert', async () => {
  const { ctx, page, fehler } = await oeffne({ q: '?schnell&t=20261224&p=2' });
  assert.match(await page.textContent('#ziel'), /mehr als 2 Glocken/); await page.evaluate(() => { window.__back.auto = true; }); await page.click('#ziel button'); await phase(page, 'stechen'); assert.ok(await page.locator('#formen').isHidden()); await page.waitForFunction(() => /Wichtel/.test(document.getElementById('chip').textContent), null, { timeout: 15000 });
  for (let i = 0; i < 3; i++) { await frei(page); await setze(page, await page.evaluate(() => { const B = window.__back, m = B.E.nochMoeglich(B.st); return [m.form, m.r, m.x, m.y, 0]; })); } await frei(page); assert.match(await page.textContent('#chip'), /Du: 3/);
  await page.click('#btnKneten'); assert.match(await page.textContent('#toast'), /Aufhören/); await page.click('#btnKneten'); await page.waitForSelector('#ende[open]', { timeout: 15000 }); assert.match(await page.textContent('#endeText'), /3 Glocken.*Herausforderung geschlagen/); assert.equal(await page.evaluate(() => window.__back.save.tage[20261224]), 3); assert.deepEqual(fehler, []); await ctx.close();
});

test('Finger bleibt nach dem Ausrollen liegen und wischt weiter: Form ist da und lässt sich danach schieben, auch wenn eine Karte aufging', async () => {
  for (const [q, karte] of [['?schnell', false], ['?schnell&karten', true]]) {
    const { ctx, page, fehler } = await oeffne({ q, save: { sterne: { 1: 7 }, gesehen: ['tag', 'stechen'] } }), cdp = await ctx.newCDPSession(page), finger = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y]) => ({ x, y })) });
    if (karte) await page.click('#btnStart'); else await page.click('#btnTag'); await phase(page, 'rollen'); await page.waitForTimeout(500);
    await finger('touchStart', [[180, 200]]); for (let i = 0; i < 70; i++) { await finger('touchMove', [[180, 320 + Math.sin(i / 4) * 140]]); await page.waitForTimeout(10); } await finger('touchEnd', []); await page.waitForFunction(() => window.__back.z.stech); if (karte) { await page.waitForSelector('#neu[open]'); await page.click('#btnNeu'); }
    const a = await page.evaluate(() => [window.__back.z.stech.x, window.__back.z.stech.y, window.__back.z.stech.ok]); assert.ok(Number.isFinite(a[0]) && Number.isFinite(a[1]) && a[2], 'Form liegt auf dem Teig: ' + a);
    await finger('touchStart', [[180, 330]]); for (let i = 1; i <= 10; i++) { await finger('touchMove', [[180 + i * 4, 330 - i * 3]]); await page.waitForTimeout(12); } await finger('touchEnd', []); const b = await page.evaluate(() => [window.__back.z.stech.x, window.__back.z.stech.y]); assert.ok(b[0] > a[0] + 15 && b[1] < a[1] - 10, `geschoben: ${a} -> ${b}`);
    assert.deepEqual(fehler, []); await ctx.close();
  }
});

test('Schokoteig, Tipp, Tastatur und Pause', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 7])) }, breite: 1100, hoehe: 760 });
  await beginne(page, 'bestellung', 13); assert.equal(await page.locator('#formen button').count(), 2); await page.keyboard.press('2'); await page.click('#btnTipp'); await page.waitForFunction(() => window.__back.z.tipp, null, { timeout: 15000 }); const t = await page.evaluate(() => { const B = window.__back, t = B.z.tipp; return [t.form, t.sorte, t.r === B.z.stech.r]; }); assert.deepEqual(t, ['herz', 2, true]);
  const r = await page.evaluate(() => window.__back.z.stech.r); await page.keyboard.press('e'); assert.equal(await page.evaluate(() => window.__back.z.stech.r), (r + 1) % 24); const x = await page.evaluate(() => window.__back.z.stech.x); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(250); await page.keyboard.up('ArrowRight'); assert.ok(await page.evaluate(() => window.__back.z.stech.x) > x + 5);
  await page.keyboard.press('p'); await page.waitForSelector('#pause[open]'); await page.click('#swMusik'); assert.equal(await page.evaluate(() => window.__back.save.musik), false); await page.click('#btnMenueP'); assert.equal(await page.evaluate(() => window.__back.ansicht), 'menu'); assert.deepEqual(fehler, []); await ctx.close();
});

test('Kleine und große Schirme: nichts ragt hinaus, Griffe und Teig überdecken sich nicht', async () => {
  for (const [breite, hoehe] of [[320, 568], [390, 844], [844, 390], [820, 1180], [1440, 900]]) {
    const { ctx, page, fehler } = await oeffne({ breite, hoehe }); await passt(page); const los = await page.locator('#btnStart').boundingBox(); assert.ok(los.x >= 0 && los.x + los.width <= breite && los.y + los.height <= hoehe, `${breite}×${hoehe} Menü`);
    await beginne(page, 'bestellung', 24); await passt(page); const F = await page.evaluate(() => window.__back.S.r.feld), B = await page.evaluate(() => window.__back.S.r.blech); for (const id of ['btnStich', 'btnLinks', 'btnRechts']) { const k = await page.locator('#' + id).boundingBox(); assert.ok(k.x >= 0 && k.x + k.width <= breite && k.y + k.height <= hoehe && (k.y >= F.y + F.h - 1 || k.x >= F.x + F.w - 1), `${breite}×${hoehe} ${id}`); }
    assert.ok(F.w > 200 && F.h > 200 && B.w > 90 && B.h > 60, `${breite}×${hoehe}: Teig ${Math.round(F.w)}×${Math.round(F.h)}, Blech ${Math.round(B.w)}×${Math.round(B.h)}`); assert.deepEqual(fehler, []); await ctx.close();
  }
});
