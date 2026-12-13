// Schneemann-Werkstatt – Browserprüfung auf schmalem Handy und am Rechner: Startseite -> Kachel, Kugeln rollen per
// Wischen, Wunsch erfüllen (antippen und ziehen), Teil wieder abziehen, Fertig -> Sterne -> Geschenk -> Album,
// gesperrte Teile, Frei bauen -> Park, Tagesgeschenk, Spielstand nach dem Neuladen, Ton, Layout ohne Überlappung.
// Eigener kleiner Static-Server (wie Cloudflare: /pfad -> pfad.html).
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
const KEY = 'schneemann.v1';
async function kontext({ geraet = HANDY, save = null } = {}) {
  const ctx = await browser.newContext({ ...geraet, reducedMotion: 'reduce' });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route('**/assets/supabase*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (save) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem(k, s); sessionStorage.setItem('gesetzt', '1'); } }, [KEY, JSON.stringify(save)]);
  return ctx;
}
async function oeffne(ctx, query = '?schnell') {
  const page = await ctx.newPage(); const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/spiele/schneemann-werkstatt')) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/spiele/schneemann-werkstatt' + query);
  await page.waitForSelector('body.ready');
  return { page, fehler };
}
const S = (page) => page.evaluate(() => ({ mode: window.__schnee.mode, kugeln: window.__schnee.kugeln, bau: { ...window.__schnee.bau }, save: JSON.parse(JSON.stringify(window.__schnee.save)), auftrag: window.__schnee.auftrag }));
const klick = (page, sel) => page.click(sel, { force: true });
// Reiter für ein Teil öffnen und das Teil antippen
async function tippeTeil(page, id) {
  const reiter = await page.evaluate(async (id) => { const m = await import('/spiele/schneemann-werkstatt/engine.js'); return m.REITER.findIndex((r) => r.id === m.TEILE[id].reiter); }, id);
  await page.locator('#reiter button').nth(reiter).click();
  await page.locator(`#teile button[data-id="${id}"]`).click();
}
async function wischen(page, bis = 3) {
  await page.mouse.move(60, 520); await page.mouse.down();
  for (let n = 0; n < 600; n++) {
    const a = n / 9;
    await page.mouse.move(180 + Math.cos(a) * 130, 470 + Math.sin(a * 0.7) * 70, { steps: 2 });
    if (n % 10 === 0 && (await S(page)).kugeln >= bis) break;
  }
  await page.mouse.up();
}
const ALLE = ['kohleaugen_paar', 'moehrennase', 'kohlemund', 'knoepfe_dreiergruppe', 'astarme', 'schnurrbart', 'sonnenbrille', 'brille_rund', 'bommelmuetze_rot', 'zylinder', 'kochtopf_hut', 'krone', 'ohrenschuetzer_rosa', 'kochmuetze', 'strohhut_blume', 'partyhut', 'weihnachtsmuetze_gruen', 'ringelschal_rot', 'sternenschal_blau', 'strickschal_gruen', 'fliege_rot', 'krawatte_gestreift', 'weste_rot', 'regenjacke_gelb', 'superheldenumhang_blau', 'tutu_rosa', 'reisigbesen', 'schneeschaufel_rot', 'laterne', 'luftballon_rot', 'zuckerstange', 'gitarre'];

test('Startseite listet die Schneemann-Werkstatt, die Kachel führt ins Spiel', async () => {
  const ctx = await kontext(); const page = await ctx.newPage();
  await page.goto(base + '/');
  const kachel = page.locator('li.kachel[data-slug="schneemann-werkstatt"] a').first();
  assert.equal(await kachel.getAttribute('href'), '/spiele/schneemann-werkstatt');
  const img = await kachel.locator('img').evaluate((i) => new Promise((r) => (i.complete ? r(i.naturalWidth) : (i.onload = () => r(i.naturalWidth)))));
  assert.equal(img, 720);
  await kachel.click();
  await page.waitForSelector('body.ready');
  assert.match(page.url(), /\/spiele\/schneemann-werkstatt$/);
  await ctx.close();
});

