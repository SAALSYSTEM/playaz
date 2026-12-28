// Hitzköpfe – Browserprüfung auf dem Handy: Startseite -> Kachel -> Menü, ganze Partie nur mit dem Finger, Rauswurf und Rache, alle Tischgrößen nacheinander,
// Bildschirmgrößen, Tastatur, Pause, Werfen, ohne Server. Eigener kleiner Static-Server, die Live-Tische prüft hitzkoepfe-tisch.test.mjs.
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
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

async function seite({ w = 390, h = 664, save = null, q = '?schnell', touch = true, pfad = '/spiele/hitzkoepfe', ruhig = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: ruhig ? 'reduce' : 'no-preference' }); await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  if (save) await ctx.addInitScript((s) => { if (!localStorage.getItem('hitzkoepfe.v1')) localStorage.setItem('hitzkoepfe.v1', s); }, JSON.stringify({ v: 1, ...save }));
  const p = await ctx.newPage(), fehler = []; p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) fehler.push(m.text()); }); await p.goto(base + pfad + q); return { p, ctx, fehler };
}
const tipp = (p, wo) => (typeof wo === 'string' ? p.tap(wo) : p.touchscreen.tap(wo.x, wo.y));
async function allein(p, n = 4, laenge = 'kurz', klick = 'tap') { await p[klick]('#btnAllein'); await p[klick](`#groessen button:nth-child(${n / 2 - 1})`); await p[klick](`#laengen button:nth-child(${laenge === 'kurz' ? 1 : 2})`); await p[klick]('#btnLos'); await p.waitForFunction((n) => window.__hk.ort === 'spiel' && window.__hk.raum.n === n && window.__hk.B.figuren.length === n, n); }
// Stellt eine Lage: ich stehe auf q, die Gegnerfigur auf dem Feld q + w. wer = 'ich' würfelt selbst, 'er' wirft mich raus. Der Würfel zeigt w.
const stelle = (p, wer, w = 3) => p.evaluate(({ wer, w }) => {
  const { R, quelle, raum } = window.__hk, T = quelle.T, G = T.G, ich = raum.ich, er = (ich + 1) % T.n, a = wer === 'ich' ? ich : er, b = wer === 'ich' ? er : ich, now = quelle.jetzt(); let q = 2; const ziel = (x) => (R.feld(G, a, x + w) - R.feld(G, b, 0) + G.ring) % G.ring; while (ziel(q) < 1 || ziel(q) >= G.weg - 6) q++;
  G.pos = G.pos.map((_, p) => Array.from({ length: G.k }, (_, i) => (i ? -1 : p === a ? q : p === b ? ziel(q) : -1))); G.becher.forEach((x, c) => Object.assign(x, { p: c ? (a + 2) % T.n : a, ph: 'wurf', ab: now, bis: now + (c ? 1e6 : wer === 'ich' ? 12000 : 250), v: 1, w: 0, opt: [], zuSpaet: false }));
  T.ev = []; T.spaeter = []; R.setzeZufall(() => (w - 0.5) / 6); quelle.wecke(); return { a, b, q };
}, { wer, w });
const wuerfle = async (p) => { await p.waitForFunction(() => document.getElementById('becher').classList.contains('dran')); await tipp(p, '#becher'); };

test('Startseite: Kachel bei Neu und Freunde führt ins Menü', async () => {
  const { p, ctx, fehler } = await seite({ pfad: '/', q: '' }); assert.equal(await p.locator('#neu .kachel[data-slug="hitzkoepfe"]').count(), 1); const k = p.locator('#freunde .kachel[data-slug="hitzkoepfe"] a'); await k.scrollIntoViewIfNeeded(); await k.tap(); await p.waitForSelector('#btnSuche');
  assert.match(p.url(), /\/spiele\/hitzkoepfe$/); assert.equal(await p.locator('#titel img').getAttribute('alt'), 'Hitzköpfe'); assert.equal(await p.locator('#bilanz').isHidden(), true); for (const id of ['#btnSuche', '#btnFreunde', '#btnAllein', '#btnHilfe', '#btnTon']) assert.ok(await p.locator(id).isVisible(), id); assert.deepEqual(fehler, []); await ctx.close();
});

