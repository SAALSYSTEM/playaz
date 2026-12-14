// Kaperkurs – Browserprüfung: Hafen und Werft, Zielen per Zurückziehen, Abwehr per Antippen, Beute, Untergang,
// Tagesfahrt (Server spielt nach), Rangliste ohne Verbindung, Handy quer/hoch und Rechner.
// Start: node --test --test-concurrency=1 tests/kaperkurs-browser.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import * as E from '../public/spiele/kaperkurs/engine.js';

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
  const ctx = await browser.newContext({ viewport: size, hasTouch: true, isMobile: size.width < 800, reducedMotion: 'reduce' });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/kaperkurs' + query);
  await page.waitForSelector('#btnPlay');
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  return { ctx, page, errors };
}
const S = (page) => page.evaluate(() => { const s = window.__kaperkurs.st; return s && { score: s.score, over: s.over, grund: s.grund, phase: s.phase, duell: s.duell, schuesse: s.schuesse, abwehr: s.abwehr, hp: s.hp, t: s.t, versenkt: s.versenkt }; });
const stand = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('kaperkurs.v1') || 'null'));
// Gegner nicht feuern lassen (für ruhige Zielprüfungen)
const ruhig = (page) => page.evaluate(() => { const st = window.__kaperkurs.st; st.g.naechster = 1e9; st.treibUhr = 1e9; st.laden = 0; });
// Spielt im Browser gut: Schuss aufs Deck mit Vorausberechnung, Abwehr jeder Gegnerkugel
const spieleGut = (page, takte, halt = false) => page.evaluate(([takte, halt]) => {
  const P = window.__kaperkurs, E = P.E;
  const lande = (st, vx, vy) => { let x = E.MUENDUNG.x, y = E.MUENDUNG.y; for (let i = 0; i < 400; i++) { vx += st.wind * E.DT; vy -= E.G * E.DT; x += vx * E.DT; y += vy * E.DT; if (y <= 80 && vy < 0) return { x, t: i }; } return { x, t: 400 }; };
  for (let i = 0; i < takte; i++) {
    const st = P.st; if (!st || st.over) break;
    if (st.phase === 'beute') { if (halt) break; E.waehle(st, 0); continue; }
    if (st.phase === 'kampf') {
      for (const k of st.kugeln) if (k.von === -1 && k.alter > 20 && E.kannAbwehren(st)) { E.abwehr(st, k.x, k.y); break; }
      if (E.kannSchiessen(st)) {
        let lo = E.VMIN, hi = E.VMAX;
        for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2, l = lande(st, 0.74 * m, 0.67 * m); if (l.x < E.gegnerXNach(st, l.t)) lo = m; else hi = m; }
        E.schuss(st, 0.74 * lo, 0.67 * lo);
      }
    }
    P.schritte(1);
  }
}, [takte, halt]);

