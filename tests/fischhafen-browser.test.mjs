// Fischhafen – Browserprüfung auf schmalem Handy und am Rechner: Startseite -> Kachel -> erster Fang und Verkauf,
// Laufen mit dem Finger, Ablauf Stapel -> Tresen -> Geld, Ausbauten bis zum zweiten Tresen, Spielstand nach dem Neuladen,
// Stummschaltung, Tastatur/Maus, Zurück zur Spieleauswahl. Eigener kleiner Static-Server (wie Cloudflare: /pfad -> pfad.html).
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.gif': 'image/gif', '.webmanifest': 'application/manifest+json' };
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
    browser = await chromium.launch({ executablePath: c });
  }
});
after(async () => { await browser?.close(); server?.close(); });

const HANDY = { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true };
async function kontext({ geraet = HANDY, save = null } = {}) {
  const ctx = await browser.newContext({ ...geraet, reducedMotion: 'reduce' });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route('**/assets/supabase*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('fischhafen.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  return ctx;
}
async function oeffne(ctx, query = '?schnell') {
  const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/spiele/fischhafen')) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/fischhafen' + query);
  await page.waitForSelector('body.ready');
  return { page, fehler };
}
const G = (page, f, a) => page.evaluate(f, a);
const ort = (page, n) => page.evaluate((x) => window.__fischhafen.ort(x), n);
const stand = (page) => G(page, () => JSON.parse(localStorage.getItem('fischhafen.v1') || 'null'));
// Mit dem Finger (Maus-Ziehen) zum Ort laufen: Finger auflegen, in Richtung Ziel ziehen, halten bis angekommen
async function laufe(page, name, ms = 15000) {
  const start = await ort(page, 'spieler');
  const vh = page.viewportSize().height, vw = page.viewportSize().width;
  const x0 = Math.min(Math.max(start.x, 80), vw - 80), y0 = Math.min(Math.max(start.y, 140), vh - 80);
  await page.mouse.move(x0, y0); await page.mouse.down();
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const p = await ort(page, 'spieler'), z = await ort(page, name), dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy);
    if (d < 10) break;
    await page.mouse.move(x0 + dx / d * 40, y0 + dy / d * 40);
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  const p = await ort(page, 'spieler'), z = await ort(page, name);
  assert.ok(Math.hypot(z.x - p.x, z.y - p.y) < 20, 'nicht angekommen bei ' + name);
}

