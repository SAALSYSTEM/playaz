// Plumpsglas – Browserprüfung: Menü, Zielen und Abwerfen per Finger, Spiel bis "Glas voll", Spielstand und Fortsetzen,
// Pause, Herausforderungs-Link, Handy-Größen ohne Scrollen. Eigener kleiner Static-Server (wie Cloudflare: /pfad -> pfad.html).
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

async function open({ size = { width: 360, height: 640 }, save = null, query = '?schnell&seed=5' } = {}) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('plumpsglas.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/plumpsglas' + query);
  await page.waitForSelector('#btnPlay');
  return { ctx, page, errors };
}
const S = (page) => page.evaluate(() => { const s = window.__plumps.st; return s && { score: s.score, n: s.bodies.length, over: s.over, drops: s.drops, best: s.best, held: s.held }; });
const stand = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('plumpsglas.v1') || 'null'));

test('Menü, Abwerfen per Finger: Tier fällt dort, wo der Finger losgelassen wird', async () => {
  const { ctx, page, errors } = await open();
  assert.equal(await page.textContent('#btnPlay'), "Los geht's!");
  assert.equal(await page.locator('#mKette .kugel').count(), 11);
  await page.click('#btnPlay');
  await page.waitForSelector('#spiel:not([hidden])');
  const box = await page.locator('#cv').boundingBox();
  // Finger rechts aufsetzen, nach links ziehen, loslassen
  await page.evaluate(() => window.__plumps.schritte(40));
  const cv = page.locator('#cv');
  await cv.dispatchEvent('pointerdown', { clientX: box.x + box.width * 0.8, clientY: box.y + box.height * 0.5, pointerId: 1, pointerType: 'touch', isPrimary: true });
  await cv.dispatchEvent('pointermove', { clientX: box.x + box.width * 0.25, clientY: box.y + box.height * 0.5, pointerId: 1, pointerType: 'touch', isPrimary: true });
  await cv.dispatchEvent('pointerup', { clientX: box.x + box.width * 0.25, clientY: box.y + box.height * 0.5, pointerId: 1, pointerType: 'touch', isPrimary: true });
  await page.evaluate(() => window.__plumps.schritte(2));
  const b = await page.evaluate(() => window.__plumps.st.bodies.map((x) => x.x));
  assert.equal(b.length, 1);
  assert.ok(b[0] > 40 && b[0] < 140, 'links gelandet: ' + b[0]);
  assert.equal((await stand(page)).lauf.drops, 1, 'laufendes Glas gespeichert');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Ganzes Spiel bis "Glas voll": Dialog, Rekord, Statistik, Herausfordern-Text', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell&seed=3&r=50&t=4' });
  assert.match(await page.textContent('#ziel'), /50/);
  await page.click('#btnPlay');
  for (let i = 0; i < 400 && !(await S(page)).over; i++) {
    await page.evaluate((i) => { const P = window.__plumps; P.zielen(180 + ((i % 3) - 1) * 8); P.abwerfen(); P.schritte(31); }, i);
  }
  await page.waitForSelector('#ende[open]');
  const s = await S(page);
  assert.ok(s.over);
  assert.equal(await page.textContent('#endePunkte'), s.score.toLocaleString('de-DE'));
  assert.match(await page.textContent('#endeText'), /Du bist bis zu/);
  assert.match(await page.textContent('#endeText'), /Herausforderung geschafft|bis zur Herausforderung/);
  const sv = await stand(page);
  assert.equal(sv.spiele, 1); assert.equal(sv.rekord, s.score); assert.equal(sv.lauf, null); assert.ok(sv.best >= s.best);
  await page.click('#btnNochmal');
  assert.equal((await S(page)).n, 0);
  assert.equal(await page.textContent('#rekord'), s.score.toLocaleString('de-DE'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Neu laden: laufendes Glas wird fortgesetzt; Pause und Neues Spiel', async () => {
  const { ctx, page, errors } = await open();
  await page.click('#btnPlay');
  for (let i = 0; i < 12; i++) await page.evaluate((i) => { const P = window.__plumps; P.zielen(40 + i * 25); P.abwerfen(); P.schritte(40); }, i);
  const vorher = await S(page);
  await page.click('#btnPause');
  assert.ok(await page.locator('#pause[open]').count());
  await page.reload(); await page.waitForSelector('#btnPlay');
  assert.match(await page.textContent('#btnPlay'), /Weiterspielen/);
  assert.equal(await page.isVisible('#btnNeu'), true);
  await page.click('#btnPlay');
  const nachher = await S(page);
  assert.equal(nachher.n, vorher.n); assert.equal(nachher.score, vorher.score); assert.equal(nachher.drops, vorher.drops);
  await page.click('#btnPause'); await page.click('#btnNeuP');
  assert.equal((await S(page)).n, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Kaputter Spielstand stört nicht', async () => {
  const { ctx, page, errors } = await open({ save: { v: 1, rekord: 'x', lauf: { v: 1, bodies: [[1, 2, 3]] } } });
  assert.equal(await page.textContent('#btnPlay'), "Los geht's!");
  await page.click('#btnPlay');
  assert.equal((await S(page)).n, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Handy-Größen: alles sichtbar ohne Scrollen, Glas passt ganz auf den Schirm', async () => {
  for (const size of [{ width: 320, height: 568 }, { width: 375, height: 667 }, { width: 414, height: 896 }, { width: 1280, height: 720 }]) {
    const { ctx, page, errors } = await open({ size });
    await page.click('#btnPlay');
    const m = await page.evaluate(() => {
      const r = (id) => document.getElementById(id).getBoundingClientRect();
      return { doc: document.documentElement.scrollHeight, h: innerHeight, cv: r('cv'), kette: r('kette'), hud: document.querySelector('.hud').getBoundingClientRect() };
    });
    assert.ok(m.doc <= m.h + 1, `${size.width}x${size.height}: kein Scrollen`);
    assert.ok(m.kette.bottom <= m.h + 1 && m.hud.top >= 0, `${size.width}x${size.height}: Leiste und Kette sichtbar`);
    assert.ok(m.cv.height > 250, `${size.width}x${size.height}: Glas groß genug (${m.cv.height})`);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
