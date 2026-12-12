// STELLWERK: alle 30 Stellwerke – Gleisgraph stimmig (Weichen, Signale, Kreuzungen, Ziele), keine Gleise, die sich
// ohne Kreuzung schneiden, jedes Ziel erreichbar, Schwierigkeit gemischt. Ein vorsichtiger Fahrdienstleiter-Bot
// (nur freie Fahrstraßen) fährt jedes Stellwerk 8 Minuten ohne Zusammenstoß und schafft mindestens zwei Sterne.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const FILE = new URL('../public/spiele/stellwerk.html', import.meta.url).pathname;
function ladePlaywright() {
  const req = createRequire(import.meta.url);
  try { return req('playwright'); } catch (e) {}
  const g = execSync('npm root -g').toString().trim();
  try { return req(join(g, 'playwright')); } catch (e) {}
  return req('/opt/npm-tools/node_modules/playwright');
}
const { chromium } = ladePlaywright();
let browser, page; const errors = [];
before(async () => {
  try { browser = await chromium.launch(); } catch (e) {
    const dir = '/opt/pw-browsers', c = existsSync(dir) ? readdirSync(dir).filter((d) => d.startsWith('chromium-')).map((d) => join(dir, d, 'chrome-linux/chrome')).find(existsSync) : null;
    browser = await chromium.launch({ executablePath: c });
  }
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.goto('file://' + FILE);
  await page.waitForFunction(() => window.__stw);
});
after(async () => { await browser?.close(); });

function abstand(p, q, r, s) {
  const d = (a, b, c) => { const vx = c.x - b.x, vy = c.y - b.y, l2 = vx * vx + vy * vy; let t = l2 ? ((a.x - b.x) * vx + (a.y - b.y) * vy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(a.x - b.x - vx * t, a.y - b.y - vy * t); };
  const cr = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = cr(p, q, r), d2 = cr(p, q, s), d3 = cr(r, s, p), d4 = cr(r, s, q);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  return Math.min(d(p, r, s), d(q, r, s), d(r, p, q), d(s, p, q));
}

test('30 Stellwerke, Gleisgraph stimmig, Schwierigkeit gemischt', async () => {
  const LEVELS = await page.evaluate(() => window.__stw.LEVELS);
  assert.equal(LEVELS.length, 30);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, 30, 'ids eindeutig');
  const d = LEVELS.slice(5).map((l) => l.d);
  for (const k of [1, 2, 3]) assert.ok(d.filter((x) => x === k).length >= 6, 'genug Level der Stufe ' + k);
  for (let i = 1; i < d.length; i++) assert.ok(!(d[i] === 3 && d[i - 1] === 3), 'nie zwei schwere Stellwerke hintereinander');
  for (const lv of LEVELS) {
    const N = lv.n, nb = {}; for (const id in N) nb[id] = [];
    for (const [a, b] of lv.e) { assert.ok(N[a] && N[b], lv.id + ': Kante ' + a + '-' + b); nb[a].push(b); nb[b].push(a); }
    let ziele = 0;
    for (const id in N) {
      const n = N[id], t = n.t || 'pt', g = nb[id].length, imPult = n.x >= 0 && n.x <= 10 && n.y >= 0 && n.y <= 16;
      if (t === 'entry') { assert.equal(g, 1); assert.ok(n.y > 16 || n.x < 0 || n.x > 10, lv.id + ' ' + id + ' am Rand'); assert.equal(N[nb[id][0]].t, 'esig', lv.id + ' ' + id + ' Einfahrsignal'); }
      else if (t === 'exit') { ziele++; assert.equal(g, 1); assert.ok(n.y < 0 || n.x < 0 || n.x > 10, lv.id + ' ' + id + ' oben/seitlich'); }
      else if (t === 'buffer') { ziele++; assert.equal(g, 1); assert.ok(imPult); }
      else assert.ok(imPult, lv.id + ' ' + id + ' im Pult');
      if (t === 'sw') { assert.equal(g, 3, lv.id + ' ' + id); assert.deepEqual(new Set([n.stem, ...n.b]), new Set(nb[id]), lv.id + ' ' + id + ' Weiche'); }
      if (t === 'cross') { assert.equal(g, 4); assert.deepEqual(new Set(n.pairs.flat()), new Set(nb[id]), lv.id + ' ' + id + ' Kreuzung'); }
      if (t === 'esig' || t === 'sig' || t === 'pt') assert.equal(g, 2, lv.id + ' ' + id + ' Grad');
      if (t === 'esig' || t === 'sig') assert.ok(nb[id].includes(n.from), lv.id + ' ' + id + ' from');
    }
    assert.ok(ziele <= 6, lv.id + ': höchstens 6 Zielfarben');
    for (let i = 0; i < lv.e.length; i++) for (let j = i + 1; j < lv.e.length; j++) {
      const [a, b] = lv.e[i], [c, e] = lv.e[j]; if (a === c || a === e || b === c || b === e) continue;
      assert.ok(abstand(N[a], N[b], N[c], N[e]) >= .7, `${lv.id}: Gleise ${a}-${b} und ${c}-${e} zu nah`);
    }
  }
  const fehlend = await page.evaluate(() => { const S = window.__stw, out = []; S.LEVELS.forEach((lv, i) => { S.start(i); const all = new Set(S.ENT.flatMap((e) => e.reach)); for (const id in S.N) if ((S.N[id].t === 'exit' || S.N[id].t === 'buffer') && !all.has(id)) out.push(lv.id + ':' + id); }); S.showMenu(); return out; });
  assert.deepEqual(fehlend, [], 'jedes Ziel erreichbar');
});

