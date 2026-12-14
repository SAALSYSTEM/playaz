// Rote Welle – Browserprüfung: Menü, Ampel per Tipp, Spiel bis Stau/Zusammenstoß, Tagesverkehr (Server-Nachspielen),
// Rangliste ohne Verbindung, Handy- und Rechnergrößen. Eigener kleiner Static-Server (wie Cloudflare: /pfad -> pfad.html).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import * as E from '../public/spiele/rote-welle/engine.js';

const ROOT = new URL('../public/', import.meta.url).pathname;
function ladePlaywright() {
  const req = createRequire(import.meta.url);
  try { return req('playwright'); } catch (e) {}
  const g = execSync('npm root -g').toString().trim();
  try { return req(join(g, 'playwright')); } catch (e) {}
  return req('/opt/npm-tools/node_modules/playwright');
}
const { chromium } = ladePlaywright();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
let server, browser, base;

before(async () => {
  server = createServer((req, res) => {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let f = join(ROOT, p);
    if (existsSync(f + '.html') && (!existsSync(f) || statSync(f).isDirectory())) f += '.html';
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  try { browser = await chromium.launch(); } catch (e) {
    const dir = '/opt/pw-browsers', c = existsSync(dir) ? readdirSync(dir).filter((d) => d.startsWith('chromium-')).map((d) => join(dir, d, 'chrome-linux/chrome')).find(existsSync) : null;
    browser = await chromium.launch({ executablePath: c });
  }
});
after(async () => { await browser?.close(); server?.close(); });

async function open({ size = { width: 390, height: 780 }, query = '?schnell&seed=5' } = {}) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: true, isMobile: size.width < 600, reducedMotion: 'reduce' });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/rote-welle' + query);
  await page.waitForSelector('#btnPlay');
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  return { ctx, page, errors };
}
const S = (page) => page.evaluate(() => { const s = window.__rotewelle.st; return s && { score: s.score, over: s.over, grund: s.grund, gruen: s.gruen.slice(), t: s.t, n: s.autos.length }; });
const stand = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('rotewelle.v1') || 'null'));
// Spielt im Browser mit der guten Strategie (Achsen im Wechsel, Gegenverkehr bei Linksabbiegern rot)
const spieleGut = (page, sek) => page.evaluate((sek) => {
  const P = window.__rotewelle, E = P.E, OPP = [1, 0, 3, 2];
  for (let i = 0; i < sek * 60 && !P.st.over; i++) {
    const st = P.st, per = 300, R = 90, p = st.t % (2 * per + 2 * R);
    const achse = p < per ? 0 : p < per + R ? -1 : p < 2 * per + R ? 1 : -1;
    const soll = [false, false, false, false];
    if (achse >= 0) {
      const [a, b] = achse === 0 ? [0, 1] : [2, 3]; soll[a] = soll[b] = true;
      for (const x of [a, b]) for (const c of st.autos) { const f = c.s + c.l / 2, h = E.WEG_BIS_HALT[c.a]; if (c.a === x && c.wende === 2 && f > h - 220 && c.s - c.l / 2 < h + 420) soll[OPP[x]] = false; }
      if (!soll[a] && !soll[b]) soll[a] = true;
    }
    for (let a = 0; a < 4; a++) if (st.gruen[a] !== soll[a]) P.schalten(a);
    P.schritte(1);
  }
}, sek);

