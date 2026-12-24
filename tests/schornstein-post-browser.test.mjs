// Schornstein-Post – Browserprüfung auf schmalem Handy: Startseite -> Kachel -> Menü -> erstes Türchen, werfen per Knopf und Tippen, lenken per Finger,
// Kalender, Stall, Pause, Endkarte, Spielstand nach dem Neuladen, Herausforderung per Link, Baumfinale, Endlos-Nacht. Eigener kleiner Static-Server.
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

async function oeffne({ q = '?schnell', save = null, breite = 360, hoehe = 640 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, hasTouch: true, isMobile: true });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('schornstein.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  const page = await ctx.newPage(), fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/spiele/')) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/schornstein-post' + q); await page.waitForSelector('body.ready');
  return { ctx, page, fehler };
}
const passt = async (page) => { const m = await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]); assert.deepEqual(m, [true, true], 'nichts ragt hinaus'); };
const durch = (page, lvl, nach = 0) => page.evaluate(async ([l, nach]) => { const P = window.__post; await P.starte(l === 'e' ? 'endlos' : 'level', l === 'e' ? 1 : l); const bot = P.E.bot({ seed: 3 }); if (nach) P.takt(nach, bot); else P.takt(60 * 90, bot); }, [lvl, nach]);

test('Startseite -> Kachel -> Menü -> Hinweiskarte -> erstes Geschenk landet im Schornstein', async () => {
  const { ctx, page, fehler } = await oeffne({ q: '' });
  await page.goto(base + '/'); const kachel = page.locator('#neu .kachel[data-slug="schornstein-post"] a'); assert.equal(await kachel.count(), 1);
  await kachel.click(); await page.waitForURL(/\/spiele\/schornstein-post$/); await page.waitForSelector('body.ready');
  await passt(page); assert.match(await page.textContent('#startUnter'), /Türchen 1/);
  await page.click('#btnStart'); await page.waitForSelector('#neu[open]'); assert.match(await page.textContent('#neuText'), /Zielstern/); await page.click('#btnNeu');
  await page.waitForFunction(() => window.__post.st && window.__post.st.t > 0.3); assert.equal(await page.locator('#knoepfe button').count(), 1);
  // im richtigen Moment auf den Knopf tippen, wie es der gelbe Zielstern anzeigt
  await page.waitForFunction(() => document.querySelector('#knoepfe button.jetzt'), null, { timeout: 12000, polling: 30 });
  await page.locator('#knoepfe button').dispatchEvent('pointerdown'); await page.waitForFunction(() => window.__post.st.treffer === 1, null, { timeout: 4000 });
  assert.ok(await page.evaluate(() => window.__post.st.punkte) >= 100); assert.deepEqual(fehler, []); await ctx.close();
});

test('Finger ziehen lenkt den Schlitten, tippen in den Himmel wirft bei einem Geschenk, Pause hält an', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: { 1: 1 } } });
  await page.click('#btnStart'); await page.waitForFunction(() => window.__post.st?.t > 0.2);
  const y0 = await page.evaluate(() => window.__post.st.s.y); await page.mouse.move(180, 300); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(180 + i * 6, 300 - i * 14); await page.waitForTimeout(20); } await page.mouse.up(); await page.waitForTimeout(250);
  const s = await page.evaluate(() => ({ ...window.__post.st.s, w: window.__post.st.pakete.length })); assert.ok(s.y < y0 - 40 && s.w === 0, 'gelenkt, nichts geworfen: ' + JSON.stringify(s));
  await page.mouse.move(180, 300); await page.mouse.down(); await page.mouse.up(); await page.waitForFunction(() => window.__post.st.pakete.length > 0);
  await page.click('#btnPause'); const t = await page.evaluate(() => window.__post.st.t); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => window.__post.st.t), t);
  await page.click('#swHilfe'); assert.equal(await page.evaluate(() => window.__post.save.hilfe), false); await page.click('#btnWeiter'); await page.waitForFunction((x) => window.__post.st.t > x, t);
  assert.deepEqual(fehler, []); await ctx.close();
});

test('Türchen geschafft: Sterne, Kalenderbild, nächstes Türchen offen, bleibt nach dem Neuladen', async () => {
  const { ctx, page, fehler } = await oeffne();
  await durch(page, 1); await page.waitForSelector('#ende[open]'); assert.equal(await page.locator('#endSterne i.an').count(), 3); assert.match(await page.textContent('#tuerText'), /Türchen 1/);
  await page.reload(); await page.waitForSelector('body.ready'); assert.match(await page.textContent('#startUnter'), /Türchen 2/);
  await page.click('#btnKalender'); assert.equal(await page.locator('#fenster button').count(), 24); assert.equal(await page.locator('#fenster button.auf').count(), 1); assert.equal(await page.locator('#fenster button:not([disabled])').count(), 2); await passt(page);
  await page.locator('#fenster button.dran').click(); await page.waitForFunction(() => window.__post.st?.lvl === 2); assert.deepEqual(fehler, []); await ctx.close();
});

test('Stall: Zimtsterne reichen nicht oder werden abgezogen, das Einhorn zieht den Schlitten', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: { 1: 3 }, zimt: 150 } });
  await page.click('#btnStall'); await page.locator('#tiere button').nth(2).click(); assert.match(await page.textContent('#toast'), /Noch 170 Zimtsterne/);
  await page.locator('#tiere button').nth(1).click(); const s = await page.evaluate(() => window.__post.save); assert.deepEqual([s.zimt, s.tier, s.tiere.includes('einhorn')], [30, 'einhorn', true]);
  await durch(page, 2, 120); assert.equal(await page.evaluate(() => window.__post.ui.tier), 'einhorn'); assert.deepEqual(fehler, []); await ctx.close();
});

test('Finale am Baum, Endlos-Nacht mit Kerzen und Herausforderung per Link', async () => {
  const { ctx, page, fehler } = await oeffne({ save: { sterne: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } }, q: '?schnell&l=6&p=900' });
  assert.match(await page.textContent('#ziel'), /Türchen 6.*900/); await durch(page, 6, 60 * 30); assert.equal(await page.evaluate(() => window.__post.st.phase), 'baum'); assert.equal(await page.locator('#knoepfe button').count(), 2);
  await page.evaluate(() => { const P = window.__post; P.takt(60 * 60, P.E.bot({ seed: 3 })); }); await page.waitForSelector('#ende[open]'); assert.match(await page.textContent('#endeText'), /Herausforderung geschlagen/); await page.click('#btnMenue');
  await page.click('#btnEndlos'); await page.waitForFunction(() => window.__post.st?.modus === 'endlos'); assert.equal(await page.locator('#kerzen i').count(), 5); await page.evaluate(() => window.__post.takt(60 * 30)); await page.waitForSelector('#ende[open]'); assert.equal(await page.locator('#kerzen i.aus').count(), 5); assert.ok(await page.locator('#btnNaechstes').isHidden());
  assert.deepEqual(fehler, []); await ctx.close();
});

test('Kleine und große Schirme: nichts ragt hinaus', async () => {
  for (const [breite, hoehe] of [[320, 568], [390, 844], [844, 390], [820, 1180], [1440, 900]]) { const { ctx, page, fehler } = await oeffne({ breite, hoehe, save: { sterne: { 1: 1 } } }); await passt(page); await durch(page, 8, 300); await passt(page); const k = await page.locator('#knoepfe button').last().boundingBox(); assert.ok(k.x + k.width <= breite && k.y + k.height <= hoehe, `${breite}×${hoehe}`); assert.deepEqual(fehler, []); await ctx.close(); }
});