test('Ganze Partie nur mit dem Finger: Becher halten, Figur antippen, Ende, Nochmal', { timeout: 150000 }, async () => {
  const { p, ctx, fehler } = await seite({ save: { figur: 'gelb' } }); await allein(p, 4, 'kurz'); await p.evaluate(() => { window.__hk.tempo = 8; }); const t0 = Date.now(); let wuerfe = 0, wahlen = 0;
  while (Date.now() - t0 < 120000) {
    const z = await p.evaluate(() => { const { B, wahl, raum } = window.__hk, b = document.getElementById('becher').getBoundingClientRect(), z = wahl.at(-1), f = z && B.bildschirm(z.raus || wahl.length % 2 ? B.ort(raum.ich, z.k, z.nach) : B.figuren[raum.ich][z.k]); return { ende: document.getElementById('ende').open, dran: document.getElementById('becher').classList.contains('dran'), b: { x: b.x + b.width / 2, y: b.y + b.height / 2 }, f }; });
    if (z.ende) break; if (z.dran) { wuerfe++; await tipp(p, z.b); } else if (z.f) { wahlen++; await tipp(p, z.f); } await p.waitForTimeout(40);
  }
  assert.ok(await p.locator('#ende').isVisible(), 'Partie kommt zum Ende'); assert.ok(wuerfe > 8, 'gewürfelt ' + wuerfe); assert.ok(wahlen > 2, 'gewählt ' + wahlen); assert.equal(await p.locator('#rang li').count(), 4); assert.equal(await p.locator('#rang li.ich').count(), 1);
  const s = JSON.parse(await p.evaluate(() => localStorage.getItem('hitzkoepfe.v1'))); assert.equal(s.spiele, 1); assert.equal(s.siege, /Du hast gewonnen/.test(await p.textContent('#endeTitel')) ? 1 : 0); assert.equal(await p.evaluate(() => window.__hk.B.figuren.flat().map((f) => f.q).join() === window.__hk.raum.spiel.pos.flat().join()), true, 'Brett zeigt den Endstand');
  await tipp(p, '#btnNochmal'); await p.waitForFunction(() => window.__hk.raum.partie === 2 && !document.getElementById('ende').open); await p.waitForTimeout(500); await tipp(p, '#btnPause'); await tipp(p, '#btnRaus'); await p.waitForFunction(() => window.__hk.ort === 'menu'); assert.match(await p.textContent('#bilanz'), /in 1 Partie/); assert.deepEqual(fehler, []); await ctx.close();
});

test('Neuling: Hinweise erscheinen, der erste Tipp zählt sofort, Klänge und Musik laden', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite({ q: '' }), ton = []; p.on('response', (r) => { if (/\.mp3/.test(r.url())) ton.push(r.status()); });
  for (let i = 0; i < 12; i++) { await allein(p, 4); if (await p.evaluate(() => window.__hk.raum.spiel.becher[0].p === window.__hk.raum.ich)) break; await p.tap('#btnPause'); await p.tap('#btnRaus'); } await p.waitForFunction(() => document.getElementById('becher').classList.contains('dran')); assert.match(await p.textContent('#toast'), /Halte den Becher/); const t = Date.now(); await p.tap('#becher'); await p.waitForFunction(() => window.__hk.raum.spiel.becher[0].ph !== 'wurf' || window.__hk.raum.spiel.becher[0].v < 3); assert.ok(Date.now() - t < 1500, 'Wurf erst nach ' + (Date.now() - t) + ' ms');
  await p.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => /\.mp3/.test(e.name)).length >= 5); assert.ok(ton.every((s) => s === 200), ton.join()); assert.equal(await p.evaluate(() => window.__hk.save.gesehen.becher), 1); assert.deepEqual(fehler, []); await ctx.close();
});

test('Rauswurf: Ich werfe raus, dann fliege ich selbst und räche mich', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite(); await allein(p, 4, 'lang'); let l = await stelle(p, 'ich'); await wuerfle(p); await p.waitForSelector('.flieger'); assert.match(await p.textContent('#banner'), /Rausgeworfen!.* muss von vorn anfangen/); await p.waitForFunction((b) => window.__hk.B.figuren[b][0].q === -1 && window.__hk.B.figuren[b][0].pose === 3, l.b); assert.equal(await p.locator('.flieger').count(), 0); assert.ok(await p.locator('.blase').count() >= 1, 'Der Rausgeflogene schimpft'); assert.equal(await p.evaluate(() => window.__hk.raum.spiel.raus[window.__hk.raum.ich]), 1);
  l = await stelle(p, 'er'); await p.waitForSelector('#btnRache:not([hidden])'); assert.match(await p.textContent('#banner'), /Rausgeflogen!.+: „.+“/); await tipp(p, '#btnRache'); await p.waitForSelector(`#leiste [data-p="${l.a}"] .fleck`); assert.ok(await p.locator('#btnRache').isHidden()); assert.equal(await p.evaluate(() => window.__hk.raum.spiel.geflogen[window.__hk.raum.ich]), 1); assert.deepEqual(fehler, []); await ctx.close();
});