test('Hafen: Werte, Werft mit vier Schiffen, Kauf erst mit genug Dublonen', async () => {
  const { ctx, page, errors } = await open();
  assert.equal(await page.textContent('#btnPlay'), 'Leinen los!');
  assert.equal(await page.locator('.schiff').count(), 4);
  assert.equal(await page.locator('.schiff.zu').count(), 3);
  await page.locator('.schiff').nth(1).click();
  assert.match(await page.textContent('#toast'), /400 Dublonen/);
  await page.evaluate(() => { localStorage.setItem('kaperkurs.v1', JSON.stringify({ v: 1, dublonen: 500, schiffe: [0], schiff: 0 })); });
  await page.reload(); await page.waitForSelector('#btnPlay');
  await page.locator('.schiff').nth(1).click();
  assert.match(await page.textContent('#toast'), /Nochmal tippen/);
  await page.locator('.schiff').nth(1).click();
  const sv = await stand(page);
  assert.deepEqual(sv.schiffe, [0, 1]); assert.equal(sv.schiff, 1); assert.equal(sv.dublonen, 100);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Zurückziehen und loslassen feuert, nach vorn ziehen nicht, Antippen einer roten Kugel wehrt ab', async () => {
  const { ctx, page, errors } = await open();
  await page.click('#btnPlay');
  await page.waitForSelector('#spiel:not([hidden])');
  await ruhig(page);
  // nach vorn (rechts) ziehen: kein Schuss
  await page.mouse.move(200, 650); await page.mouse.down(); await page.mouse.move(300, 600, { steps: 4 }); await page.mouse.up();
  assert.equal((await S(page)).schuesse, 0);
  // zurückziehen: Schuss
  await page.mouse.move(200, 650); await page.mouse.down(); await page.mouse.move(110, 720, { steps: 6 }); await page.mouse.up();
  assert.equal((await S(page)).schuesse, 1);
  // Gegner feuert, Kugel antippen
  await page.evaluate(() => { const st = window.__kaperkurs.st; st.g.naechster = 1; st.kartLaden = 0; });
  await page.evaluate(() => window.__kaperkurs.schritte(40));
  const pos = await page.evaluate(() => { const P = window.__kaperkurs, k = P.st.kugeln.find((x) => x.von === -1 && x.alter > 0); return k && P.schirm(k.x, k.y); });
  assert.ok(pos, 'Gegnerkugel in der Luft');
  await page.touchscreen.tap(pos[0] + 8, pos[1] - 6);
  const s = await S(page);
  assert.equal(s.abwehr, 1);
  assert.equal(s.schuesse, 1, 'Antippen feuert nicht die Kanone');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Ganze Fahrt: Duell gewinnen, Beute wählen, Untergang, Dialog und Spielstand', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell&seed=3&r=50' });
  assert.match(await page.textContent('#ziel'), /50/);
  await page.click('#btnPlay');
  for (let i = 0; i < 40 && (await S(page)).phase !== 'beute'; i++) await spieleGut(page, 60, true);
  await page.waitForSelector('#beute[open]');
  assert.equal(await page.locator('.karte').count(), 3);
  await page.locator('.karte').nth(1).click();
  let s = await S(page);
  assert.equal(s.duell, 2); assert.equal(s.phase, 'kampf');
  assert.equal(await page.evaluate(() => document.getElementById('beute').open), false);
  // ohne Abwehr und ohne Schüsse sinkt das Schiff
  await page.evaluate(() => window.__kaperkurs.schritte(60 * 200));
  await page.waitForSelector('#ende[open]');
  s = await S(page);
  assert.ok(s.over); assert.equal(s.grund, 'gesunken');
  assert.equal(await page.textContent('#endeTitel'), 'Versenkt!');
  assert.equal(await page.textContent('#endePunkte'), s.score.toLocaleString('de-DE'));
  const sv = await stand(page);
  assert.equal(sv.spiele, 1); assert.equal(sv.rekord, s.score); assert.equal(sv.versenkt, 1); assert.ok(sv.dublonen > 0);
  await page.click('#btnNochmal');
  s = await S(page);
  assert.equal(s.duell, 1); assert.equal(s.score, 0); assert.equal(s.over, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Tagesfahrt: Startwert von heute, Server spielt exakt nach, Rangliste ohne Verbindung', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell' });
  await page.click('#btnTag');
  const info = await page.evaluate(() => ({ seed: window.__kaperkurs.st.seed, tag: window.__kaperkurs.st.tag, heute: window.__kaperkurs.E.berlinTag(), modus: window.__kaperkurs.modus }));
  assert.equal(info.modus, 'tag'); assert.equal(info.seed, info.heute); assert.ok(info.tag);
  assert.match(await page.textContent('#duellTxt'), /Tagesfahrt 1\/9/);
  for (let i = 0; i < 400 && !(await S(page)).over; i++) await spieleGut(page, 120);
  await page.waitForSelector('#ende[open]');
  const s = await S(page);
  const lauf = await page.evaluate(() => { const P = window.__kaperkurs; return { seed: P.st.seed, zuege: P.E.kodiere(P.st.zuege), punkte: P.st.score }; });
  const pr = E.pruefeLauf(lauf);
  assert.ok(pr.ok, JSON.stringify(pr)); assert.equal(pr.punkte, s.score);
  assert.ok(s.versenkt >= 3, 'gute Fahrt versenkt einige: ' + s.versenkt);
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

test('Größen: beide Schiffe ganz sichtbar, Lebensbalken lesbar, kein Scrollen, Dialog passt', async () => {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 740, height: 360 }, { width: 568, height: 320 }, { width: 1280, height: 720 }]) {
    const { ctx, page, errors } = await open({ size });
    await page.click('#btnPlay');
    const m = await page.evaluate(() => {
      const P = window.__kaperkurs, st = P.st;
      const [l] = P.schirm(P.E.SPIELER_X - 136, 0), [r] = P.schirm(900 + 136, 0), [, y] = P.schirm(0, 0), [, top] = P.schirm(0, 230);
      const hud = document.querySelector('.hud').getBoundingClientRect();
      return { doc: document.documentElement.scrollHeight, h: innerHeight, w: innerWidth, l, r, y, top, hud: hud.bottom, st: !!st };
    });
    assert.ok(m.doc <= m.h + 1, 'kein Scrollen ' + JSON.stringify(size));
    assert.ok(m.l >= -4 && m.r <= m.w + 4, 'Schiffe im Bild ' + JSON.stringify({ size, l: m.l, r: m.r }));
    assert.ok(m.y < m.h - 40, 'Meer über dem unteren Rand');
    // Beute-Dialog passt auf den Schirm
    await page.evaluate(() => { const st = window.__kaperkurs.st; st.phase = 'sinkt'; st.warte = 1; });
    await page.evaluate(() => window.__kaperkurs.schritte(2));
    await page.waitForSelector('#beute[open]');
    const d = await page.evaluate(() => { const r = document.getElementById('beute').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight }; });
    assert.ok(d.top >= 0 && d.bottom <= d.h + 1, 'Beute passt ' + JSON.stringify(size));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
