// Glibber – Browserprüfung auf schmalem Handy und am Rechner: Startseite -> Kachel -> Menü -> Spiel,
// Ziehen mit dem Finger bewegt den Glibber, Fressen und Wachsen, Stufenleiste, Spielstand nach dem Neuladen, Riesen-Glibber mit neuer Farbe,
// Ton-Knopf, Tastatur. Eigener kleiner Static-Server (wie Cloudflare: /pfad -> pfad.html).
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
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('glibber.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  return ctx;
}
async function oeffne(ctx, query = '?schnell') {
  const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/spiele/glibber')) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/glibber' + query);
  await page.waitForSelector('body.ready');
  return { page, fehler };
}
const G = (page, f, a) => page.evaluate(f, a);
const P = (page) => G(page, () => { const p = window.__glibber.g.p; return { x: p.x, y: p.y, r: p.r }; });
async function ziehe(page, dx, dy, ms = 900) {
  const box = await page.locator('#game').boundingBox(), x0 = box.x + box.width / 2, y0 = box.y + box.height * 0.7;
  await page.mouse.move(x0, y0); await page.mouse.down();
  const n = Math.round(ms / 50);
  for (let i = 1; i <= n; i++) { await page.mouse.move(x0 + dx * Math.min(1, i / 4), y0 + dy * Math.min(1, i / 4)); await page.waitForTimeout(50); }
  await page.mouse.up();
}

