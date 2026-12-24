// Schneeballschlacht – Browserprüfung auf dem Handy: Startseite -> Kachel -> Menü, erstes Duell nur nach den Hinweisen, alle Gesten, liegen gebliebene Finger,
// Schnee wegwischen, Eis, Niederlage mit Extra-Herz, Endlos mit Herausforderung per Link, Tastatur, viele Bildschirmgrößen. Eigener kleiner Static-Server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const KARTEN = ['hoernchen', 'pinguin', 'fuchs', 'eule', 'baer', 'dach', 'mann', 'zwei', 'dauer'], LEHREN = ['wurf', 'ducken', 'wischen', 'formen', 'rutschen', 'eis', 'hoch', 'kurve', 'ding', 'riese'];
let server, browser, base;

before(async () => {
  server = createServer((req, res) => {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, ''); let f = join(ROOT, p === '/' ? 'index.html' : p);
    if (existsSync(f + '.html') && (!existsSync(f) || statSync(f).isDirectory())) f += '.html';
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${server.address().port}`; browser = await chromium.launch({ args: ['--mute-audio'] });
});
after(async () => { await browser?.close(); server?.close(); });

async function seite({ w = 402, h = 714, save = null, q = '', touch = true, pfad = '/spiele/schneeballschlacht' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }); await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  if (save) await ctx.addInitScript((s) => { if (!localStorage.getItem('schneeballschlacht.v1')) localStorage.setItem('schneeballschlacht.v1', s); }, JSON.stringify(save));
  const p = await ctx.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) fehler.push(m.text()); }); await p.goto(base + pfad + q); if (pfad !== '/') await p.waitForSelector('body.ready');
  const cdp = touch ? await ctx.newCDPSession(p) : null, T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const wisch = async (x0, y0, x1, y1, { bieg = 0, n = 8, ms = 12, ende = true, los = true } = {}) => { if (los) await T('touchStart', x0, y0); for (let i = 1; i <= n; i++) { const u = i / n; await T('touchMove', x0 + (x1 - x0) * u + Math.sin(Math.PI * u) * bieg, y0 + (y1 - y0) * u); await p.waitForTimeout(ms); } if (ende) await T('touchEnd'); };
  return { p, ctx, fehler, T, wisch };
}
const KENNER = { v: 1, sterne: Object.fromEntries(Array.from({ length: 17 }, (_, i) => [i + 1, 2])), gesehen: [...KARTEN, ...LEHREN], musik: false, klang: false };
// Gegner stillstellen, damit Gesten für sich geprüft werden können
const stille = (p, x = 0) => p.evaluate((x) => { const { D } = window.__back; for (const g of D.drueben.leute) { g.unten = false; g.h = 1; g.x = g.zx = x; g.k.weicht = 0; g.skript = (function* () { for (;;) yield; })(); } D.dinge = []; D.ding = null; D.ev.length = 0; window.__wuerfe = []; const alt = D.baelle.push.bind(D.baelle); void alt; }, x);
const los = async (p, nr) => { await p.evaluate((nr) => { window.__back.starte('turnier', nr); }, nr); await p.waitForFunction(() => window.__back.D?.phase === 'kampf' && !window.__back.D.schau && !window.__back.pausiert); };
const wurf = (p) => p.evaluate(() => { const b = window.__back.D.baelle.filter((x) => x.von === 'ich').at(-1); return b && { art: b.art, drall: +b.drall.toFixed(2), x1: +b.x1.toFixed(2), dauer: b.dauer }; });

test('Startseite: Kachel bei Neu und Freunde führt ins Menü, Titel und Knöpfe sind da', async () => {
  const { p, ctx, fehler } = await seite({ pfad: '/' }); assert.equal(await p.locator('#neu .kachel[data-slug="schneeballschlacht"]').count(), 1); const k = p.locator('#freunde .kachel[data-slug="schneeballschlacht"] a'); await k.scrollIntoViewIfNeeded(); await k.click(); await p.waitForSelector('body.ready');
  assert.match(p.url(), /\/spiele\/schneeballschlacht$/); assert.equal(await p.locator('#titel img').getAttribute('alt'), 'Schneeballschlacht'); assert.match(await p.textContent('#btnStart'), /Duell 1 gegen Hoppel/); for (const id of ['btnFreund', 'btnTurnier', 'btnDauer']) assert.ok(await p.isVisible('#' + id)); assert.deepEqual(fehler, []); await ctx.close();
});

test('Erstes Duell: Wer nur den Hinweisen folgt, gewinnt und bekommt Sterne', { timeout: 90000 }, async () => {
  const { p, ctx, fehler, T, wisch } = await seite(); await p.tap('#btnStart'); let halt = false; const texte = new Set(), t0 = Date.now();
  while (Date.now() - t0 < 75000) {
    const z = await p.evaluate(() => { const { D, S, tipp } = window.__back, g = D.drueben.leute[0], e = document.getElementById('tipp'); return { ende: document.getElementById('ende').open, id: tipp?.id || '', text: e.hidden ? '' : e.textContent, x: g?.kopfX, y: g?.kopfY, h: g?.h, vorrat: D.ich.vorrat, gefahr: D.baelle.some((b) => b.von !== 'ich') || g?.pose === 'holt', phase: D.phase, schnee: S.bedeckt }; });
    if (z.ende) break; if (z.text) texte.add(z.text); if (z.id === 'wischen' || z.schnee > 0.05) { if (halt) { await T('touchEnd'); halt = false; } for (const y of [190, 280, 370]) await wisch(40, y, 360, y + 40, { ms: 6 }); continue; }
    if (z.id === 'ducken' || z.id === 'formen' || !z.vorrat || z.gefahr && z.id !== 'wurf' || halt && z.vorrat < 3) { if (!halt) { await T('touchStart', 210, 560); halt = true; } await p.waitForTimeout(80); continue; }
    if (halt) { await T('touchEnd'); halt = false; } if (z.phase === 'kampf' && z.h > 0.8) { await wisch(205, 600, z.x, z.y + 15); await p.waitForTimeout(450); } else await p.waitForTimeout(60);
  }
  assert.ok(await p.evaluate(() => document.getElementById('ende').open), 'Duell ist zu Ende'); assert.ok([...texte].some((x) => /Wisch zu Hoppel/.test(x))); assert.ok([...texte].some((x) => /ducken!|Unten bleiben/.test(x)), [...texte].join(' | ')); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('schneeballschlacht.v1'))); assert.ok(s.sterne[1] >= 1); assert.ok(s.gesehen.includes('ducken'));
  await p.click('#btnNaechstes'); await p.waitForSelector('#neu[open]'); assert.match(await p.textContent('#neuTitel'), /Flitz/); assert.deepEqual(fehler, []); await ctx.close();
});

test('Gesten: gerade, hoch, Kurve, Antippen, Halten, Rutschen, Schnippen aus der Deckung', { timeout: 60000 }, async () => {
  const { p, ctx, fehler, T, wisch } = await seite({ save: KENNER }); await los(p, 2); await stille(p, 0.6); await p.waitForTimeout(80); const k = await p.evaluate(() => { const { S, D } = window.__back; return { ...S.vonDrueben(0.6), h: S.P.himmel, kopf: S.P.kopf, bod: S.h }; }), vorrat = () => p.evaluate(() => { const D = window.__back.D; D.ich.vorrat = 5; D.ich.sperre = 0; D.baelle.length = 0; D.drueben.leute[0].herzen = 9; });
  await vorrat(); await wisch(210, 600, k.x, k.kopf + 20); let w = await wurf(p); assert.equal(w.art, 'flach'); assert.ok(Math.abs(w.x1 - 0.6) < 0.3, `Ziel ${w.x1}`); assert.equal(w.drall, 0);
  await vorrat(); await wisch(210, 600, k.x, k.h - 40); assert.equal((await wurf(p)).art, 'hoch');
  await vorrat(); await wisch(210, 600, 210, k.kopf + 20, { bieg: 90 }); assert.ok((await wurf(p)).drall > 0.4); await vorrat(); await wisch(210, 600, 210, k.kopf + 20, { bieg: -90 }); assert.ok((await wurf(p)).drall < -0.4);
  await vorrat(); await T('touchStart', k.x, k.y); await p.waitForTimeout(40); await T('touchEnd'); w = await wurf(p); assert.equal(w.art, 'flach'); assert.ok(w.dauer > 0.85, 'Antippen wirft langsamer');
  await vorrat(); await T('touchStart', 200, 560); await p.waitForTimeout(600); assert.ok(await p.evaluate(() => window.__back.D.ich.unten && window.__back.D.ich.h < 0.1)); await wisch(200, 560, 300, 562, { n: 10, ms: 30, los: false, ende: false }); await p.waitForTimeout(350); const x = await p.evaluate(() => window.__back.D.ich.x); assert.ok(x > 0.8, `gerutscht bis ${x}`); assert.equal(await wurf(p), undefined);
  await wisch(300, 562, 290, 330, { n: 6, ms: 12, los: false }); assert.ok(await wurf(p), 'Schnippen wirft aus der Deckung'); await p.waitForTimeout(250); assert.equal(await p.evaluate(() => window.__back.D.ich.haelt), false); assert.deepEqual(fehler, []); await ctx.close();
});

test('Ein liegen gebliebener Finger stört weder Start noch Ende noch das nächste Duell', { timeout: 60000 }, async () => {
  const { p, ctx, fehler, T, wisch } = await seite({ save: KENNER }); await T('touchStart', 200, 300); await p.evaluate(() => { window.__back.starte('turnier', 2); }); for (let i = 0; i < 12; i++) { await T('touchMove', 200 + i * 6, 300 + i * 20); await p.waitForTimeout(70); }
  await p.waitForFunction(() => window.__back.D.phase === 'kampf'); await T('touchMove', 220, 420); await p.waitForTimeout(200); await T('touchEnd'); await T('touchStart', 200, 560); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => window.__back.D.ich.unten));
  await p.evaluate(() => { window.__back.D.drueben.leute[0].herzen = 0; }); await wisch(200, 560, 260, 400, { los: false, ende: false, n: 30, ms: 30 }); await p.waitForSelector('#ende[open]'); await T('touchEnd'); await p.click('#btnNaechstes'); await p.waitForFunction(() => window.__back.D.phase === 'kampf'); await p.waitForTimeout(200);
  const z = await p.evaluate(() => { const { D } = window.__back; return { haelt: D.ich.haelt, werte: [D.ich.x, D.ich.h, ...D.drueben.leute.map((g) => g.x)] }; }); assert.equal(z.haelt, false); assert.ok(z.werte.every(Number.isFinite)); assert.deepEqual(fehler, []); await ctx.close();
});

test('Schnee auf der Scheibe: Wischen räumt ihn weg und wirft dabei nicht, sonst schmilzt er. Eis lässt sich wegreiben', { timeout: 60000 }, async () => {
  const { p, ctx, fehler, wisch } = await seite({ save: KENNER }); await los(p, 2); await stille(p); const treffer = (art) => p.evaluate((art) => { const D = window.__back.D; D.ich.schutz = 0; D.baelle.push({ id: 1, von: 'drueben', wer: D.drueben.leute[0], art, x0: 0, x1: D.ich.x, drall: 0, t: 0, dauer: 0.1 }); }, art), bedeckt = () => p.evaluate(() => window.__back.S.bedeckt);
  await treffer('flach'); await p.waitForTimeout(600); assert.ok(await bedeckt() > 0.15, 'Klatscher sitzt'); assert.equal(await p.evaluate(() => window.__back.D.ich.herzen), 4); await p.evaluate(() => { const D = window.__back.D; D.zahl.wuerfe = 0; for (const g of D.drueben.leute) { g.skript = (function* () { for (;;) yield; })(); } });
  for (let y = 130; y <= 480; y += 45) await wisch(y % 2 ? 370 : 200, y, 30, y, { ms: 5 }); for (let y = 130; y <= 480; y += 45) await wisch(200, y, 380, y, { ms: 5 }); assert.ok(await bedeckt() < 0.1, `Rest ${await bedeckt()}`); assert.equal(await p.evaluate(() => window.__back.D.zahl.wuerfe), 0);
  await p.waitForTimeout(900); await treffer('eis'); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => window.__back.D.ich.gefroren > 1.5)); for (let i = 0; i < 6; i++) await wisch(60, 200 + i * 60, 350, 230 + i * 60, { ms: 6 }); await p.waitForTimeout(80); assert.equal(await p.evaluate(() => window.__back.D.ich.gefroren), 0); assert.deepEqual(fehler, []); await ctx.close();
});

test('Niederlage: Revanche mit Extra-Herz, Turnierübersicht, Pause und Schalter', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite({ save: { ...KENNER, sterne: { 1: 3, 2: 2 } } }); await p.tap('#btnTurnier'); assert.equal(await p.locator('.reihe button:not(:disabled)').count(), 3); await p.locator('.reihe button').nth(1).tap(); await p.waitForFunction(() => window.__back.D.phase === 'kampf');
  await p.tap('#btnPause'); assert.ok(await p.evaluate(() => window.__back.pausiert)); await p.tap('#swKlang'); assert.equal(await p.getAttribute('#swKlang', 'aria-checked'), 'true'); await p.tap('#btnWeiter'); assert.equal(await p.evaluate(() => window.__back.pausiert), false);
  await p.evaluate(() => { window.__back.D.ich.herzen = 0; }); await p.waitForSelector('#ende[open]'); assert.match(await p.textContent('#endeTitel'), /eingeschneit/); assert.match(await p.textContent('#endeText'), /Extra-Herz/); assert.ok(await p.isHidden('#btnNaechstes')); await p.tap('#btnNochmal'); await p.waitForFunction(() => window.__back.D.phase === 'start' || window.__back.D.phase === 'kampf'); assert.equal(await p.evaluate(() => window.__back.D.ich.herzen), 6);
  assert.equal(await p.locator('#meine .herz').count(), 6); assert.deepEqual(fehler, []); await ctx.close();
});

test('Endlos: Herausforderung per Link, Rekord bleibt gespeichert', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite({ save: KENNER, q: '?n=2' }); assert.match(await p.textContent('#ziel'), /mehr als 2 Tiere/); await p.tap('#ziel button'); await p.waitForFunction(() => window.__back.D.phase === 'kampf' && window.__back.D.endlos);
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { window.__back.D.drueben.leute[0].herzen = 0; }); await p.waitForFunction((n) => window.__back.D.geschafft === n, i + 1); } assert.equal((await p.textContent('#stand')).trim(), '3 geschafft'); await p.evaluate(() => { window.__back.D.ich.herzen = 0; }); await p.waitForSelector('#ende[open]');
  assert.match(await p.textContent('#endeTitel'), /3 Tiere/); assert.match(await p.textContent('#endeText'), /Herausforderung gewonnen/); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('schneeballschlacht.v1')).rekord), 3); await p.tap('#btnMenue'); assert.match(await p.textContent('#dauerInfo'), /3 Tiere/); assert.deepEqual(fehler, []); await ctx.close();
});

test('Am Rechner: Leertaste duckt, Pfeile rutschen, W und E werfen, P macht Pause', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite({ save: KENNER, w: 1280, h: 800, touch: false }); await los(p, 2); await stille(p, 0.4); await p.keyboard.down(' '); await p.waitForTimeout(250); assert.ok(await p.evaluate(() => window.__back.D.ich.unten)); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => window.__back.D.ich.x) > 0.5); await p.keyboard.up('ArrowRight'); await p.keyboard.up(' ');
  await p.keyboard.press('w'); assert.equal((await wurf(p)).art, 'flach'); await p.waitForTimeout(350); await p.keyboard.press('e'); assert.equal((await wurf(p)).art, 'hoch'); await p.keyboard.press('p'); assert.ok(await p.evaluate(() => document.getElementById('pause').open)); assert.deepEqual(fehler, []); await ctx.close();
});

for (const [w, h] of [[320, 568], [360, 640], [402, 714], [390, 844], [820, 1180], [844, 390], [1024, 768], [1440, 900]]) test(`Ansicht ${w}x${h}: nichts ragt heraus oder überdeckt sich`, async () => {
  const { p, ctx, fehler } = await seite({ w, h, save: KENNER, touch: w < 1000 }); const passt = (sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, l: r.left, t: r.top, r: r.right, b: r.bottom }; }), sel), drin = (l) => { for (const r of l) assert.ok(r.l >= -1 && r.t >= -1 && r.r <= w + 1 && r.b <= h + 1, `${r.id} ragt heraus: ${JSON.stringify(r)}`); };
  await p.waitForTimeout(150); const m = await passt('#menu button,#titel img,.pz-home'); drin(m); const titel = m.find((x) => x.id === '' || x.id === undefined) || m[1]; for (const k of m.filter((x) => /^btn/.test(x.id))) assert.ok(k.t >= titel.b - 6 || k.l >= titel.r - 2 || titel === k, `${k.id} überdeckt den Titel`);
  await los(p, 17); await p.waitForTimeout(100); const s = await passt('#kampf .tafel,#kampf .gegner,#btnPause'); drin(s); for (const a of s) for (const b of s) if (a !== b) assert.ok(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, `${a.id} liegt auf ${b.id}`);
  await p.evaluate(() => { window.__back.D.ich.herzen = 0; }); await p.waitForSelector('#ende[open]'); await p.waitForTimeout(350); drin(await passt('#ende')); assert.deepEqual(fehler, []); await ctx.close();
});