test('Werfen: Kopf antippen, vier Dinge zur Wahl, danach kurze Pause; ein Treffer verdeckt kurz den Bildschirm', async () => {
  const { p, ctx, fehler } = await seite(); await allein(p, 6); await stelle(p, 'ich', 1); await p.tap('#leiste .kopf:nth-child(3)'); assert.equal(await p.locator('#wurfmenue button').count(), 4); assert.ok(await p.locator('#wurfmenue button').nth(3).isDisabled(), 'Wecker nur für den, der dran ist'); const k = await p.locator('#wurfmenue').boundingBox(); assert.ok(k.x >= 0 && k.x + k.width <= 390, 'Menü ragt heraus');
  await p.tap('#wurfmenue button:nth-of-type(1)'); await p.waitForSelector('#leiste .kopf:nth-child(3) .fleck'); await p.tap('#leiste .kopf:nth-child(4)'); assert.ok(await p.locator('#wurfmenue button').nth(0).isDisabled()); await p.tap('#leiste .kopf:nth-child(4)'); assert.ok(await p.locator('#wurfmenue').isHidden());
  await p.evaluate(() => { const T = window.__hk.quelle.T; T.ev.push({ a: 'wirf', von: (window.__hk.raum.ich + 2) % 6, an: window.__hk.raum.ich, was: 'torte' }); window.__hk.quelle.wecke(); }); await p.waitForSelector('.klatsch'); assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('flug')).pointerEvents), 'none'); await wuerfle(p); await p.waitForFunction(() => !document.querySelector('.klatsch')); assert.deepEqual(fehler, []); await ctx.close();
});

test('Alle Tischgrößen nacheinander, auch von groß nach klein', { timeout: 60000 }, async () => {
  const { p, ctx, fehler } = await seite(); for (const [n, l] of [[4, 'lang'], [10, 'kurz'], [6, 'lang'], [8, 'lang'], [4, 'kurz'], [10, 'lang']]) { await allein(p, n, l); await p.evaluate(() => { window.__hk.tempo = 4; }); await p.waitForTimeout(700); assert.equal(await p.locator('#leiste .kopf').count(), n); assert.equal(await p.locator('.wuerfel').count(), 2); await tipp(p, '#btnPause'); await tipp(p, '#btnRaus'); await p.waitForFunction(() => window.__hk.ort === 'menu'); } assert.deepEqual(fehler, []); await ctx.close();
});

test('Bildschirmgrößen: nichts ragt heraus, Knöpfe sind groß genug, Fenster passen', { timeout: 120000 }, async () => {
  for (const [w, h] of [[360, 640], [375, 547], [390, 664], [430, 860], [740, 360], [844, 390], [820, 1100], [1280, 720]]) {
    const { p, ctx, fehler } = await seite({ w, h, touch: w < 900 }), klick = w < 900 ? 'tap' : 'click', wo = `${w}x${h}`; const passt = async (was, sel, min = 40) => { for (const e of await p.locator(sel).all()) { if (!await e.isVisible()) continue; const b = await e.boundingBox(); assert.ok(b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1, `${was} ragt heraus (${Object.values(b).map(Math.round)}): ${wo}`); assert.ok(Math.min(b.width, b.height) >= min, `${was} zu klein (${Math.round(b.width)}x${Math.round(b.height)}): ${wo}`); } };
    await passt('Menüknopf', '#menu button'); for (const id of ['#btnFreunde', '#btnSuche', '#btnAllein']) { await p[klick](id); await p.waitForSelector('#figuren button'); await passt('Auswahl ' + id, '#wahl button, #name'); await p[klick]('#btnWahlWeg'); }
    for (const n of [4, 10]) {
      await allein(p, n, 'lang', klick); await p.waitForTimeout(250); await passt(`Knopf (${n})`, '#btnPause, #becher'); await passt(`Kopf (${n})`, '#leiste .kopf', 31); const L = await p.evaluate(() => { const { B } = window.__hk, f = B.g.form, s = document.getElementById('status').getBoundingClientRect(), l = document.getElementById('leiste').getBoundingClientRect(), a = B.bildschirm({ x: -f.hb, y: -f.hh }), b = B.bildschirm({ x: f.hb, y: f.hh }); return { a, b, s: s.top, l: l.bottom, links: l.left, quer: innerWidth > innerHeight, p: B.g.p }; });
      assert.ok(L.a.x >= 0 && L.a.y >= 0 && L.b.x <= w && L.b.y <= h, `Brett ragt heraus: ${wo} ${JSON.stringify(L)}`); if (L.quer) assert.ok(L.b.x <= L.links + 14, 'Brett unter der Leiste: ' + wo); else assert.ok(L.a.y >= L.l && L.b.y <= L.s + 4, `Brett verdeckt: ${wo} ${JSON.stringify(L)}`);
      await p.evaluate(() => { const { quelle, raum } = window.__hk, T = quelle.T; T.G.becher.forEach((b) => { b.ph = 'aus'; }); T.G.sieger = (raum.ich + 1) % T.n; T.phase = 'schluss'; T.start = quelle.jetzt(); }); await p.waitForSelector('#ende[open]'); const e = await p.evaluate(() => { const d = document.getElementById('ende'); return [d.scrollHeight - d.clientHeight, d.scrollTop]; }); assert.ok(e[0] <= 1 && e[1] === 0, `Ende (${n}) passt nicht: ${wo} ${e}`); await passt('Endknopf', '#ende button'); await p[klick]('#btnMenue');
    }
    await p[klick]('#btnHilfe'); assert.equal(await p.evaluate(() => document.getElementById('hilfe').scrollTop), 0); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w); assert.deepEqual(fehler, [], wo); await ctx.close();
  }
});