test('Menü, Ampel per Tipp auf die Straße umschalten', async () => {
  const { ctx, page, errors } = await open();
  assert.equal(await page.textContent('#btnPlay'), "Los geht's!");
  await page.click('#btnPlay');
  await page.waitForSelector('#spiel:not([hidden])');
  assert.deepEqual((await S(page)).gruen, [true, true, false, false]);
  // Tipp unten auf die Straße -> Zufahrt von unten wird rot; Tipp links -> Zufahrt von links wird grün
  const pos = await page.evaluate(() => { const P = window.__rotewelle, cv = document.getElementById('cv').getBoundingClientRect(); return { w: cv.width, h: cv.height }; });
  await page.touchscreen.tap(pos.w / 2 + 30, pos.h * 0.85);
  await page.touchscreen.tap(pos.w * 0.08, pos.h * 0.55);
  assert.deepEqual((await S(page)).gruen, [false, true, true, false]);
  assert.equal(await page.evaluate(() => window.__rotewelle.zufahrtBei(innerWidth - 5, innerHeight * 0.52)), 3);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Ganze Runde bis Stau oder Zusammenstoß: Dialog, Rekord, Statistik', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell&seed=2&r=5' });
  assert.match(await page.textContent('#ziel'), /5/);
  await page.click('#btnPlay');
  await page.evaluate(() => window.__rotewelle.schritte(60 * 60));
  await page.waitForSelector('#ende[open]');
  const s = await S(page);
  assert.ok(s.over && (s.grund === 'stau' || s.grund === 'crash'));
  assert.match(await page.textContent('#endeTitel'), /Stau|Gekracht/);
  assert.equal(await page.textContent('#endePunkte'), s.score.toLocaleString('de-DE'));
  const sv = await stand(page);
  assert.equal(sv.spiele, 1); assert.equal(sv.rekord, s.score);
  await page.click('#btnNochmal');
  assert.equal((await S(page)).t, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Tagesverkehr: Autos von heute, Uhr, Server spielt exakt nach, Rangliste ohne Verbindung', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell' });
  await page.click('#btnTag');
  const info = await page.evaluate(() => ({ seed: window.__rotewelle.st.seed, limit: window.__rotewelle.st.limit, heute: window.__rotewelle.E.berlinTag(), modus: window.__rotewelle.modus }));
  assert.equal(info.modus, 'tag'); assert.equal(info.seed, info.heute); assert.equal(info.limit, 60 * 60 * 15);
  assert.equal(await page.textContent('#rekord'), '15:00');
  await spieleGut(page, 900);
  await page.waitForSelector('#ende[open]');
  const s = await S(page);
  const lauf = await page.evaluate(() => { const P = window.__rotewelle; return { seed: P.st.seed, zuege: P.E.kodiere(P.st.zuege), punkte: P.st.score }; });
  const pr = E.pruefeLauf(lauf);
  assert.ok(pr.ok, JSON.stringify(pr)); assert.equal(pr.punkte, s.score);
  assert.ok(s.score > 10, 'gute Strategie bringt Punkte: ' + s.score);
  assert.match(await page.textContent('#endeStatus'), /Tagesbestwert|gespeichert/);
  assert.equal((await stand(page)).tagBest, s.score);
  await page.click('#btnRangE');
  await page.waitForSelector('#rang[open]');
  assert.match(await page.textContent('#rListe'), /nicht erreichbar/);
  await page.click('#rZu'); await page.click('#btnZumMenu');
  assert.match(await page.textContent('#tagInfo'), /Bestwert heute/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Größen: Haltelinien und Ampeln sichtbar, kein Scrollen', async () => {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 720 }]) {
    const { ctx, page, errors } = await open({ size });
    await page.click('#btnPlay');
    const m = await page.evaluate(() => {
      const P = window.__rotewelle, cv = document.getElementById('cv');
      const r = cv.getBoundingClientRect();
      return { doc: document.documentElement.scrollHeight, h: innerHeight, w: innerWidth, cw: r.width };
    });
    assert.ok(m.doc <= m.h + 1, 'kein Scrollen');
    // Die vier Haltelinien liegen im sichtbaren Bereich unter der Kopfzeile
    const sicht = await page.evaluate(() => [[530, 1094], [410, 528], [200, 870], [740, 756]].map(([x, y]) => window.__rotewelle.schirm(x, y)).map(([x, y]) => x > 0 && x < innerWidth && y > 100 && y < innerHeight));
    assert.ok(sicht.every(Boolean));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
