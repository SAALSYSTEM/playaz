// Guten Rutsch! – Browserprüfung auf dem Handy: Schleuder mit dem Finger, lenken, landen, Salto, Hinweise, Ende mit Blitzerfoto, Rekord nach dem Neuladen,
// Herausforderung per Link, Strecke des Tages, Büdchen, Pause, Tastatur, alle Stadtteile und Tageszeiten, Bildschirmgrößen. Eigener kleiner Static-Server.
// Die Uhr läuft im Takt der Prüfung (window.__bild), damit die langsame Software-Grafik nichts verfälscht. node --test --test-concurrency=1 tests/guten-rutsch-browser.test.mjs
import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
function ladePlaywright() { const req = createRequire(import.meta.url); try { return req('playwright'); } catch (e) {} try { return req(join(execSync('npm root -g').toString().trim(), 'playwright')); } catch (e) {} return req('/opt/npm-tools/node_modules/playwright'); }
const { chromium } = ladePlaywright(), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
let server, browser, base; const offen = [];

before(async () => {
  server = createServer((req, res) => { const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, ''); let f = join(ROOT, p); if (existsSync(f + '.html') && (!existsSync(f) || statSync(f).isDirectory())) f += '.html'; if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); } res.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); res.end(readFileSync(f)); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${server.address().port}`;
  const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; try { browser = await chromium.launch({ args }); } catch (e) { browser = await chromium.launch({ args, executablePath: '/usr/bin/google-chrome' }); }
});
after(async () => { await browser?.close(); server?.close(); });
afterEach(async () => { while (offen.length) await offen.pop().close().catch(() => {}); });

async function oeffne({ q = '?schnell&seed=5', b = 390, h = 844, save = null, mobil = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: b, height: h }, hasTouch: mobil, isMobile: mobil }); offen.push(ctx);
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' })); await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await ctx.addInitScript(() => { let t = 1000; const l = []; window.requestAnimationFrame = (f) => { l.push(f); return l.length; }; window.__bild = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of l.splice(0)) f(t); } }; performance.now = () => t; Object.defineProperty(Event.prototype, 'timeStamp', { get: () => t }); });
  if (save) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('gesetzt')) { localStorage.setItem('gutenrutsch.v1', s); sessionStorage.setItem('gesetzt', '1'); } }, JSON.stringify(save));
  const page = await ctx.newPage(), fehler = []; page.on('pageerror', (e) => fehler.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); }); page.on('response', (r) => { if (r.status() >= 400) fehler.push(r.status() + ' ' + r.url()); });
  const lade = async (z) => { await page.goto(base + '/spiele/guten-rutsch' + z); await page.waitForSelector('body.ready', { timeout: 60000 }); await page.evaluate(() => window.__bild(3)); }; await lade(q);
  const cdp = await ctx.newCDPSession(page), finger = (type, x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), bild = (n) => page.evaluate((k) => window.__bild(k), n);
  const st = () => page.evaluate(() => { const G = window.__gr, s = G.st; return { phase: s.phase, m: G.E.meter(s), x: s.x, luft: s.luft, tauch: s.tauch, salto: s.salto, seed: s.seed, kam: s.kam, ansicht: G.ansicht, zug: G.ui.zug }; });
  return { ctx, page, fehler, finger, bild, st, lade };
}
// Test-Spieler fährt bis zu einer Marke, der Räumdienst bleibt auf Abstand
const bis = (page, m, wunsch = '') => page.evaluate(([m, wunsch]) => { const G = window.__gr, b = G.E.bot({ seed: 3, reaktion: 0.2, fehler: 0, tricks: 0, tauchen: 0.6, zittern: 0.1, wissen: 0.3 }); if (G.ansicht === 'menu') G.los(0.95); let n = 0; while (G.st.phase === 'fahrt' && n++ < 60000 && !(G.E.meter(G.st) >= m && (!wunsch || G.st.luft && G.st.tLuft > 0.2 && G.st.vy > 0))) { G.st.pflug.s = Math.min(G.st.pflug.s, G.st.s - 50); G.takte(1, b); } window.__bild(2); }, [m, wunsch]);
const fangen = async (page) => { await page.evaluate(() => { const G = window.__gr; G.st.schwein = 0; G.st.pflug.s = G.st.s - 3; window.__bild(3); }); await page.waitForSelector('#ende[open]'); };
const passt = async (page, wo) => { const r = await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]); assert.deepEqual(r, [true, true], wo + ': nichts ragt hinaus'); };

test('Schleuder spannen, loslassen, mit dem Finger lenken, in der Luft runter- und hochwischen', async () => {
  const { page, fehler, finger, bild, st } = await oeffne(); await passt(page, 'Menü'); assert.match(await page.textContent('#btnStart'), /Zieh Pitter zurück/); assert.match(await page.textContent('#rekord'), /Dom/);
  await finger('touchStart', 195, 470); await finger('touchMove', 195, 480); await bild(2); await finger('touchEnd'); await bild(2); assert.equal((await st()).ansicht, 'menu', 'ein Tipp startet nicht aus Versehen');
  await finger('touchStart', 195, 470); for (let i = 1; i <= 8; i++) { await finger('touchMove', 195, 470 + i * 22); await bild(1); } assert.ok((await st()).zug > 2); await finger('touchEnd'); await bild(5); let s = await st(); assert.equal(s.ansicht, 'fahrt'); assert.equal(s.phase, 'fahrt');
  await finger('touchStart', 200, 600); for (let i = 1; i <= 8; i++) { await finger('touchMove', 200 + i * 9, 600); await bild(2); } s = await st(); assert.ok(s.x > 0.8, 'nach rechts'); for (let i = 1; i <= 12; i++) { await finger('touchMove', 272 - i * 13, 600); await bild(3); } await bild(12); { const z = await st(); assert.ok(z.x < s.x - 1.5, `zurück nach links: ${s.x} -> ${z.x}`); } await finger('touchEnd');
  await bis(page, 130, 'luft'); assert.ok((await st()).luft); await finger('touchStart', 200, 500); await bild(1); for (let i = 1; i <= 4; i++) { await finger('touchMove', 200, 500 + i * 16); await bild(1); } assert.ok((await st()).tauch, 'runterwischen = schneller landen'); await finger('touchEnd');
  await bis(page, 330, 'luft'); await finger('touchStart', 200, 600); await bild(1); for (let i = 1; i <= 4; i++) { await finger('touchMove', 200, 600 - i * 16); await bild(1); } assert.ok((await st()).salto > 0, 'hochwischen = Salto'); await finger('touchEnd'); assert.deepEqual(fehler, []);
});

test('Beim ersten Mal erscheinen Hinweise, danach nie wieder', async () => {
  const { page, fehler } = await oeffne({ q: '?schnell&hinweise&seed=5' }); await page.evaluate(() => { const G = window.__gr, b = G.E.bot({ seed: 3, fehler: 0, tricks: 0, tauchen: 0, wissen: 0.3 }); G.los(0.95); G.auto = (s) => { s.pflug.s = Math.min(s.pflug.s, s.s - 50); return { ...b(s), hoch: false, runter: false }; }; });
  await page.waitForFunction(() => { window.__bild(2); return /Lenken/.test(document.getElementById('hinweis').textContent); }, null, { polling: 20 }); await page.evaluate(() => { window.__gr.S.R.render = () => {}; });   // ab hier zählt nur der Ablauf, nicht das Bild
  await page.waitForFunction(() => { window.__bild(3); return /Runterwischen/.test(document.getElementById('hinweis').textContent) && !document.getElementById('hinweis').hidden; }, null, { timeout: 60000, polling: 20 });
  await page.evaluate(() => { const G = window.__gr, a = G.auto; G.auto = (s) => ({ ...a(s), runter: true }); window.__bild(20); G.auto = a; }); assert.ok((await page.evaluate(() => window.__gr.save.gelernt)).includes('landen')); assert.ok(await page.isHidden('#hinweis')); assert.deepEqual(fehler, []);
});

test('Abgeräumt: Endkarte mit Blitzerfoto, Auftrag, Rekord bleibt nach dem Neuladen, Nochmal geht sofort', async () => {
  const { page, fehler, st, bild, lade } = await oeffne(); await bis(page, 420); await fangen(page); const s = await st(); await page.waitForTimeout(350); await passt(page, 'Endkarte');
  assert.equal(await page.textContent('#endeMeter'), s.m.toLocaleString('de-DE')); assert.match(await page.textContent('#endeText'), /Noch \d+ Meter bis zum Stadttor/); assert.match(await page.textContent('#endeAuftrag'), /Auftrag geschafft: Rutsche 300 Meter weit/);
  assert.ok(await page.isVisible('#btnFoto')); const hell = await page.evaluate(() => { const c = document.getElementById('fotoGross'), d = c.getContext('2d').getImageData(0, 80, c.width, 400).data, h = new Set(); for (let i = 0; i < d.length; i += 400) h.add(d[i] >> 4); return h.size; }); assert.ok(hell > 9, 'das Foto zeigt etwas');
  await page.click('#btnFoto'); assert.ok(await page.isVisible('#foto[open]')); await page.click('#btnFotoZu'); const save = await page.evaluate(() => JSON.parse(localStorage.getItem('gutenrutsch.v1'))); assert.equal(save.rekord, s.m); assert.equal(save.auftrag, 1); assert.equal(save.kam, s.kam + 20);
  await page.click('#btnNochmal'); await bild(3); assert.equal((await st()).ansicht, 'menu'); assert.ok(await page.isHidden('#auftrag')); await lade('?schnell'); assert.match(await page.textContent('#rekord'), new RegExp(s.m.toLocaleString('de-DE').replace('.', '\\.'))); assert.deepEqual(fehler, []);
});

test('Herausforderung per Link: gleiche Strecke, Ziel in der Anzeige, geschlagen oder nicht', async () => {
  const { page, fehler, st } = await oeffne({ q: '?schnell&s=4242&m=300' }); assert.match(await page.textContent('#ziel'), /300 Meter/); assert.equal((await st()).seed, 4242); await bis(page, 340); await fangen(page); assert.equal(await page.textContent('#endeTitel'), 'Gewonnen!');
  await page.click('#btnNochmal'); assert.equal((await st()).seed, 4242, 'Nochmal bleibt auf derselben Strecke'); await bis(page, 100); await fangen(page); assert.match(await page.textContent('#endeText'), /fehlen noch \d+ Meter/); await page.click('#btnMenue'); await page.click('#ziel button'); assert.ok(await page.isHidden('#ziel')); assert.ok(!page.url().includes('s=4242')); assert.deepEqual(fehler, []);
  const geteilt = await page.evaluate(async () => { let text = ''; navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { text = t; } }, configurable: true }); const G = window.__gr; G.los(0.9); G.takte(200, G.E.bot({})); G.st.pflug.s = G.st.s - 3; window.__bild(3); await new Promise((r) => setTimeout(r, 60)); document.getElementById('btnTeilen').click(); await new Promise((r) => setTimeout(r, 60)); return [text, G.st.seed, G.E.meter(G.st)]; });
  assert.ok(geteilt[0].includes(`/spiele/guten-rutsch?s=${geteilt[1]}&m=${geteilt[2]}`), geteilt[0]);
});

test('Strecke des Tages ist für alle gleich, ohne Ausrüstung und mit eigenem Bestwert', async () => {
  const a = await oeffne({ q: '?schnell', save: { v: 1, ausr: { schal: 4, seife: 4, schirm: 4 } } }), b = await oeffne({ q: '?schnell' }); for (const o of [a, b]) await o.page.click('#btnTag'); const [x, y] = [await a.st(), await b.st()]; assert.equal(x.seed, y.seed); assert.equal(await a.page.evaluate(() => window.__gr.st.ausr.schal), 0);
  await bis(a.page, 200); await fangen(a.page); await a.page.click('#btnMenue'); assert.match(await a.page.textContent('#tagInfo'), /Dein Bester: \d+ m/); assert.deepEqual([...a.fehler, ...b.fehler], []);
});

test('Büdchen: kaufen, auswählen, Ausrüstung, zu wenig Kamelle; Auswahl bleibt', async () => {
  const { page, fehler, lade } = await oeffne({ save: { v: 1, kam: 500, rekord: 900 } }); await page.click('#btnBude'); await page.waitForSelector('#w-schlitten button'); await page.click('#w-schlitten button[data-id="blech"]'); await page.waitForFunction(() => window.__gr.save.schlitten === 'blech'); assert.equal(await page.textContent('#budeKam'), '380');
  await page.click('#w-schlitten button[data-id="sofa"]'); assert.match(await page.textContent('#toast'), /fehlen noch 720/); await page.click('#w-spur button[data-id="blau"]'); await page.click('#w-ausr button[data-id="schal"]'); await page.waitForFunction(() => window.__gr.save.ausr.schal === 1); assert.equal(await page.evaluate(() => window.__gr.save.kam), 240);
  await page.click('#btnZurueck'); await page.waitForFunction(() => window.__gr.ansicht === 'menu'); await lade('?schnell'); assert.deepEqual(await page.evaluate(() => [window.__gr.ui.schlitten, window.__gr.save.spur, window.__gr.st.ausr.schal]), ['blech', 'blau', 1]); assert.deepEqual(fehler, []);
});

test('Alle Rutschgeräte, Figuren, Stadtteile und Tageszeiten zeichnen ohne Fehler und mit wenigen Zeichenaufrufen', async () => {
  const { page, fehler } = await oeffne({ save: { v: 1, figuren: ['clown', 'gardist', 'biene', 'cowboy'], schlittenDa: ['blech', 'reifen', 'reibekuchen', 'wanne', 'sofa'], spuren: ['blau', 'konfetti', 'regenbogen', 'gold'] } });
  for (const [figur, schlitten, spur] of [['clown', 'blech', 'konfetti'], ['gardist', 'reifen', 'regenbogen'], ['biene', 'reibekuchen', 'gold'], ['cowboy', 'wanne', 'blau'], ['pitter', 'sofa', 'ringel']]) { await page.evaluate(async ([figur, schlitten, spur]) => { const G = window.__gr; Object.assign(G.save, { figur, schlitten, spur }); await G.S.nachladen([schlitten]); G.bereit('frei'); }, [figur, schlitten, spur]); await bis(page, 250); assert.ok(await page.evaluate(() => !!window.__gr.foto), figur + ' wurde geblitzt'); }
  await page.evaluate(() => window.__gr.bereit('frei')); for (const m of [700, 1200, 1700, 2000, 2400, 2900, 5600, 8400]) { await bis(page, m); const n = await page.evaluate(() => window.__gr.S.aufrufe()); assert.ok(n > 8 && n < 110, `${m} m: ${n} Zeichenaufrufe`); } assert.deepEqual(fehler, []);
});

test('Pitter bleibt immer im Bild, auch beim weiten Domsprung', async () => {
  for (const [b, h, seed] of [[390, 844, 77], [360, 640, 4242], [844, 390, 5], [1280, 800, 77]]) {
    const { page, fehler } = await oeffne({ b, h, q: `?schnell&seed=${seed}`, mobil: b < 1000 }); await bis(page, 1560);
    const r = await page.evaluate(() => { const G = window.__gr, bot = G.E.bot({ seed: 9, tauchen: 0, tricks: 0, fehler: 0 }), S = G.S, l = { oben: -9, unten: 9, seite: 0, lang: 0 }; S.R.render = () => {}; G.auto = bot; window.__bild(60);
      while (G.E.meter(G.st) < 1980 && G.st.phase === 'fahrt') { G.st.pflug.s = Math.min(G.st.pflug.s, G.st.s - 60); window.__bild(1); S.kam.updateMatrixWorld(); const v = S.held.clone(); v.y += 1; v.project(S.kam); l.oben = Math.max(l.oben, v.y); l.unten = Math.min(l.unten, v.y); l.seite = Math.max(l.seite, Math.abs(v.x)); l.lang = Math.max(l.lang, G.st.luft ? G.st.tLuft : 0); } return l; });
    assert.ok(r.lang > 2.6 && r.oben < 0.8 && r.unten > -0.85 && r.seite < 0.95, `${b}x${h} ${JSON.stringify(r)}`); assert.deepEqual(fehler, []);
  }
});

test('Alle vier Jecken sind zu sehen, nicht nur ihre Spuren; späte Bilder laden im Hintergrund nach', async () => {
  const { page, fehler } = await oeffne(); await page.waitForSelector('body.komplett', { timeout: 60000 });
  const r = await page.evaluate(() => { const G = window.__gr, S = G.S, bot = G.E.bot({ seed: 3, tauchen: 0.3 }), da = {}; S.R.render = () => {}; G.los(0.95); G.auto = bot; let n = 0;
    while (Object.keys(da).length < 4 && n++ < 60000 && G.st.phase === 'fahrt') { G.st.pflug.s = Math.min(G.st.pflug.s, G.st.s - 60); window.__bild(1); G.st.jecke.forEach((j, i) => { if (j && j.s > G.st.s + 2 && j.s < G.st.s + 60) da[j.art] = S.jecke[i].G.visible; }); } return da; });
  assert.deepEqual(r, { clown: true, gardist: true, biene: true, cowboy: true }); assert.deepEqual(fehler, []);
});

test('Tastatur und Pause am Rechner, Pause beim Wegschalten', async () => {
  const { page, fehler, bild, st } = await oeffne({ b: 1280, h: 800, mobil: false }); await passt(page, 'Rechner'); await page.keyboard.press('Space'); await bild(40); assert.equal((await st()).phase, 'fahrt'); await page.keyboard.down('ArrowLeft'); await bild(25); assert.ok((await st()).x < -1.2); await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('KeyP'); assert.ok(await page.isVisible('#pause[open]')); const vor = (await st()).m; await bild(30); assert.equal((await st()).m, vor); await page.click('#swMusik'); assert.equal(await page.getAttribute('#swMusik', 'aria-checked'), 'false'); await page.click('#btnWeiter'); await bild(20); assert.ok((await st()).m > vor);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.ok(await page.isVisible('#pause[open]')); assert.deepEqual(fehler, []);
});

test('Kleine und große Bildschirme: Menü, Fahrt, Endkarte und Büdchen passen', async () => {
  for (const [b, h] of [[320, 568], [360, 640], [430, 932], [844, 390], [768, 1024]]) {
    const { page, fehler, bild } = await oeffne({ b, h }); await passt(page, `${b}x${h} Menü`); const frei = await page.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); return [r('titel').top >= 0, r('btnBude').bottom <= innerHeight, r('titel').bottom < r('btnStart').top + 4]; }); assert.deepEqual(frei, [true, true, true], `${b}x${h} Menü ${frei}`);
    await bis(page, 260); await fangen(page); await bild(30); await page.evaluate(() => Promise.all(document.getElementById('ende').getAnimations().map((a) => a.finished))); const k = await page.evaluate(() => { const e = document.getElementById('ende').getBoundingClientRect(), n = document.getElementById('btnNochmal').getBoundingClientRect(); return [e.top >= 0 && e.bottom <= innerHeight, e.left >= 0 && e.right <= innerWidth, n.bottom <= innerHeight]; }); assert.deepEqual(k, [true, true, true], `${b}x${h} Endkarte ${k}`);
    await page.click('#btnMenue'); await page.click('#btnBude'); await page.waitForSelector('#w-spur button'); assert.ok(await page.evaluate(() => document.querySelector('.regal').scrollWidth <= innerWidth), `${b}x${h} Büdchen`); assert.deepEqual(fehler, []);
  }
});
