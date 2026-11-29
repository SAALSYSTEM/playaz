// Fischhafen – Browserprüfung auf schmalem Handy und am Rechner: Startseite -> Kachel -> erster Fang und Verkauf,
// beide Ausbauten über die Bodenfelder, Förderband-Auszahlung, Spielstand nach dem Neuladen, Mehrfachtippen,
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
const G = (page, f) => page.evaluate(f);
const phase = (page) => G(page, () => window.__fischhafen.g.phase);
const warte = (page, ph, ms = 15000) => page.waitForFunction((x) => window.__fischhafen.g.phase === x, ph, { timeout: ms });
const tippe = async (page, name) => { const p = await page.evaluate((n) => window.__fischhafen.punkt(n), name); await page.touchscreen.tap(p.x, p.y); };
const stand = (page) => G(page, () => JSON.parse(localStorage.getItem('fischhafen.v1') || 'null'));

test('Startseite -> Kachel -> erster Fang (unter 10 s) und Verkauf, ohne Scrollen', async () => {
  const ctx = await kontext(); const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto(base + '/');
  const kachel = page.locator('#neu .kachel[data-slug="fischhafen"] a');
  assert.equal(await kachel.count(), 1, 'Kachel im Neu-Block');
  const box = await kachel.locator('img').boundingBox();
  assert.ok(box.width >= 80, 'Kachelbild sichtbar groß: ' + box.width);
  await kachel.click();
  await page.waitForURL(/\/spiele\/fischhafen$/);
  await page.waitForSelector('body.ready');
  // alles ohne Scrollen sichtbar: Winde, Tresen, Gast liegen im Fenster
  const masse = await G(page, () => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  assert.ok(masse.sh <= masse.ih && masse.sw <= masse.iw, JSON.stringify(masse));
  for (const n of ['winde', 'gast', 'tresen', 'netzfeld']) { const p = await page.evaluate((x) => window.__fischhafen.punkt(x), n); assert.ok(p.x > 0 && p.x < 360 && p.y > 60 && p.y < 640, n + ' sichtbar: ' + JSON.stringify(p)); }
  const t0 = Date.now();
  await tippe(page, 'winde');
  assert.equal(await phase(page), 'fang');
  await warte(page, 'voll', 10000);
  const dauer = (Date.now() - t0) / 1000;
  assert.ok(dauer < 10, 'erster Fang dauerte ' + dauer + ' s');
  assert.equal(await G(page, () => window.__fischhafen.g.stapel), 4);
  await tippe(page, 'gast');
  await warte(page, 'bereit', 10000);
  await page.waitForFunction(() => window.__fischhafen.gezeigt === 4);
  assert.equal(await page.textContent('#muenzen'), '4');
  assert.equal((await stand(page)).muenzen, 4);
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Mehrfachtippen: kein Abbruch, keine doppelte Auszahlung', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  for (let i = 0; i < 8; i++) await tippe(page, 'winde');
  for (let i = 0; i < 6; i++) await tippe(page, 'gast');
  await warte(page, 'voll');
  assert.equal(await G(page, () => window.__fischhafen.g.faenge), 1);
  for (let i = 0; i < 10; i++) { await tippe(page, 'gast'); await tippe(page, 'winde'); }
  await page.waitForFunction(() => window.__fischhafen.g.verkauft === 4);
  await page.waitForTimeout(600);
  const g = await G(page, () => ({ m: window.__fischhafen.g.muenzen, v: window.__fischhafen.g.verkauft, f: window.__fischhafen.g.faenge }));
  assert.equal(g.v % 4, 0);
  assert.equal(g.m, g.v, 'jede verkaufte Portion genau eine Münze');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Ausbauten: großes Netz für 8, sechs Portionen, Förderband für 18, Auszahlung übers Band, Neuladen', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  // Bodenfeld vor dem Geld: nichts passiert
  await tippe(page, 'netzfeld');
  assert.equal(await G(page, () => window.__fischhafen.g.netz), false);
  for (let r = 0; r < 2; r++) { await tippe(page, 'winde'); await warte(page, 'voll'); await tippe(page, 'gast'); await warte(page, 'bereit'); }
  assert.equal(await G(page, () => window.__fischhafen.g.muenzen), 8);
  await tippe(page, 'netzfeld'); await tippe(page, 'netzfeld');
  let g = await G(page, () => ({ m: window.__fischhafen.g.muenzen, n: window.__fischhafen.g.netz }));
  assert.deepEqual(g, { m: 0, n: true });
  assert.equal((await stand(page)).netz, true, 'Kauf sofort gespeichert');
  await tippe(page, 'winde'); await warte(page, 'voll');
  assert.equal(await G(page, () => window.__fischhafen.g.stapel), 6, 'großes Netz bringt 6 Portionen');
  await tippe(page, 'gast'); await warte(page, 'bereit');
  for (let r = 0; r < 2; r++) { await tippe(page, 'winde'); await warte(page, 'voll'); await tippe(page, 'gast'); await warte(page, 'bereit'); }
  assert.equal(await G(page, () => window.__fischhafen.g.muenzen), 18);
  await tippe(page, 'bandfeld');
  g = await G(page, () => ({ m: window.__fischhafen.g.muenzen, b: window.__fischhafen.g.band }));
  assert.deepEqual(g, { m: 0, b: true });
  // mit Band: Kind wirft selbst, Portionen fahren einzeln, Münzen kommen ohne Gast-Tipp
  await page.waitForTimeout(1500);
  assert.equal(await phase(page), 'bereit', 'Fang wird nicht automatisch ausgelöst');
  await tippe(page, 'winde');
  await page.waitForFunction(() => window.__fischhafen.g.bandTeile.length > 0, null, { timeout: 15000 });
  const zwei = await page.waitForFunction(() => { const b = window.__fischhafen.g.bandTeile; return b.length >= 2 ? b.map((x) => x.t) : false; }, null, { timeout: 15000 });
  const ts = await zwei.jsonValue(); assert.ok(ts[0] - ts[1] > 0.3, 'Portionen fahren nacheinander');
  await page.waitForFunction(() => window.__fischhafen.g.muenzen === 6 && window.__fischhafen.g.bandTeile.length === 0, null, { timeout: 15000 });
  await page.waitForFunction(() => window.__fischhafen.gezeigt === 6);
  // Neuladen: ausgebauter Hafen bleibt
  await page.reload(); await page.waitForSelector('body.ready');
  g = await G(page, () => ({ m: window.__fischhafen.g.muenzen, n: window.__fischhafen.g.netz, b: window.__fischhafen.g.band, p: window.__fischhafen.g.phase }));
  assert.deepEqual(g, { m: 6, n: true, b: true, p: 'bereit' });
  assert.equal(await page.textContent('#muenzen'), '6');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Neuladen mit vollem Korb: Stapel ist wieder da, Gast winkt', async () => {
  const ctx = await kontext(); const { page } = await oeffne(ctx);
  await tippe(page, 'winde'); await warte(page, 'voll');
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal(await phase(page), 'voll');
  assert.equal(await G(page, () => window.__fischhafen.g.stapel), 4);
  await tippe(page, 'gast'); await warte(page, 'bereit');
  assert.equal((await stand(page)).muenzen, 4);
  await ctx.close();
});

test('Hintergrundlied und Stummschaltung, bleibt nach dem Neuladen', async () => {
  const ctx = await kontext(); const { page } = await oeffne(ctx);
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'false');
  assert.equal(await G(page, () => document.getElementById('musik').paused), true, 'Lied startet erst mit dem ersten Tipp');
  await tippe(page, 'winde');
  await page.waitForFunction(() => !document.getElementById('musik').paused, null, { timeout: 5000 });
  await page.waitForFunction(() => window.__fischhafen.aufnahmen === 3, null, { timeout: 5000 });
  await page.tap('#btnTon');
  assert.equal(await G(page, () => document.getElementById('musik').paused), true, 'Stumm hält das Lied an');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  assert.notEqual(await phase(page), 'liefern', 'Ton-Knopf löst keine Spielaktion aus');
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  assert.equal(await G(page, () => window.__fischhafen.g.mute), true);
  await ctx.close();
});

test('Rechner: Maus und Tastatur, Zurück zur Spieleauswahl', async () => {
  const ctx = await kontext({ geraet: { viewport: { width: 1280, height: 800 } }, save: { muenzen: 8 } });
  const { page, fehler } = await oeffne(ctx);
  await page.keyboard.press('Space');
  assert.equal(await phase(page), 'fang');
  await warte(page, 'voll');
  await page.keyboard.press('Enter');
  await warte(page, 'bereit');
  assert.equal(await G(page, () => window.__fischhafen.g.muenzen), 12);
  await page.keyboard.press('k');
  assert.equal(await G(page, () => window.__fischhafen.g.netz), true);
  const p = await page.evaluate(() => window.__fischhafen.punkt('winde'));
  await page.mouse.click(p.x, p.y);
  assert.equal(await phase(page), 'fang');
  await page.keyboard.press('m');
  assert.equal(await page.getAttribute('#btnTon', 'aria-pressed'), 'true');
  await page.click('a.pz-home');
  await page.waitForURL(base + '/');
  assert.equal(await page.locator('.kachel[data-slug="fischhafen"]').count() > 0, true);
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