test('Startseite -> Kachel -> mit dem Finger zur Winde laufen, erster Fang unter 10 s, ohne Scrollen', async () => {
  const ctx = await kontext(); const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto(base + '/');
  const kachel = page.locator('#neu .kachel[data-slug="fischhafen"] a');
  assert.equal(await kachel.count(), 1, 'Kachel im Neu-Block');
  await kachel.click();
  await page.waitForURL(/\/spiele\/fischhafen$/);
  await page.waitForSelector('body.ready');
  const t0 = Date.now();
  const masse = await G(page, () => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  assert.ok(masse.sh <= masse.ih && masse.sw <= masse.iw, JSON.stringify(masse));
  for (const n of ['winde', 'angeln', 'stapel', 'abgabe0', 'geld0', 'ausbau']) { const p = await ort(page, n); assert.ok(p.x > 0 && p.x < 360 && p.y > 60 && p.y < 640, n + ' sichtbar: ' + JSON.stringify(p)); }
  await laufe(page, 'angeln');
  assert.notEqual(await G(page, () => window.__fischhafen.g.winde.phase), 'bereit', 'Netz fliegt');
  await page.waitForFunction(() => window.__fischhafen.g.stapel >= 4, null, { timeout: 10000 });
  assert.ok((Date.now() - t0) / 1000 < 10, 'erster Fang nach ' + (Date.now() - t0) / 1000 + ' s');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Ablauf wie in der Vorlage: Stapel aufnehmen, zum Tresen bringen, Gäste zahlen, Geld einsammeln', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  await laufe(page, 'angeln');
  await page.waitForFunction(() => window.__fischhafen.g.winde.phase === 'bereit' && window.__fischhafen.g.stapel >= 4, null, { timeout: 10000 });
  await laufe(page, 'stapel');
  await page.waitForFunction(() => window.__fischhafen.g.spieler.korb >= 4);
  await laufe(page, 'abgabe0');
  await page.waitForFunction(() => window.__fischhafen.g.spieler.korb === 0);
  await page.waitForFunction(() => window.__fischhafen.g.theken[0].geld >= 4, null, { timeout: 10000 });
  await laufe(page, 'geld0');
  await page.waitForFunction(() => window.__fischhafen.g.muenzen >= 4 && window.__fischhafen.gezeigt >= 4, null, { timeout: 5000 });
  assert.equal(await page.textContent('#muenzen'), String(await G(page, () => window.__fischhafen.g.muenzen)));
  await page.waitForTimeout(1800);
  assert.ok((await stand(page)).muenzen >= 4, 'gespeichert');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Ausbauten über die Bodenfelder, Tor öffnet zweiten Tresen, Kamera folgt, Neuladen behält alles', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  await G(page, () => { window.__fischhafen.bot = true; });
  await page.waitForFunction(() => window.__fischhafen.g.aus.tor1, null, { timeout: 90000 });
  const g = await G(page, () => ({ aus: window.__fischhafen.g.aus }));
  assert.ok(g.aus.netz && g.aus.band && g.aus.tor1);
  await page.waitForFunction(() => window.__fischhafen.g.theken[1].geld > 0 || window.__fischhafen.g.verkauft > 0 && window.__fischhafen.g.spieler.y > 720, null, { timeout: 30000 });
  await G(page, () => { window.__fischhafen.bot = false; });
  await page.waitForTimeout(1800);
  const vorher = await G(page, () => ({ m: window.__fischhafen.g.muenzen, aus: window.__fischhafen.g.aus }));
  await page.reload(); await page.waitForSelector('body.ready');
  const nachher = await G(page, () => ({ m: window.__fischhafen.g.muenzen, aus: window.__fischhafen.g.aus }));
  assert.deepEqual(nachher.aus, vorher.aus);
  assert.equal(nachher.m, vorher.m);
  // zum zweiten Tresen laufen: die Kamera scrollt mit
  await laufe(page, 'abgabe1', 20000);
  const p = await ort(page, 'spieler');
  assert.ok(p.y > 100 && p.y < 640, 'Pinguin bleibt im Bild: ' + JSON.stringify(p));
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Hintergrundlied und Stummschaltung, bleibt nach dem Neuladen', async () => {
  const ctx = await kontext(); const { page } = await oeffne(ctx);
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'false');
  assert.equal(await G(page, () => document.getElementById('musik').paused), true, 'Lied startet erst mit der ersten Eingabe');
  await laufe(page, 'stapel');
  await page.waitForFunction(() => !document.getElementById('musik').paused, null, { timeout: 5000 });
  await page.waitForFunction(() => window.__fischhafen.aufnahmen === 3, null, { timeout: 5000 });
  const vor = await ort(page, 'spieler');
  await page.tap('#btnTon');
  assert.equal(await G(page, () => document.getElementById('musik').paused), true, 'Stumm hält das Lied an');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  await page.waitForTimeout(300);
  const nach = await ort(page, 'spieler');
  assert.ok(Math.hypot(nach.x - vor.x, nach.y - vor.y) < 2, 'Ton-Knopf bewegt den Pinguin nicht');
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  await ctx.close();
});

test('Rechner: Pfeiltasten laufen, Maus ziehen läuft, Zurück zur Spieleauswahl', async () => {
  const ctx = await kontext({ geraet: { viewport: { width: 1280, height: 800 } } });
  const { page, fehler } = await oeffne(ctx);
  const a = await G(page, () => ({ ...window.__fischhafen.g.spieler }));
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__fischhafen.g.spieler.y < 418, null, { timeout: 8000 });
  await page.keyboard.up('ArrowUp'); await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__fischhafen.g.winde.phase !== 'bereit', null, { timeout: 8000 });
  await page.keyboard.up('ArrowLeft');
  const b = await G(page, () => ({ ...window.__fischhafen.g.spieler }));
  assert.ok(b.x < a.x && b.y < a.y, 'mit Pfeiltasten zur Winde gelaufen');
  await laufe(page, 'stapel');
  await page.keyboard.press('m');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  await page.click('a.pz-home');
  await page.waitForURL(base + '/');
  assert.ok(await page.locator('.kachel[data-slug="fischhafen"]').count() > 0);
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Metadaten: eigener Titel, Beschreibung, absolute Vorschaubilder für Open Graph und X', async () => {
  const html = readFileSync(join(ROOT, 'spiele/fischhafen.html'), 'utf8');
  const meta = (k) => (html.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`)) || [])[1];
  assert.match(html, /<title>Fischhafen[^<]*<\/title>/);
  assert.ok(meta('description').length > 60);
  for (const k of ['og:image', 'twitter:image']) assert.equal(meta(k), 'https://playsaal.com/bilder/fischhafen-og.jpg?v=1');
  assert.equal(meta('og:url'), 'https://playsaal.com/spiele/fischhafen');
  assert.equal(meta('twitter:card'), 'summary_large_image');
  assert.ok(existsSync(join(ROOT, 'bilder/fischhafen-og.jpg')) && existsSync(join(ROOT, 'bilder/fischhafen.webp')));
});