test('Rechner: Leertaste würfelt, Ziffer zieht, Esc öffnet das Menü und hält die Partie an', async () => {
  const { p, ctx, fehler } = await seite({ w: 1280, h: 720, touch: false }); await allein(p, 4, 'lang', 'click'); await p.evaluate(() => { const { quelle, raum, R } = window.__hk, T = quelle.T, G = T.G, now = quelle.jetzt(); G.pos = G.pos.map((_, i) => (i === raum.ich ? [4, 9, 20, -1] : [-1, -1, -1, -1])); Object.assign(G.becher[0], { p: raum.ich, ph: 'wurf', ab: now, bis: now + 12000, v: 1, w: 0 }); T.ev = []; R.setzeZufall(() => 0.3); quelle.wecke(); });
  await p.keyboard.down('Space'); await p.waitForFunction(() => document.getElementById('becher').className === 'schuettelt'); await p.keyboard.up('Space'); await p.waitForFunction(() => window.__hk.wahl.length === 3); await p.keyboard.press('2'); await p.waitForFunction(() => window.__hk.raum.spiel.pos[window.__hk.raum.ich][1] === 11);
  await p.keyboard.press('Escape'); await p.waitForSelector('#pause[open]'); const t = await p.evaluate(() => window.__hk.quelle.jetzt()); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => window.__hk.quelle.jetzt()), t, 'Pause hält die Uhr an'); await p.click('#swTempo'); assert.equal(await p.getAttribute('#swTempo', 'aria-checked'), 'true'); await p.click('#swMusik'); await p.click('#btnWeiter'); await p.waitForFunction((t) => window.__hk.quelle.jetzt() > t + 300, t); assert.equal(await p.evaluate(() => window.__hk.save.musik), false); assert.deepEqual(fehler, []); await ctx.close();
});

test('Ohne Server: Freundestisch und Suche melden sich verständlich, Code wird geprüft, ruhige Darstellung läuft', async () => {
  const { p, ctx } = await seite({ ruhig: true }); await p.tap('#btnFreunde'); await p.tap('#btnCode'); await p.fill('#codeFeld', '12'); await p.tap('#codeForm .los'); assert.match(await p.textContent('#toast'), /sechs Ziffern/); await p.fill('#codeFeld', '123 456'); await p.tap('#codeForm .los'); assert.match(await p.textContent('#wahlTitel'), /eingeladen/); await p.tap('#btnLos'); await p.waitForFunction(() => /gibt es nicht/.test(document.getElementById('toast').textContent)); assert.equal(await p.evaluate(() => window.__hk.ort), 'menu');
  await p.tap('#btnSuche'); await p.tap('#btnLos'); await p.waitForFunction(() => !document.getElementById('toast').hidden && !document.getElementById('btnLos').disabled); await p.tap('#btnWahlWeg'); await allein(p, 4); await stelle(p, 'ich'); await wuerfle(p); await p.waitForFunction(() => /Rausgeworfen/.test(document.getElementById('banner').textContent)); await ctx.close();
});