test('Bot fährt jedes neue Stellwerk 8 Minuten unfallfrei und holt zwei Sterne', async () => {
  const res = await page.evaluate(() => {
    const S = window.__stw, G = S.G;
    function bot() {
      const N = S.N, occ = new Set();
      for (const tr of G.trains) {
        if (tr.gone || !tr.passed) continue;
        if (tr.state === 'exit') occ.add(tr.b); else S.trace(tr.a, tr.b).nodes.forEach((n) => occ.add(n));
        for (const p of S.bodyPts(tr)) for (const id in N) if (Math.hypot(N[id].x - p.x, N[id].y - p.y) < .7) occ.add(id);
      }
      const warten = [];
      for (const e of S.ENT) { const t = G.trains.find((t) => t.entry === e.id && !t.passed && !t.gone); if (t) warten.push([e, t]); }
      for (const [e] of warten) if (N[e.sig].state === 'green') S.trace(e.sig, S.nextNode(e.sig, e.id)).nodes.forEach((n) => occ.add(n));
      warten.sort((a, b) => b[1].delay - a[1].delay);
      for (const [e, t] of warten) {
        const sig = N[e.sig]; if (sig.state === 'green') continue;
        const nx = S.nextNode(e.sig, e.id), need = S.routeTo(e.sig, nx, t.dest); if (!need) continue;
        let prev = e.sig, cur = nx; const weg = [cur];
        for (let i = 0; i < 60; i++) { const n = N[cur]; if (n.t === 'exit' || n.t === 'buffer') break; const nn = n.t === 'sw' ? (prev === n.stem ? n.b[need[cur]] : n.stem) : S.nextNode(cur, prev); prev = cur; cur = nn; weg.push(cur); }
        if (weg.some((p) => occ.has(p))) continue;
        for (const id in need) N[id].state = need[id];
        sig.state = 'green'; sig.fall = -1; weg.forEach((p) => occ.add(p));
      }
    }
    const out = [];
    S.LEVELS.forEach((lv, i) => {
      if (i < 5) return;
      S.SV.tut = 1; S.start(i); G.tut = -1;
      for (let t = 0; t < 480 && G.state === 'play'; t += .1) { bot(); S.step(.1); }
      out.push({ id: lv.id, n: G.delivered, state: G.state, strikes: G.strikes, zwei: lv.stars[1] });
    });
    S.showMenu();
    return out;
  });
  assert.equal(res.length, 25);
  for (const r of res) {
    assert.equal(r.state, 'play', r.id + ': Schicht läuft noch');
    assert.equal(r.strikes, 0, r.id + ': keine Störung');
    assert.ok(r.n >= r.zwei, `${r.id}: ${r.n} Züge, zwei Sterne ab ${r.zwei}`);
  }
  assert.deepEqual(errors, []);
});

test('Menü zeigt Schwierigkeit, Freischaltung der Reihe nach', async () => {
  await page.evaluate(() => { const S = window.__stw; for (const k in S.SV.stars) delete S.SV.stars[k]; S.SV.stars.moorbach = 1; S.showMenu(); });
  const karten = await page.$$eval('#levels .lvl', (els) => els.map((e) => ({ dif: e.querySelector('.dif')?.textContent, lock: e.disabled })));
  assert.equal(karten.length, 30);
  assert.ok(karten.every((k) => ['Leicht', 'Mittel', 'Schwer'].includes(k.dif)));
  assert.deepEqual(karten.slice(0, 3).map((k) => k.lock), [false, false, true]);
});
