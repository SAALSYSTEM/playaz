// Neonschwarm – Browserprüfung: Menü, Start, Steuern per Finger, Upgrade-Wahl, Pause, Level geschafft / zerstört,
// Spielstand, Levelauswahl, Herausforderungs-Link, Handy-Größen ohne Scrollen, keine Fehler in der Konsole.
// Bilder: NEON_BILDER=1 legt Bildschirmfotos in /tmp/neonschwarm-*.png ab.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const ROOT = new URL('../public/', import.meta.url).pathname;
const FOTO = !!process.env.NEON_BILDER;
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
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('neonschwarm.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/neonschwarm' + query);
  await page.waitForSelector('#btnKampagne');
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
const S = (page) => page.evaluate(() => { const s = window.__neon.st; return s && { phase: s.phase, x: s.p.x, y: s.p.y, hp: s.p.hp, welle: s.welleNr, score: s.score, t: s.t, n: s.gegner.length, angebot: s.angebot, up: s.up, boss: !!s.boss }; });
const stand = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neonschwarm.v1') || 'null'));
const foto = async (page, name) => { if (FOTO) await page.screenshot({ path: `/tmp/neonschwarm-${name}.png` }); };

test('Menü, Start, Schiff folgt dem Finger (relativ), Schüsse fliegen', async () => {
  const { ctx, page, errors } = await open();
  assert.equal(await page.textContent('#btnKampagne'), 'Start · Level 1');
  await foto(page, 'menu');
  await page.click('#btnKampagne');
  await page.waitForTimeout(400);
  let s = await S(page);
  assert.equal(s.phase, 'kampf');
  const x0 = s.x;
  // Finger irgendwo oben links aufsetzen, nach rechts ziehen: Schiff bewegt sich mit, springt aber nicht zum Finger
  await page.mouse.move(60, 300); await page.mouse.down();
  await page.mouse.move(110, 300, { steps: 5 }); await page.waitForTimeout(250);
  s = await S(page);
  assert.ok(s.x > x0 + 30 && s.x < x0 + 90, `Schiff relativ bewegt: ${x0} -> ${s.x}`);
  await page.mouse.up();
  await page.waitForTimeout(1500);
  const shots = await page.evaluate(() => window.__neon.st.schuesse.length);
  assert.ok(shots > 0, 'Automatisches Feuer');
  await foto(page, 'spiel');
  // Kein Scrollen auf dem Handy
  const scroll = await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1);
  assert.ok(scroll);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Welle geschafft → Upgrade-Wahl → nächste Welle; Pause; Level geschafft speichert Sterne', async () => {
  const { ctx, page, errors } = await open();
  await page.click('#btnKampagne');
  await page.evaluate(() => { const st = window.__neon.st; st.gott = true; });
  // Alle Gegner der Welle abschießen lassen: Bot-artig unter den tiefsten Gegner fliegen
  const spieleBis = async (bed, max = 120) => {
    for (let i = 0; i < max; i++) {
      const fertig = await page.evaluate((b) => {
        const st = window.__neon.st; if (!st) return true;
        if (new Function('st', 'return ' + b)(st)) return true;
        for (let n = 0; n < 120 && st.phase === 'kampf'; n++) {
          let x = st.p.x, ty = -1e9; for (const g of st.gegner) if (g.zustand !== 'warten' && g.y > ty) { ty = g.y; x = g.x; }
          if (st.boss) x = st.boss.x;
          window.__neon.E.step(st, { x, y: 600 });
        }
        return false;
      }, bed);
      if (fertig) return;
      await page.waitForTimeout(30);
    }
    throw new Error('nicht erreicht: ' + bed);
  };
  await spieleBis("st.phase === 'wahl'");
  await page.waitForSelector('#wahl:not([hidden])');
  assert.equal(await page.locator('#karten .karte').count(), 3);
  await foto(page, 'wahl');
  const vorher = await S(page);
  const id = vorher.angebot[0];
  await page.locator('#karten .karte').first().click();
  const nach = await S(page);
  assert.equal(nach.phase, 'kampf');
  assert.ok(await page.locator('#wahl').isHidden());
  if (!['reparatur', 'bonus', 'schild'].includes(id)) assert.equal(nach.up[id], 1, 'Upgrade angewandt: ' + id);
  // Pause
  await page.click('#btnPause');
  assert.ok(await page.locator('#pause').isVisible());
  const t0 = (await S(page)).t; await page.waitForTimeout(300); assert.equal((await S(page)).t, t0, 'Pause hält an');
  await page.click('#btnWeiter');
  // Level zu Ende spielen (Level 1 hat 2 Wellen)
  await spieleBis("st.phase !== 'kampf'");
  await page.waitForSelector('#ende[open]');
  await foto(page, 'geschafft');
  assert.match(await page.textContent('#endeTitel'), /geschafft/);
  assert.equal(await page.locator('#endSterne .an').count(), 3);
  const sv = await stand(page);
  assert.equal(sv.sterne['1'], 3);
  assert.ok(sv.awards.includes('erster'));
  assert.ok(await page.locator('#btnNaechstes').isVisible());
  await page.click('#btnNaechstes');
  assert.equal(await page.evaluate(() => window.__neon.st.lvl), 2);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Zerstört: Endedialog, Endlos-Rekord, Teilen-Link mit Punkten', async () => {
  const { ctx, page, errors } = await open();
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('#btnEndlos');
  await page.evaluate(() => { const st = window.__neon.st; st.score = 4321; st.p.hp = 1; st.p.inv = 0; st.kugeln.push({ x: st.p.x, y: st.p.y, vx: 0, vy: 0, r: 5 }); });
  await page.waitForSelector('#ende[open]');
  assert.equal(await page.textContent('#endeTitel'), 'Schiff zerstört');
  const sv = await stand(page);
  assert.equal(sv.rekord, 4321); assert.equal(sv.welle, 1);
  await page.evaluate(() => { navigator.share = undefined; });
  await page.click('#btnTeilen');
  await page.waitForSelector('#toast:not([hidden])');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(clip, /neonschwarm\?r=4321&w=1/);
  await page.click('#btnZumMenu');
  assert.equal(await page.textContent('#mRekord'), '4.321');
  assert.equal(await page.textContent('#mPunkte'), '–');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Levelauswahl: freigeschaltete Level, Sterne, Bosslevel; Startausrüstung ab Level 8', async () => {
  const sterne = {}; for (let i = 1; i <= 9; i++) sterne[i] = (i % 3) + 1;
  const { ctx, page, errors } = await open({ save: { sterne, best: { 1: 1200, 2: 3400 }, rekord: 0, welle: 0, spiele: 9, musik: true, awards: [] } });
  assert.equal(await page.textContent('#btnKampagne'), 'Weiter · Level 10');
  assert.equal(await page.textContent('#mPunkte'), '4.600');
  assert.equal(await page.textContent('#mRekord'), '–');
  await page.click('#btnLevels');
  await foto(page, 'levels');
  assert.equal(await page.locator('.lv:not([disabled])').count(), 10);
  assert.equal(await page.locator('.lv.boss').count(), 18);
  assert.equal(await page.locator('.sektor').count(), 9);
  assert.equal(await page.locator('.lv .pk').nth(1).textContent(), '3.400');
  await page.locator('.lv', { hasText: '8' }).first().click();
  const s = await S(page);
  assert.equal(s.phase, 'wahl');
  assert.ok(await page.locator('#wahl').isVisible());
  assert.equal(await page.textContent('#wahlTitel'), 'Startausrüstung');
  await page.locator('#karten .karte').first().click();
  assert.equal((await S(page)).phase, 'kampf');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Boss erscheint mit Balken; Nova-Knopf lädt und löst aus', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell&seed=2' });
  await page.click('#btnEndlos');
  // direkt zur Wächter-Welle (Welle 5)
  await page.evaluate(() => { const st = window.__neon.st; st.welleNr = 3; st.gegner = []; st.gott = true; });
  await page.waitForFunction(() => window.__neon.st.phase === 'wahl');
  await page.locator('#karten .karte').first().click();
  await page.waitForFunction(() => window.__neon.st.boss && window.__neon.st.boss.rein <= 0, null, { timeout: 8000 });
  assert.ok(await page.locator('#bossBalken').isVisible());
  await page.evaluate(() => { window.__neon.st.nova = 1; });
  await page.waitForFunction(() => document.getElementById('btnNova').getAttribute('aria-disabled') === 'false');
  const hp0 = await page.evaluate(() => window.__neon.st.boss.hp);
  await foto(page, 'boss');
  await page.click('#btnNova');
  await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ hp: window.__neon.st.boss ? window.__neon.st.boss.hp : 0, nova: window.__neon.st.nova, novas: window.__neon.st.novas }));
  assert.equal(r.novas, 1); assert.ok(r.hp < hp0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Herausforderungs-Link zeigt Ziel und startet das Level', async () => {
  const { ctx, page, errors } = await open({ query: '?schnell&l=3&p=9999' });
  assert.match(await page.textContent('#ziel'), /Level 3.*9\.999/);
  assert.match(await page.textContent('#ziel'), /noch nicht geschafft/);
  await page.click('#btnZiel');
  assert.equal(await page.evaluate(() => window.__neon.st.lvl), 3);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Handy-Größen: Menü und Levelauswahl ohne Abschneiden, Schiff im Bild', async () => {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1280, height: 720 }]) {
    const { ctx, page, errors } = await open({ size });
    const b = await page.locator('#btnKampagne').boundingBox();
    assert.ok(b && b.y + b.height <= size.height, 'Start-Knopf sichtbar ' + JSON.stringify(size));
    await page.click('#btnKampagne');
    const nova = await page.locator('#btnNova').boundingBox();
    assert.ok(nova.y + nova.height <= size.height && nova.x + nova.width <= size.width, 'Nova-Knopf im Bild');
    if (size.width === 390) await foto(page, 'iphone');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('Sektor 4–9: neue Gegner, Minen, Laser und neue Bosse werden ohne Fehler gezeichnet', async () => {
  const sterne = {}; for (let i = 1; i <= 89; i++) sterne[i] = 1;
  for (const [lvl, name] of [[38, 'kryos'], [58, 'glut'], [78, 'kristall']]) {
    const { ctx, page, errors } = await open({ save: { sterne, best: {}, rekord: 0, welle: 0, spiele: 3, musik: true, awards: [] }, query: '?schnell&seed=3' });
    await page.evaluate((n) => window.__neon.starte('level', n), lvl);
    await page.evaluate(() => { const st = window.__neon.st; st.gott = true; while (st.phase === 'wahl') window.__neon.E.waehle(st, 0); });
    await page.locator('#wahl').evaluate((el) => { el.hidden = true; });
    // ein paar Sekunden laufen lassen, Fähigkeiten auslösen
    await page.evaluate(() => { const st = window.__neon.st; for (let i = 0; i < 60 * 9; i++) window.__neon.E.step(st, { x: 180, y: 590 }); for (const g of st.gegner) if (g.faehig !== undefined) g.faehig = 0.01; });
    await page.waitForTimeout(700);
    await foto(page, name);
    const info = await page.evaluate(() => { const st = window.__neon.st; return { sektor: st.sektor, arten: [...new Set(st.gegner.map((g) => g.typ))], minen: st.minen.length, laser: st.gegner.some((g) => g.laser) }; });
    assert.ok(info.arten.length > 0, JSON.stringify(info));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // Boss Sonnenschlund (Level 60)
  const { ctx, page, errors } = await open({ save: { sterne, best: {}, rekord: 0, welle: 0, spiele: 3, musik: true, awards: [] }, query: '?schnell&seed=3' });
  await page.evaluate(() => { window.__neon.starte('level', 60); const st = window.__neon.st; st.gott = true; while (st.phase === 'wahl') window.__neon.E.waehle(st, 0); st.welleNr = st.wellenGesamt - 2; st.gegner = []; });
  await page.waitForFunction(() => window.__neon.st.phase === 'wahl');
  await page.locator('#karten .karte').first().click();
  await page.waitForFunction(() => window.__neon.st.boss && window.__neon.st.boss.rein <= 0, null, { timeout: 8000 });
  await page.waitForTimeout(1500);
  await foto(page, 'sonnenschlund');
  assert.equal(await page.textContent('#bossName'), 'Sonnenschlund');
  assert.deepEqual(errors, []);
  await ctx.close();
});