test('Startseite -> Kachel -> Menü -> Los, Finger ziehen bewegt den Glibber, ohne Scrollen und ohne Fehler', async () => {
  const ctx = await kontext(); const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto(base + '/');
  const kachel = page.locator('#neu .kachel[data-slug="glibber"] a');
  assert.equal(await kachel.count(), 1, 'Kachel im Neu-Block');
  await kachel.click();
  await page.waitForURL(/\/spiele\/glibber$/);
  await page.waitForSelector('body.ready');
  const masse = await G(page, () => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  assert.ok(masse.sh <= masse.ih && masse.sw <= masse.iw, JSON.stringify(masse));
  assert.ok(await page.locator('#menu').isVisible());
  assert.ok(await page.locator('#btnNeu').isHidden(), 'beim ersten Mal keine „Neue Welt“');
  assert.ok(await page.locator('#btnMenu').isHidden());
  await page.locator('#btnLos').click();
  assert.equal(await G(page, () => window.__glibber.modus), 'spiel');
  assert.ok(await page.locator('#tipp').isVisible(), 'Finger-Hinweis');
  const a = await P(page);
  await ziehe(page, 60, -40);
  const b = await P(page);
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) > 20, 'Glibber hat sich bewegt');
  assert.ok(b.x > a.x && b.y < a.y, 'in Zugrichtung');
  assert.ok(await page.locator('#tipp').isHidden(), 'Hinweis verschwindet');
  // Leiste passt auf schmale Handys und überlappt die Knöpfe nicht
  const l = await page.locator('#leiste').boundingBox(), t = await page.locator('#btnTon').boundingBox();
  assert.ok(l.x >= 0 && l.x + l.width <= 360 && l.y >= t.y + t.height, JSON.stringify({ l, t }));
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Fressen lässt wachsen, Stufenleiste füllt sich, Neuladen behält Größe und Ort', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  await page.locator('#btnLos').click();
  const r0 = (await P(page)).r;
  // dem nächsten Futter hinterher (wie ein Kind, das zum Futter zieht)
  await G(page, () => { window.__t = setInterval(() => { const G = window.__glibber, z = G.E.naechstesFutter(G.g); if (z) { const dx = z.x - G.g.p.x, dy = z.y - G.g.p.y, d = Math.hypot(dx, dy) || 1; G.lenke({ x: dx / d, y: dy / d }); } }, 100); });
  await page.waitForFunction(() => window.__glibber.g.p.r > 12.5, null, { timeout: 20000 });
  await G(page, () => { clearInterval(window.__t); window.__glibber.lenke(null); });
  const g1 = await G(page, () => ({ r: window.__glibber.g.p.r, happs: window.__glibber.g.happs, offen: document.querySelectorAll('#leiste .stufe.offen').length }));
  assert.ok(g1.r > r0 && g1.happs > 0);
  assert.ok(g1.offen >= 2, 'Pilze offen: ' + g1.offen);
  assert.equal(await page.locator('#leiste .stufe').count(), 7);
  await G(page, () => window.__glibber.speichern());
  const vorher = await P(page);
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal(await page.locator('#btnLos').textContent(), 'Weiter glibbern');
  assert.ok(await page.locator('#btnNeu').isVisible());
  const nachher = await P(page);
  assert.ok(Math.abs(nachher.r - vorher.r) < 0.05 && Math.hypot(nachher.x - vorher.x, nachher.y - vorher.y) < 6, JSON.stringify({ vorher, nachher }));
  await page.locator('#btnNeu').click();
  assert.ok((await P(page)).r < 10.6, 'neue Welt startet klein');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Wolke fressen: Riesen-Glibber, neue Farbe Türkis, Neue Welt; Farbe im Menü wählbar', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  await page.locator('#btnLos').click();
  await G(page, () => { window.__glibber.groesse(130); window.__glibber.wolkeVorMir(); });
  await page.waitForSelector('#sieg:not([hidden])', { timeout: 5000 });
  assert.equal(await page.locator('#sNeu').textContent(), 'Neue Farbe: Türkis!');
  const s = await G(page, () => window.__glibber.save());
  assert.equal(s.welten, 1); assert.deepEqual(s.farben, [0, 1]); assert.equal(s.farbe, 1);
  await page.locator('#btnNeueWelt').click();
  assert.equal(await G(page, () => window.__glibber.modus), 'spiel');
  assert.ok((await P(page)).r < 10.6);
  await page.locator('#btnMenu').click();
  assert.ok(await page.locator('#menu').isVisible());
  assert.match(await page.locator('#stats').textContent(), /1 Riesen-Glibber/);
  const farben = page.locator('#farben .farbe');
  assert.equal(await farben.count(), 9);
  assert.equal(await page.locator('#farben .farbe:disabled').count(), 7);
  await farben.nth(0).click();
  assert.equal(await G(page, () => window.__glibber.save().farbe), 0);
  await page.reload(); await page.waitForSelector('body.ready');
  assert.deepEqual(await G(page, () => window.__glibber.save().farben), [0, 1]);
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Ton-Knopf schaltet aus und bleibt aus, Taste M', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  assert.equal(await page.locator('#btnTon').getAttribute('aria-pressed'), 'true');
  await page.locator('#btnTon').click();
  assert.equal(await page.locator('#btnTon').getAttribute('aria-pressed'), 'false');
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal(await page.locator('#btnTon').getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('m');
  assert.equal(await page.locator('#btnTon').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Rechner: Pfeiltasten bewegen den Glibber, Zurück zur Spieleauswahl', async () => {
  const ctx = await kontext({ geraet: { viewport: { width: 1280, height: 800 } } }); const { page, fehler } = await oeffne(ctx);
  await page.locator('#btnLos').click();
  const a = await P(page);
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(600); await page.keyboard.up('ArrowLeft');
  const b = await P(page);
  assert.ok(b.x < a.x - 15, JSON.stringify({ a, b }));
  await page.locator('.pz-home').click();
  await page.waitForURL(base + '/');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Metadaten: eigener Titel, Beschreibung, absolute Vorschaubilder für Open Graph und X', async () => {
  const html = readFileSync(join(ROOT, 'spiele/glibber.html'), 'utf8');
  const meta = (k) => (html.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`)) || [])[1];
  assert.match(html, /<title>Glibber[^<]*<\/title>/);
  assert.ok(meta('description').length > 60);
  for (const k of ['og:image', 'twitter:image']) assert.equal(meta(k), 'https://playsaal.com/bilder/glibber-og.jpg?v=1');
  assert.equal(meta('og:url'), 'https://playsaal.com/spiele/glibber');
  assert.ok(existsSync(join(ROOT, 'bilder/glibber-og.jpg')) && existsSync(join(ROOT, 'bilder/glibber.webp')));
});