test('Handy: rollen, Wunsch erfüllen, ziehen, Fertig, Geschenk, Album, Neuladen', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  const start = await S(page);
  assert.equal(start.mode, 'menu');
  assert.equal(start.save.teile.length, 8);
  await page.click('#btnPlay');
  let s = await S(page);
  assert.equal(s.mode, 'roll');
  assert.equal(s.auftrag.wunsch.teile.length, 1, 'erster Wunsch hat genau ein Teil');
  await page.waitForFunction(() => window.__schnee.musik.an, null, { timeout: 5000 });
  assert.match((await page.evaluate(() => window.__schnee.musik.lied)), /^musik-[123]\.mp3$/);
  await page.click('#btnPause');
  assert.equal(await page.evaluate(() => window.__schnee.musik.an), false, 'Musik pausiert in der Pause');
  await page.click('#pResume');
  assert.ok(await page.locator('#wListe .w').count() === 1);
  // Kugeln mit dem Finger rollen
  const t0 = Date.now();
  await wischen(page);
  await page.waitForFunction(() => window.__schnee.mode === 'deco');
  assert.ok(Date.now() - t0 < 60000);
  s = await S(page);
  assert.equal(s.kugeln, 3);
  assert.ok(await page.locator('#btnFertig').isHidden(), 'Fertig erst mit erfülltem Wunsch');
  // Wunsch per Antippen erfüllen
  for (const id of s.auftrag.wunsch.teile) await tippeTeil(page, id);
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#wListe .w.ok').count(), s.auftrag.wunsch.teile.length);
  assert.ok(await page.locator('#btnFertig').isVisible());
  // Möhrennase auf den Schneemann ziehen
  await page.locator('#reiter button').nth(0).click();
  const nb = await page.locator('#teile button[data-id="moehrennase"]').boundingBox();
  const L = await page.evaluate(() => ({ cx: window.__schnee.layout.cx, gy: window.__schnee.layout.gy, s: window.__schnee.layout.s }));
  await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2); await page.mouse.down();
  await page.mouse.move(L.cx, L.gy - 450 * L.s, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(80);
  assert.equal((await S(page)).bau.nase, 'moehrennase');
  // ... und wieder herunterziehen (daneben fallen lassen = abnehmen)
  const nase = await page.evaluate(() => window.__schnee.rects.find((r) => r.platz === 'nase'));
  await page.mouse.move(nase.x + nase.w / 2, nase.y + nase.h / 2); await page.mouse.down();
  await page.mouse.move(20, 120, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(80);
  assert.equal((await S(page)).bau.nase, undefined);
  // Gesicht und mehr für 3 Sterne
  for (const id of ['kohleaugen_paar', 'moehrennase', 'kohlemund', 'knoepfe_dreiergruppe', 'astarme', 'ringelschal_rot', 'bommelmuetze_rot', 'reisigbesen']) {
    if (!(await S(page)).bau || !Object.values((await S(page)).bau).includes(id)) await tippeTeil(page, id);
  }
  await page.waitForTimeout(400);
  // Layout: Schneemann liegt ganz zwischen Wunschblase und Leiste und wird vom Fertig-Knopf nicht verdeckt
  const lay = await page.evaluate(() => {
    const r = (id) => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
    return { rects: window.__schnee.rects, hud: r('hud'), leiste: r('leiste'), fertig: r('btnFertig'), W: innerWidth };
  });
  for (const q of lay.rects) {
    assert.ok(q.y + q.h <= lay.leiste.y + 6, q.id + ' ragt in die Leiste');
    assert.ok(q.x >= -2 && q.x + q.w <= lay.W + 2, q.id + ' ragt seitlich heraus');
    const ueber = !(q.x > lay.fertig.x + lay.fertig.w || q.x + q.w < lay.fertig.x || q.y > lay.fertig.y + lay.fertig.h || q.y + q.h < lay.fertig.y);
    assert.ok(!ueber, q.id + ' liegt unter dem Fertig-Knopf');
  }
  await klick(page, '#btnFertig');
  await page.waitForTimeout(100);
  s = await S(page);
  assert.equal(s.mode, 'fertig');
  assert.equal(s.save.sterne, 3);
  assert.equal(await page.locator('#fertigSterne img.on').count(), 3);
  assert.equal(s.save.park.length, 1);
  // Geschenk: Zylinder kommt ins Album
  await klick(page, '#geschenkBtn');
  await page.waitForFunction(() => document.getElementById('gName').textContent.length > 0);
  assert.equal(await page.locator('#gName').textContent(), 'Zylinder');
  await page.click('#gWeiter');
  assert.ok(await page.locator('#fertigWeiter').isVisible());
  // Nächster Auftrag wünscht das neue Teil
  await page.click('#fertigWeiter');
  s = await S(page);
  assert.equal(s.mode, 'roll');
  assert.ok(s.auftrag.wunsch.teile.includes('zylinder'), 'neues Geschenk wird gleich gewünscht');
  assert.equal(await page.evaluate(() => window.__schnee.reihe), 1, 'fertiger Schneemann bleibt daneben stehen');
  assert.ok(await page.evaluate(() => window.__schnee.zoom) < 0.6, 'Kamera zieht zum Rollen zurück');
  // Neuladen: Spielstand bleibt
  await page.reload(); await page.waitForSelector('body.ready');
  s = await S(page);
  assert.ok(s.save.teile.includes('zylinder'));
  assert.equal(s.save.gebaut, 1);
  assert.match(await page.locator('#stand').textContent(), /1 Schneemann gebaut · 9 von 32 Teilen/);
  await page.click('#btnAlbum');
  assert.equal(await page.locator('#albumGrid > div').count(), 32);
  assert.equal(await page.locator('#albumGrid > div.zu').count(), 23);
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Gesperrte Teile, Frei bauen, Park, Tagesgeschenk, Ton', async () => {
  const ctx = await kontext(); const { page, fehler } = await oeffne(ctx);
  // Tagesgeschenk am ersten Tag
  assert.ok(await page.locator('#tagBox').isVisible());
  await klick(page, '#tagBox');
  await page.waitForFunction(() => document.getElementById('gName').textContent.length > 0);
  await page.click('#gWeiter');
  let s = await S(page);
  assert.equal(s.mode, 'menu'); assert.equal(s.save.teile.length, 9); assert.ok(s.save.tag);
  assert.ok(await page.locator('#tagBox').isHidden());
  // Frei bauen: Kugeln stehen sofort
  await page.click('#btnFrei');
  s = await S(page);
  assert.equal(s.mode, 'deco'); assert.equal(s.kugeln, 3);
  assert.ok(await page.locator('#btnFertig').isHidden());
  // gesperrtes Teil: nichts passiert außer Hinweis
  await page.locator('#reiter button').nth(1).click();
  await page.locator('#teile button[data-id="krone"]').click();
  assert.equal((await S(page)).bau.hut, undefined);
  assert.ok(await page.locator('#toast').isVisible());
  await tippeTeil(page, 'bommelmuetze_rot');
  await tippeTeil(page, 'reisigbesen');
  // noch einmal antippen nimmt es wieder ab
  await tippeTeil(page, 'reisigbesen');
  s = await S(page);
  assert.deepEqual(s.bau, { hut: 'bommelmuetze_rot' });
  await klick(page, '#btnFertig');
  s = await S(page);
  assert.equal(s.mode, 'fertig'); assert.equal(s.save.park.length, 1); assert.equal(s.save.sterne, 0);
  assert.ok(await page.locator('#geschenkBtn').isHidden(), 'frei bauen gibt kein Geschenk');
  await page.click('#fertigPark');
  assert.equal((await S(page)).mode, 'park');
  assert.match(await page.locator('#parkZahl').textContent(), /1 Schneemann/);
  await page.click('#parkBack');
  assert.equal((await S(page)).mode, 'fertig');
  // Ton aus bleibt aus
  await page.click('#fertigWeiter');
  await page.click('#btnPause');
  await page.click('#pMute');
  assert.equal((await S(page)).save.mute, true);
  await page.click('#pMenu');
  assert.equal(await page.evaluate(() => window.__schnee.musik.an), false, 'Ton aus = keine Musik');
  await page.reload(); await page.waitForSelector('body.ready');
  assert.equal((await S(page)).save.mute, true);
  assert.equal(await page.locator('#mStart').getAttribute('aria-pressed'), 'false');
  assert.ok(await page.locator('#tagBox').isHidden(), 'Tagesgeschenk nur einmal am Tag');
  assert.deepEqual(fehler, []);
  await ctx.close();
});

test('Rechner und voller Schneemann: alles bleibt im Bild, Park mit vielen Schneemännern', async () => {
  const park = Array.from({ length: 25 }, (_, i) => ({ b: { hut: i % 2 ? 'zylinder' : 'krone', arme: 'astarme', augen: 'kohleaugen_paar', nase: 'moehrennase', hand_r: 'luftballon_rot' }, k: i % 3 ? 'fuchs_schal' : null }));
  for (const geraet of [HANDY, { viewport: { width: 1280, height: 800 } }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]) {
    const ctx = await kontext({ geraet, save: { teile: ALLE, park, gebaut: 25, tag: '2099-01-01', stimme: false } });
    const { page, fehler } = await oeffne(ctx);
    await page.click('#btnFrei');
    for (const [id, seite] of [['strohhut_blume'], ['kohleaugen_paar'], ['moehrennase'], ['kohlemund'], ['sonnenbrille'], ['schnurrbart'], ['astarme'], ['superheldenumhang_blau'], ['regenjacke_gelb'], ['sternenschal_blau'], ['tutu_rosa'], ['luftballon_rot', 1], ['reisigbesen', -1]]) {
      await page.evaluate(([a, b]) => window.__schnee.setze(a, b || 0), [id, seite]);
    }
    await page.waitForTimeout(300);
    const lay = await page.evaluate(() => {
      const r = (id) => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return { rects: window.__schnee.rects, hud: r('hud'), leiste: r('leiste'), fertig: r('btnFertig'), app: r('app') };
    });
    assert.equal(lay.rects.length, 13);
    for (const q of lay.rects) {
      assert.ok(q.y >= lay.hud.y + 40, q.id + ' ragt in die Wunschblase');
      assert.ok(q.y + q.h <= lay.leiste.y + 6, q.id + ' ragt in die Leiste');
      assert.ok(q.x >= -2 && q.x + q.w <= lay.app.w + 2, q.id + ' ragt seitlich heraus');
      if (q.platz === 'hut') assert.ok(q.x + q.w <= lay.fertig.x - lay.app.x + 2 || q.y >= lay.fertig.y + lay.fertig.h, 'Hut unter dem Fertig-Knopf');
    }
    await klick(page, '#btnFertig');
    await page.click('#fertigPark');
    assert.match(await page.locator('#parkZahl').textContent(), /26 von 26|26 Schneem/);
    assert.deepEqual(fehler, []);
    await ctx.close();
  }
});
